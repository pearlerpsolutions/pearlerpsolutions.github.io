// The pearl strand in the hero. Each pearl is one step of a sale, lit in WebGL.
// Layout is given in screen units: x from 0 to width/height, y from 0 (top) to 1, r as a share of the height.
window.Strand = (function () {
  const N = 11, B = 6; // B: the big pearl, where every step ends up
  const FS = `precision highp float;
uniform vec2 R; uniform float T, P, Clear; uniform vec2 M; uniform vec4 S[${N}];
float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec3 film(float t){ return .5 + .5*cos(6.2831*(t + vec3(.02, .36, .64))); }
// the studio around the strand: one tall window, one strip light, a deep blue floor
vec3 env(vec3 r){
  vec3 c = mix(vec3(.030,.052,.085), vec3(.20,.27,.36), smoothstep(-.5, .9, r.y));
  c += vec3(.12,.42,.72) * .55 * smoothstep(.15,-.75, r.y) * smoothstep(-.9,.7, r.x);
  vec2 k = vec2(r.x + .50 - M.x*.10, r.y - .56 - M.y*.08);
  float w = smoothstep(.30,.17, abs(k.x)) * smoothstep(.32,.20, abs(k.y)) * smoothstep(.0,.3, r.z);
  w *= 1. - .55*smoothstep(.022,.010, abs(k.x+.02)) ;
  c += vec3(1.25,1.20,1.14) * w * 1.7;
  c += vec3(.55,.75,1.) * smoothstep(.16,.0, abs(r.x-.93)) * smoothstep(.8,.1, abs(r.y+.05)) * .45;
  return c; }
vec3 pearl(vec3 n, vec4 s, float idx, vec2 q){
  float nv = clamp(n.z, 0., 1.), g = 1. - nv;
  vec3 L = normalize(vec3(-.52 + M.x*.12, .66 + M.y*.10, .62));
  float d = clamp(dot(n, L)*.60 + .42, 0., 1.); d = pow(d, 1.55);
  float grain = n2(q*7. + idx*9.) *.6 + n2(q*17.+idx*3.)*.4;
  // nacre: thin layers, so the overtone moves from rose at the centre to green and blue at the edge
  vec3 f = film(g*1.25 + n.y*.16 + n.x*.10 + grain*.10 + idx*.05);
  vec3 body = mix(vec3(.95,.925,.94), vec3(1.0,.965,.955), n.y*.5+.5);
  body = mix(body, body*(.74 + .48*f), .20 + .50*smoothstep(.0,.75,g));
  vec3 c = body * (d*1.04 + .10);
  c += body * vec3(.10,.24,.42) * pow(clamp(dot(n, normalize(vec3(.75,-.55,.35))),0.,1.), 1.5) * .95;
  c += vec3(.34,.42,.55) * pow(g, 2.6) * .55 * (.4 + d);
  vec3 r = reflect(vec3(0,0,-1), n);
  float fr = .07 + .55*pow(g, 4.);
  vec3 e = env(r);
  // neighbours: soft shade where pearls sit close, and their pale reflection
  float ao = 1.;
  for (int j=0;j<${N};j++){ vec4 o = S[j]; vec3 dv = vec3((o.x-s.x), -(o.y-s.y), (o.r-s.r)*.4)/s.r; float l = length(dv);
    if (l < .01 || o.r <= 0.) continue; float a = o.r/s.r; vec3 u = dv/l; if (l > 9.) continue;
    ao *= 1. - .75*clamp(dot(n,u),0.,1.) * clamp(a*a/(l*l),0.,1.);
    float hit = smoothstep(a/l*1.02, a/l*.72, length(cross(r,u))) * step(0., dot(r,u));
    e = mix(e, vec3(.62,.62,.68)*(.35+.65*clamp(dot(L, -u)*.5+.5,0.,1.)), hit*.85); }
  c = c*ao + e*fr*2.1*mix(1.,ao,.5);
  float sp = pow(clamp(dot(r, L),0.,1.), 90.); c += vec3(1.,.98,.95)*sp*.55;
  // the light that travels along the strand as an entry passes through
  float lit = exp(-pow((idx - P)*1.25, 2.));
  c += lit * (vec3(.20,.72,.68)*(.13+.80*pow(g,1.6)) + vec3(.10,.30,.75)*.10);
  return c; }
void main(){
  vec2 uv = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y)/R.y; float px = 1./R.y, asp = R.x/R.y;
  vec4 big = S[${B}];
  vec3 bg = mix(vec3(.082,.122,.176), vec3(.044,.066,.102), smoothstep(.0,1.,uv.y*.6 + (1.-uv.x/asp)*.4));
  bg += vec3(.05,.17,.24) * exp(-1.9*length((uv - big.xy)/vec2(1.15,.9))/max(big.r*2.2,.3));
  bg += vec3(.03,.07,.16) * exp(-3.*length((uv - vec2(asp,1.))));
  float al = 1. - Clear; vec3 c = bg*al;
  // silk thread
  for (int i=0;i<${N}-1;i++){ if (S[i].z<=0. || S[i+1].z<=0.) continue; vec2 a=S[i].xy, b=S[i+1].xy, ab=b-a; float h=clamp(dot(uv-a,ab)/dot(ab,ab),0.,1.); float w = mix(S[i].r,S[i+1].r,h);
    float l = length(uv-a-ab*h); float t = smoothstep(.0016+px, .0006, l); float lit = exp(-pow((float(i)+h-P)*1.5,2.));
    vec3 tc = vec3(.50,.55,.62) + lit*vec3(.1,.9,.85); c = mix(c, tc, t*.8); al = max(al,t*.8);
    c += lit*vec3(.10,.55,.55)*exp(-l*90.)*.5*(1.-Clear); }
  for (int i=0;i<${N};i++){ vec4 s = S[i]; if (s.r<=0.) continue; vec2 q=(uv-s.xy)/s.r; float l=length(q); 
    // contact shadow on the ground behind each pearl
    c *= 1. - .42*(1.-Clear)*smoothstep(1.55,.85,length((uv-s.xy-vec2(.10,.16)*s.r)/s.r));
    float soft = (px*1.2 + s.w)/s.r; float a = smoothstep(1.+soft, 1.-soft, l); if (a<=0.) continue;
    q *= min(1., .9995/max(l,1e-4)); vec3 n = vec3(q.x, -q.y, sqrt(max(0.,1.-dot(q,q))));
    vec3 k = pearl(n, s, float(i), q); k = k/(1.+.16*k); k = pow(clamp(k,0.,1.), vec3(.88));
    c = mix(c, k, a); al = max(al,a); }
  c += (h21(gl_FragCoord.xy + fract(T)*7.) - .5)/220.*(1.-Clear);
  gl_FragColor = vec4(c, al); }`;
  function start(cv, layout, opt) {
    opt = opt || {};
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null } return o };
    const v = mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), f = mk(gl.FRAGMENT_SHADER, FS.replace(/\bo\.r\b/g, 'o.z').replace(/\bs\.r\b/g, 's.z').replace(/\bbig\.r\b/g, 'big.z').replace(/S\[i\]\.r\b/g, 'S[i].z').replace(/S\[i\+1\]\.r\b/g, 'S[i+1].z'));
    if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(p, n), u = { R: U('R'), T: U('T'), P: U('P'), M: U('M'), S: U('S'), C: U('Clear') };
    const m = { x: 0, y: 0, tx: 0, ty: 0 }, arr = new Float32Array(N * 4);
    let W = 0, H = 0;
    function size() { const d = Math.min(devicePixelRatio || 1, opt.dpr || 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, w, h) } }
    function draw(t, pulse) {
      size(); const L = layout(W / H, t);
      for (let i = 0; i < N; i++) { const s = L[i] || [0, 0, 0, 0]; arr.set([s[0], s[1], s[2], s[3] || 0], i * 4) }
      m.x += (m.tx - m.x) * .06; m.y += (m.ty - m.y) * .06;
      gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, t); gl.uniform1f(u.P, pulse); gl.uniform2f(u.M, m.x, m.y); gl.uniform1f(u.C, opt.clear ? 1 : 0); gl.uniform4fv(u.S, arr);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return L
    }
    return { draw, m, N };
  }
  return { start, N };
})();
