"""Mac app = public Electron zip + a small difference file. make: python3 macdiff.py make base.zip App.app out.patch   apply: python3 macdiff.py apply base.zip in.patch outdir"""
import sys,os,zipfile,hashlib,json,lzma,stat,struct
B=1024
def base(zp):
    z=zipfile.ZipFile(zp); L=[i for i in sorted(z.namelist()) if not i.endswith('/') and not stat.S_ISLNK(z.getinfo(i).external_attr>>16)]
    return b''.join(z.read(i) for i in L)
def walk(app):
    out=[]; root=os.path.dirname(os.path.abspath(app))
    for d,ds,fs in os.walk(app):
        ds.sort()
        for n in sorted(ds+fs):
            p=os.path.join(d,n); r=os.path.relpath(p,root); m=os.lstat(p).st_mode
            if stat.S_ISLNK(m): out.append([r,'l',0,os.readlink(p)])
            elif stat.S_ISDIR(m): out.append([r,'d',stat.S_IMODE(m),''])
            else: out.append([r,'f',stat.S_IMODE(m),hashlib.sha256(open(p,'rb').read()).hexdigest()])
    return sorted(out)
if sys.argv[1]=='make':
    b=base(sys.argv[2]); app=sys.argv[3]; root=os.path.dirname(os.path.abspath(app)); idx={}
    for o in range(0,len(b)-B,B): idx.setdefault(b[o:o+B],o)
    M=walk(app); lit=bytearray(); ops={}
    # files in the zip do not start on block borders, so index every file start too
    z=zipfile.ZipFile(sys.argv[2]); o=0
    for i in sorted(z.namelist()):
        if i.endswith('/') or stat.S_ISLNK(z.getinfo(i).external_attr>>16): continue
        n=z.getinfo(i).file_size
        for k in range(o,o+n-B+1,B): idx.setdefault(b[k:k+B],k)
        o+=n
    for r,t,m,h in M:
        if t!='f': continue
        d=open(os.path.join(root,r),'rb').read(); L=[]; p=0
        while p<len(d):
            c=d[p:p+B]; q=idx.get(c) if len(c)==B else None
            if q is None:
                if L and L[-1][0]<0: L[-1][1]+=len(c)
                else: L.append([-1,len(c)])
                lit+=c; p+=len(c)
            else:
                n=B
                while p+n<len(d) and q+n<len(b) and d[p+n:p+n+65536]==b[q+n:q+n+65536] and len(d)-p-n>=65536: n+=65536
                while p+n<len(d) and q+n<len(b) and d[p+n]==b[q+n]: n+=1
                if p+n<len(d): n-=n%B
                if L and L[-1][0]>=0 and L[-1][0]+L[-1][1]==q: L[-1][1]+=n
                else: L.append([q,n])
                p+=n
        ops[r]=L
    j=json.dumps({'base':hashlib.sha256(b).hexdigest(),'m':M,'ops':ops}).encode(); open(sys.argv[4],'wb').write(lzma.compress(struct.pack('>I',len(j))+j+bytes(lit),preset=9|lzma.PRESET_EXTREME))
    print(sys.argv[4],os.path.getsize(sys.argv[4]),'bytes,',len(M),'entries, manifest',hashlib.sha256(json.dumps(M).encode()).hexdigest())
else:
    b=base(sys.argv[2]); x=lzma.decompress(open(sys.argv[3],'rb').read()); n=struct.unpack('>I',x[:4])[0]; J=json.loads(x[4:4+n]); lit=x[4+n:]; at=0; out=sys.argv[4]
    assert J['base']==hashlib.sha256(b).hexdigest(),'not the expected Electron download'
    top=J['m'][0][0].split('/')[0]; os.makedirs(os.path.join(out,top),exist_ok=True)
    for r,t,m,h in J['m']:
        if t=='d': os.makedirs(os.path.join(out,r),exist_ok=True)
    for r,t,m,h in J['m']:
        p=os.path.join(out,r)
        if t=='l': os.symlink(h,p)
        elif t=='f':
            with open(p,'wb') as f:
                for q,k in J['ops'][r]:
                    if q<0: f.write(lit[at:at+k]); at+=k
                    else: f.write(b[q:q+k])
            os.chmod(p,m)
    for r,t,m,h in reversed(J['m']):
        if t=='d': os.chmod(os.path.join(out,r),m)
    M=walk(os.path.join(out,top)); assert M==J['m'],'the rebuilt app differs'; print('same files as the tested build:',len(M),'entries, manifest',hashlib.sha256(json.dumps(M).encode()).hexdigest())
