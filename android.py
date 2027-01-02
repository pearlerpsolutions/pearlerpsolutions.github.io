"""Installs the finished APK on an emulator and works its first page by touch."""
import html, os, re, subprocess, sys, time
APK, NAME = sys.argv[1], sys.argv[2]; PKG = 'in.pearlerp.traders2'; D = 'shots'; os.makedirs(D, exist_ok=True); n = 0
def log(t):
    print(t, flush=True); open(D + '/log.txt', 'a').write(str(t) + '\n')
def adb(*a): return subprocess.run(['adb', *a], capture_output=True, text=True, timeout=180)
def sh(c): return adb('shell', c).stdout
def shot(name):
    global n; n += 1; open('%s/%02d-%s.png' % (D, n, name), 'wb').write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True, timeout=60).stdout)
def screen():
    sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml'); out = []
    for m in re.finditer(r'<node [^>]*>', sh('cat /sdcard/ui.xml')):
        g = lambda k: html.unescape((re.search(r' %s="([^"]*)"' % k, m[0]) or [0, ''])[1]); b = list(map(int, re.findall(r'\d+', g('bounds')))) or [0] * 4
        out.append((g('text') or g('content-desc'), g('class').split('.')[-1], (b[0] + b[2]) // 2, (b[1] + b[3]) // 2))
    for e in out:
        if e[0]: SEEN[e[0]] = e
    return out
SEEN = {}
def fail(t):
    shot('failed'); [log('   %s %r' % (e[1], e[0])) for e in screen() if e[0]]; log(sh('logcat -d -t 400 | grep -iE "chromium|pearl|AndroidRuntime"')[-3500:]); log('BAD ' + t); sys.exit(1)
def wait(want, secs=90):
    end = time.time() + secs
    while time.time() < end:
        s = screen(); r = [e for e in s if re.search(want, e[0] or '')]
        if r: return r
        w = [e for e in s if e[0] == 'Wait']
        if w: sh('input tap %d %d' % (w[0][2], w[0][3]))
        time.sleep(1.5)
    fail('did not see ' + want)
def start(): sh('am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n ' + sh('cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ' + PKG).split()[-1])
def tap(want):
    # an old WebView leaves some buttons out of the second list of what is on the screen: they are where they were
    for _ in range(4):
        r = [e for e in screen() if re.search(want, e[0] or '')]
        if r: break
    else: r = [e for t, e in SEEN.items() if re.search(want, t)] or wait(want)
    r = r[0]; sh('input tap %d %d' % (r[2], r[3])); time.sleep(1.5)
def ident(): return re.search(r'[0-9A-Z]{5}-[0-9A-Z]{5}', ' '.join(e[0] or '' for e in wait(r'[0-9A-Z]{5}-[0-9A-Z]{5}')))[0]
log('Android ' + sh('getprop ro.build.version.release').strip()); was = ''
if os.path.exists('old.apk') and NAME != '30':
    adb('install', '-r', 'old.apk'); start(); wait('Get my code on WhatsApp'); time.sleep(2); was = ident(); shot('old-name'); log('ok   the old Traders file opens first'); sh('am force-stop ' + PKG); time.sleep(2)
r = adb('install', '-r', APK); log((r.stdout + r.stderr).strip())
if 'Success' not in r.stdout: fail('not installed')
log('WebView ' + (re.search(r'versionName=(\S+)', sh('dumpsys package com.google.android.webview')) or ['', '?'])[1])
sh('logcat -c'); start()
if NAME == '30': wait('One update is needed'); shot('old-webview'); log('ok   an old WebView gets the page that says what to update'); log('ALL RIGHT'); sys.exit(0)
wait('Get my code on WhatsApp'); time.sleep(2); shot('first-start'); i = ident(); log('ok   opens and gives the phone an ID')
if was: log('ok   installs over the old name and keeps the ID') if was == i else fail('the ID changed with the new name')
s = ' '.join(e[0] or '' for e in screen()); log('ok   says Retail Edition') if 'Retail Edition' in s and 'Traders' not in s else fail('the old name is on the page')
tap('^हिन्दी$|^हिंदी$|Hindi'); time.sleep(1); shot('hindi'); s = ' '.join(e[0] or '' for e in screen()); log('ok   Hindi') if re.search('[\u0900-\u097f]{4}', s) else fail('no Hindi'); tap('^English$')
box = [e for e in screen() if e[1] == 'EditText']
if box:
    sh('input tap %d %d' % (box[0][2], box[0][3])); time.sleep(1); [(sh('input text ABCDEFGHABCDEFGH'), time.sleep(1.2)) for _ in range(8)]; sh('input keyevent 111'); time.sleep(1); tap('^Open Pearl ERP One$'); time.sleep(1); shot('wrong-code'); wait('not genuine|complete code'); log('ok   refuses a wrong code')
sh('am force-stop ' + PKG); time.sleep(3); start(); wait('Get my code on WhatsApp'); log('ok   the same ID after a restart') if ident() == i else fail('the ID changed')
tap('Get my code on WhatsApp'); time.sleep(5); shot('whatsapp'); log('     then in front: ' + (re.search(r'mCurrentFocus=.*|ResumedActivity.*', sh('dumpsys activity activities | grep -E "ResumedActivity" ; dumpsys window | grep mCurrentFocus')) or [''])[0][:160])
c = sh('logcat -d | grep -E "FATAL EXCEPTION|Uncaught"'); log('ok   no crash') if not c.strip() else fail('crash ' + c[:500]); log('ALL RIGHT')
