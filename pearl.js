// A pearl cut open. Its core is the material; every other cost is a layer around it. The glowing ring is the selling price.
// Drawn by one small shader: no 3D library and no model files.
window.Pearl = (function () {
  const D = 4.4, K = 1.52, H = -.1;   // camera distance, half-width of the view at the pearl, height of the cut floor
  const FS = `precision highp float;
uniform vec2 R, M; uniform float O, Sell, Hi, Lit; uniform mat3 Q; uniform float E[6]; uniform vec3 C[6]; uniform vec3 SC; uniform vec4 B[5];
float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec3 film(float t){ return .5 + .5*cos(6.2831*(t + vec3(.02, .36, .64))); }
vec3 env(vec3 r){
  vec3 c = mix(vec3(.030,.052,.085), vec3(.20,.27,.36), smoothstep(-.5, .9, r.y));
  c += vec3(.12,.42,.72) * .55 * smoothstep(.15,-.75, r.y) * smoothstep(-.9,.7, r.x);
  vec2 k = vec2(r.x + .50 - M.x*.10, r.y - .56 - M.y*.08);
  float w = smoothstep(.30,.17, abs(k.x)) * smoothstep(.32,.20, abs(k.y)) * smoothstep(.0,.3, r.z);
  w *= 1. - .55*smoothstep(.022,.010, abs(k.x+.02));
  c += vec3(1.25,1.20,1.14) * w * 1.7 + vec3(.55,.75,1.) * smoothstep(.16,.0, abs(r.x-.93)) * smoothstep(.8,.1, abs(r.y+.05)) * .45;
  return c; }
vec3 lamp(){ return normalize(vec3(-.52 + M.x*.25, .66 + M.y*.2, .72)); }
// nacre: thin layers, so the overtone moves from rose at the centre to green and blue at the edge
vec3 nacre(vec3 n, vec3 v, float s, float shade){
  float g = 1. - clamp(dot(n, v), 0., 1.); vec3 L = lamp();
  float d = pow(clamp(dot(n, L)*.60 + .42, 0., 1.), 1.55);
  float gr = n2(n.xy*7. + s*9.)*.6 + n2(n.xy*17. + s*3.)*.4;
  vec3 f = film(g*1.25 + n.y*.16 + n.x*.10 + gr*.10 + s*.05), b = mix(vec3(.95,.925,.94), vec3(1.,.965,.955), n.y*.5+.5);
  b = mix(b, b*(.74 + .48*f), .20 + .50*smoothstep(.0,.75,g));
  vec3 c = b*(d*1.04 + .10) + b*vec3(.10,.24,.42)*pow(clamp(dot(n, normalize(vec3(.75,-.55,.35))),0.,1.), 1.5)*.95 + vec3(.34,.42,.55)*pow(g, 2.6)*.55*(.4 + d);
  vec3 r = reflect(-v, n); c = c*shade + env(r)*(.07 + .55*pow(g, 4.))*2.1*mix(1., shade, .5);
  return c + vec3(1.,.98,.95)*pow(clamp(dot(r, L),0.,1.), 90.)*.55*shade; }
vec3 tone(vec3 k){ k = k/(1. + .16*k); return pow(clamp(k, 0., 1.), vec3(.88)); }
float ball(vec3 o, vec3 d, float r){ float b = dot(o,d), h = b*b - dot(o,o) + r*r; return h < 0. ? -1. : -b - sqrt(h); }
void main(){
  vec2 p = (gl_FragCoord.xy*2. - R)/R.y*${K}; float px = 2.*${K}/R.y;
  vec3 o = vec3(0.,0.,${D}), d = normalize(vec3(p, -${D})), oo = Q*o, od = Q*d; vec4 c = vec4(0.); float near = 1e3;
  float b = dot(o,d), cl = sqrt(max(0., dot(o,o) - b*b)), a = smoothstep(1. + px*.8, 1. - px*.8, cl);
  if (a > 0.) {
    float h = b*b - dot(o,o) + 1., t0 = -b - sqrt(max(h, 0.)); vec3 q = oo + od*t0; float th = O*.88;
    vec3 nl = vec3(cos(th),0.,sin(th)), nr = vec3(-cos(th),0.,sin(th)); float hy = mix(1.02, ${H.toFixed(2)}, smoothstep(0.,1.,O));
    float f1 = dot(q,nl), f2 = dot(q,nr), f3 = q.y - hy; vec3 k = vec3(0.); float on = 1.;
    if (O < .004 || f1 <= 0. || f2 <= 0. || f3 <= 0.) {   // the polished outside
      vec3 n = normalize(o + d*t0); float rim = O < .004 ? 1. : min(max(max(-f1, -f2), -f3), .02)/.02; k = nacre(n, -d, 0., 1.) + (1. - rim)*.22; near = t0; }
    else {
      float s1 = dot(od,nl), s2 = dot(od,nr), s3 = od.y, te = 1e3; vec3 n = nl;
      if (s1 < 0. && -f1/s1 < te) { te = -f1/s1; n = nl; } if (s2 < 0. && -f2/s2 < te) { te = -f2/s2; n = nr; } if (s3 < 0. && -f3/s3 < te) { te = -f3/s3; n = vec3(0.,1.,0.); }
      float tc = ball(q, od, E[0]); vec3 e = q + od*te, L = Q*lamp();
      if (tc > 0. && tc < te) { vec3 w = q + od*tc, wv = w*Q/E[0]; float wall = min(min(dot(w,nl), dot(w,nr)), w.y - hy); k = nacre(wv, -d, 1., .74 + .26*smoothstep(0., .30, wall))*1.06; if (Hi > -.5 && Hi < .5) k *= 1.16; near = t0 + tc; }
      else if (dot(e,e) < 1.) {
        float r = length(e), w1 = dot(e,nl), w2 = dot(e,nr), w3 = e.y - hy, w = min(min(n == nl ? 9. : w1, n == nr ? 9. : w2), n.y > .5 ? 9. : w3); k = C[5]; float id = 5., line = 1., lp = px*1.1;
        for (int i = 4; i >= 0; i--) if (r < E[i]) { k = C[i]; id = float(i); }
        for (int i = 1; i < 5; i++) line = min(line, smoothstep(lp*.4, lp*1.7, abs(r - E[i])));
        k *= k;                                                           // sRGB to light
        k *= .93 + .05*sin(r*290. + n2(e.xz*5. + e.yy*3.)*5.) + .05*n2(e.xy*40. + e.z*31.);
        float df = clamp(dot(n, L), 0., 1.), sb = dot(e, L), cs = sqrt(max(0., dot(e,e) - sb*sb)), sh = sb < 0. ? smoothstep(E[0]*.86, E[0]*1.22, cs) : 1.;
        k *= (.30 + 1.05*df*mix(.35, 1., sh))*(.45 + .55*smoothstep(0., .30, w))*(.55 + .45*smoothstep(0., .16, r - E[0]));
        k = mix(vec3(.93,.93,.97)*(.35 + .7*df), k, mix(.25, 1., line));
        if (Hi > -.5) k *= abs(id - Hi) < .5 ? 1.45 : .62;
        k = pow(k, vec3(1./2.05)); k = mix(k, vec3(1.,.97,.98)*(.55 + .5*df), smoothstep(.984, .992, r));
        float g = abs(r - Sell); k = mix(k, SC*1.12, Lit*smoothstep(.014 + px, .009, g)); k += SC*Lit*.30*exp(-max(0., g - .012)*30.);
        near = t0 + te; k = k/.98; c = vec4(clamp(k, 0., 1.)*a, a); on = 0.; }
      else { on = 0.; a = 0.; }
    }
    if (on > .5) c = vec4(tone(k)*a, a);
  }
  for (int i = 0; i < 5; i++) { vec4 s = B[i]; if (s.w <= 0.) continue; vec3 v = o - s.xyz; float m = dot(v,d), z = sqrt(max(0., dot(v,v) - m*m)), e = smoothstep(s.w + px*.8, s.w - px*.8, z);
    if (e <= 0.) continue; float t = -m - sqrt(max(0., m*m - dot(v,v) + s.w*s.w)); if (t > near) continue;
    vec3 k = tone(nacre(normalize(v + d*t), -d, float(i) + 2., 1.)); c = mix(c, vec4(k, 1.), e); if (e > .5) near = t; }
  gl_FragColor = c; }`;
  const mul = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o };
  // turns the pearl: yaw first, then pitch, then a small roll
  const rot = (y, p, z) => { const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), cz = Math.cos(z), sz = Math.sin(z); return mul(mul([cz, -sz, 0, sz, cz, 0, 0, 0, 1], [1, 0, 0, 0, cp, -sp, 0, sp, cp]), [cy, 0, sy, 0, 1, 0, -sy, 0, cy]) };
  function start(cv) {
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null } return o };
    const v = mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), f = mk(gl.FRAGMENT_SHADER, FS); if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(p, n), u = Object.fromEntries(['R', 'M', 'O', 'Sell', 'Hi', 'Lit', 'Q', 'E', 'C', 'SC', 'B'].map(n => [n, U(n)]));
    let q = Math.min(devicePixelRatio || 1, 2) < 1.5 ? 1.6 : 1.75, W = 0, slow = 0, n = 0, was = 0, M = null, lost = false; cv.addEventListener('webglcontextlost', () => { lost = true });
    return {
      get lost() { return lost },
      // s: {open, yaw, pitch, roll, edges[6], cols[18], sell, sellCol, hi, lit, mx, my, balls[20]}
      draw(s) {
        const w = Math.round(Math.min(cv.clientWidth * q, 1500)), h = Math.round(w * cv.clientHeight / Math.max(1, cv.clientWidth)); if (w !== W || h !== cv.height) { W = cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
        M = rot(s.yaw, s.pitch, s.roll); gl.uniform2f(u.R, cv.width, cv.height); gl.uniform2f(u.M, s.mx || 0, s.my || 0); gl.uniform1f(u.O, s.open); gl.uniform1f(u.Sell, s.sell); gl.uniform1f(u.Hi, s.hi == null ? -1 : s.hi); gl.uniform1f(u.Lit, s.lit);
        gl.uniformMatrix3fv(u.Q, false, M); gl.uniform1fv(u.E, s.edges); gl.uniform3fv(u.C, s.cols); gl.uniform3fv(u.SC, s.sellCol); gl.uniform4fv(u.B, s.balls);   // M goes in unturned, so the shader reads it as its inverse
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      // a slow phone gets fewer pixels, never fewer frames
      pace(ms) { const d = ms - was; was = ms; if (d > 0 && d < 200 && ++n > 8) { slow += d > 25 ? 1 : -1; if (slow > 12 && q > .7) { q *= .78; slow = 0; n = 0 } if (slow < -30) slow = -30 } },
      // where a point of the pearl lands on the canvas, from 0 to 1
      at(x, y, z) { const v = [M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z], k = D / (D - v[2]) / K, a = cv.clientWidth / cv.clientHeight; return [.5 + v[0] * k / a / 2, .5 - v[1] * k / 2, v[2]] }
    };
  }
  return { start, H };
})();
