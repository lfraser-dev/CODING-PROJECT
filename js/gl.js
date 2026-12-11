'use strict';
// Small WebGL2 renderer: matrices, meshes, a sky dome, sun shadows and a few procedural materials.

const M4 = {
  ident() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  },
  T(x, y, z) { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); },
  S(x, y, z) { return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]); },
  RY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); },
  RX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); },
  chain(...ms) { let o = ms[0]; for (let i = 1; i < ms.length; i++) o = M4.mul(o, ms[i]); return o; },
  TRS(x, y, z, ry, sx, sy, sz) {
    const c = Math.cos(ry), s = Math.sin(ry);
    return new Float32Array([c*sx,0,-s*sx,0, 0,sy,0,0, s*sz,0,c*sz,0, x,y,z,1]);
  },
  // rotation matrix from a quaternion [x,y,z,w] plus translation
  fromQuat(q, x, y, z) {
    const [qx, qy, qz, qw] = q, x2 = qx+qx, y2 = qy+qy, z2 = qz+qz;
    const xx = qx*x2, xy = qx*y2, xz = qx*z2, yy = qy*y2, yz = qy*z2, zz = qz*z2, wx = qw*x2, wy = qw*y2, wz = qw*z2;
    return new Float32Array([1-(yy+zz), xy+wz, xz-wy, 0, xy-wz, 1-(xx+zz), yz+wx, 0, xz+wy, yz-wx, 1-(xx+yy), 0, x, y, z, 1]);
  },
  persp(fovy, a, n, f) {
    const t = 1 / Math.tan(fovy / 2);
    return new Float32Array([t/a,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]);
  },
  ortho(l, r, b, t, n, f) {
    return new Float32Array([2/(r-l),0,0,0, 0,2/(t-b),0,0, 0,0,-2/(f-n),0, -(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);
  },
  lookAt(e, t, u) {
    let zx = e[0]-t[0], zy = e[1]-t[1], zz = e[2]-t[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1]*zz - u[2]*zy, xy = u[2]*zx - u[0]*zz, xz = u[0]*zy - u[1]*zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
      -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]);
  },
  inv(a) {
    const a00=a[0],a01=a[1],a02=a[2],a03=a[3],a10=a[4],a11=a[5],a12=a[6],a13=a[7],
      a20=a[8],a21=a[9],a22=a[10],a23=a[11],a30=a[12],a31=a[13],a32=a[14],a33=a[15];
    const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,
      b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,
      b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
    const det = 1 / (b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
    const o = new Float32Array(16);
    o[0]=(a11*b11-a12*b10+a13*b09)*det; o[1]=(a02*b10-a01*b11-a03*b09)*det;
    o[2]=(a31*b05-a32*b04+a33*b03)*det; o[3]=(a22*b04-a21*b05-a23*b03)*det;
    o[4]=(a12*b08-a10*b11-a13*b07)*det; o[5]=(a00*b11-a02*b08+a03*b07)*det;
    o[6]=(a32*b02-a30*b05-a33*b01)*det; o[7]=(a20*b05-a22*b02+a23*b01)*det;
    o[8]=(a10*b10-a11*b08+a13*b06)*det; o[9]=(a01*b08-a00*b10-a03*b06)*det;
    o[10]=(a30*b04-a31*b02+a33*b00)*det; o[11]=(a21*b02-a20*b04-a23*b00)*det;
    o[12]=(a11*b07-a10*b09-a12*b06)*det; o[13]=(a00*b09-a01*b07+a02*b06)*det;
    o[14]=(a31*b01-a30*b03-a32*b00)*det; o[15]=(a20*b03-a21*b01+a22*b00)*det;
    return o;
  },
  xform(m, x, y, z) {
    const w = m[3]*x + m[7]*y + m[11]*z + m[15];
    return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w, (m[1]*x+m[5]*y+m[9]*z+m[13])/w, (m[2]*x+m[6]*y+m[10]*z+m[14])/w, w];
  },
};

const _hexCache = {};
function hexRGB(h) {
  if (typeof h !== 'string') return h;
  if (_hexCache[h]) return _hexCache[h];
  let s = h.replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join('');
  const n = parseInt(s, 16);
  return (_hexCache[h] = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]);
}

// material ids
const MAT = { PLAIN: 0, ROAD: 1, GROUND: 2, SKY: 3, GLOSS: 4, CAR: 5 };

const GL = (() => {
  let gl, prog, dprog, U = {}, DU = {}, canvas, shadowFB, shadowTex;
  const SH = 2048;
  const queue = [], trans = [];
  const meshes = {};
  let lightVP = M4.ident(), skyMesh;
  const LIGHT = (() => { const l = [0.42, 0.8, 0.43], n = Math.hypot(...l); return l.map(v => v / n); })();

  const VS = `#version 300 es
  in vec3 aPos; in vec3 aNor; in vec3 aCol;
  uniform mat4 uVP, uM, uLVP;
  out vec3 vN; out vec3 vW; out vec3 vC; out vec4 vL;
  void main(){ vec4 w = uM*vec4(aPos,1.); vW=w.xyz; vN=mat3(uM)*aNor; vC=aCol; vL=uLVP*w; gl_Position=uVP*w; }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vW; in vec3 vC; in vec4 vL;
  uniform vec3 uColor, uLight, uCam, uSkyTop, uSkyHor, uSun;
  uniform float uAlpha, uEmis, uFogN, uFogF, uHazeY; uniform int uMat; uniform bool uShadowOn;
  uniform highp sampler2D uShadow;
  out vec4 o;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  vec3 sky(vec3 d){
    float h = clamp(d.y*1.3+.08, 0., 1.);
    vec3 c = mix(uSkyHor, uSkyTop, pow(h, .6));
    if (d.y < 0.) c = mix(uSkyHor, uSkyHor*vec3(.82,.88,.98), clamp(-d.y*2.,0.,1.));
    if (d.y > .02) { // soft clouds painted on the dome
      vec2 q = d.xz/(d.y+.25)*1.6;
      float cl = vnoise(q*1.3)*.55 + vnoise(q*3.1)*.3 + vnoise(q*7.)*.15;
      cl = smoothstep(.55, .85, cl) * smoothstep(.02, .25, d.y);
      c = mix(c, vec3(1.), cl*.75);
    }
    float s = max(dot(d, uLight), 0.);
    return c + uSun*(pow(s, 900.)*6. + pow(s, 14.)*.25 + pow(s, 3.)*.06);
  }
  float shadow(){
    if(!uShadowOn) return 1.;
    vec3 p = vL.xyz/vL.w*.5+.5;
    if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
    float s=0., b=.0012; vec2 t=vec2(1./${SH}.);
    for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s += (p.z-b > texture(uShadow, p.xy+vec2(i,j)*t*.9).r) ? 0. : 1.;
    return mix(.25, 1., s/25.);
  }
  void main(){
    vec3 V = vW - uCam; float dist = length(V); V/=dist;
    if(uMat==3){ o=vec4(sky(V),1.); return; }
    vec3 n = normalize(vN);
    vec3 base = uColor*vC;
    float spec = 0.;
    if(uMat==1){ float g = vnoise(vW.xz*2.5)*.5 + vnoise(vW.xz*.35)*.5; base *= .86 + .22*g; spec=.08; }
    if(uMat==2){ float g = vnoise(vW.xz*.8)*.6 + vnoise(vW.xz*4.)*.4; base *= .8 + .35*g; }
    if(uMat==4) spec = .55;
    if(uMat==5) base *= .86;                          // car paint: a deeper base coat under the clear coat
    float sh = shadow();
    float d = max(dot(n, uLight), 0.)*sh;
    float hemi = .5+.5*n.y;
    vec3 amb = mix(vec3(.40,.40,.42), vec3(.50,.60,.78), hemi);   // light bounces up off the sea of clouds below
    vec3 c = base*(amb*.85 + uSun*d*1.05);
    if(spec>0.){ vec3 hv = normalize(uLight - V); c += uSun*pow(max(dot(n,hv),0.), 60.)*spec*sh; }
    if(uMat==4){ float fr = pow(1.-max(dot(n,-V),0.), 3.); c += sky(reflect(V,n))*fr*.35; }
    if(uMat==5){ // clear coat: a sharp sun glint, a soft sheen, metallic flake, and the world reflected with a horizon line
      vec3 hv = normalize(uLight - V); float nh = max(dot(n,hv),0.);
      c += uSun*(pow(nh, 220.)*1.6 + pow(nh, 22.)*.18)*sh;
      c += uSun*pow(nh, 6.)*smoothstep(.72, 1., vnoise(vW.xz*90. + vW.y*57.))*.12*sh;
      vec3 r = reflect(V,n); float fr = .05 + .95*pow(1.-max(dot(n,-V),0.), 5.);
      vec3 env = r.y > 0. ? sky(r) : mix(vec3(.16,.18,.17), vec3(.55,.62,.7), smoothstep(-.35, 0., r.y));
      env = mix(env, vec3(.95), smoothstep(.012, 0., abs(r.y))*.35);   // a bright horizon line sliding over the curves
      c = mix(c, env, clamp(fr*.75 + .06, 0., 1.));
    }
    c = mix(c, base*1.25, uEmis);
    c = c*(1.06) / (1. + c*.06);                       // gentle highlight roll-off
    float lum = dot(c, vec3(.299,.587,.114)); c = mix(vec3(lum), c, 1.12); // a touch more colour
    float f = smoothstep(uFogN, uFogF, dist);
    f = max(f, smoothstep(uHazeY, uHazeY-110., vW.y));   // haze in the depths: pillars and towers vanish into it
    vec3 fogc = sky(normalize(vec3(V.x, max(V.y, .02), V.z)));
    fogc = mix(fogc, vec3(.93,.96,1.), smoothstep(uHazeY+20., uHazeY-90., vW.y)*.6);   // the depths glow a soft cloud white
    c = mix(c, fogc, f);
    o = vec4(c, uAlpha);
  }`;
  const DVS = `#version 300 es
  in vec3 aPos; uniform mat4 uLVP, uM;
  void main(){ gl_Position = uLVP*uM*vec4(aPos,1.); }`;
  const DFS = `#version 300 es
  precision mediump float; out vec4 o; void main(){ o=vec4(1); }`;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aNor'); gl.bindAttribLocation(p, 2, 'aCol');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  function upload(d, old) {
    if (old) { gl.deleteVertexArray(old.vao); old.bufs.forEach(b => gl.deleteBuffer(b)); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const bufs = [d.p, d.n, d.c].map((arr, loc) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr instanceof Float32Array ? arr : new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      return b;
    });
    gl.bindVertexArray(null);
    return { vao, bufs, count: d.p.length / 3 };
  }

  // ---- primitive builders: {p, n, c} ----
  function tri(d, a, b, c, n) { d.p.push(...a, ...b, ...c); d.n.push(...n, ...n, ...n); d.c.push(1,1,1, 1,1,1, 1,1,1); }
  function quad(d, a, b, c, e, n) { tri(d, a, b, c, n); tri(d, a, c, e, n); }
  function box() {
    const d = { p: [], n: [], c: [] }, h = 0.5;
    quad(d, [h,-h,-h],[h,h,-h],[h,h,h],[h,-h,h],[1,0,0]);
    quad(d, [-h,-h,h],[-h,h,h],[-h,h,-h],[-h,-h,-h],[-1,0,0]);
    quad(d, [-h,h,-h],[-h,h,h],[h,h,h],[h,h,-h],[0,1,0]);
    quad(d, [-h,-h,h],[-h,-h,-h],[h,-h,-h],[h,-h,h],[0,-1,0]);
    quad(d, [-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h],[0,0,1]);
    quad(d, [h,-h,-h],[-h,-h,-h],[-h,h,-h],[h,h,-h],[0,0,-1]);
    return d;
  }
  // wedge: box whose top slopes from y=-.5 at z=-.5 up to y=.5 at z=.5
  function wedge() {
    const d = { p: [], n: [], c: [] }, h = 0.5, sn = [0, 1, -1].map(v => v / Math.SQRT2);
    tri(d, [-h,-h,-h],[-h,-h,h],[-h,h,h],[-1,0,0]);
    tri(d, [h,-h,-h],[h,h,h],[h,-h,h],[1,0,0]);
    quad(d, [-h,-h,-h],[-h,h,h],[h,h,h],[h,-h,-h], sn);
    quad(d, [-h,-h,h],[-h,-h,-h],[h,-h,-h],[h,-h,h],[0,-1,0]);
    quad(d, [-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h],[0,0,1]);
    return d;
  }
  function cyl(n, r2 = 0.5) {
    const d = { p: [], n: [], c: [] }, r1 = 0.5;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const am = (a0 + a1) / 2, nn = [Math.cos(am), r1 - r2, Math.sin(am)], nl = Math.hypot(...nn);
      quad(d, [c0*r1,-.5,s0*r1], [c0*r2,.5,s0*r2], [c1*r2,.5,s1*r2], [c1*r1,-.5,s1*r1], nn.map(v => v / nl));
      if (r2 > 0) tri(d, [0,.5,0], [c1*r2,.5,s1*r2], [c0*r2,.5,s0*r2], [0,1,0]);
      tri(d, [0,-.5,0], [c0*r1,-.5,s0*r1], [c1*r1,-.5,s1*r1], [0,-1,0]);
    }
    return d;
  }
  function sphere(seg = 14, rings = 9) {
    const d = { p: [], n: [], c: [] };
    const pt = (i, j) => { const th = j / rings * Math.PI, ph = i / seg * Math.PI * 2;
      return [Math.sin(th) * Math.cos(ph) * .5, Math.cos(th) * .5, Math.sin(th) * Math.sin(ph) * .5]; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), e = pt(i, j + 1);
      tri(d, a, b, c, [0,0,0]); tri(d, a, c, e, [0,0,0]);
    }
    for (let i = 0; i < d.p.length; i += 3) { const l = Math.hypot(d.p[i], d.p[i+1], d.p[i+2]) || 1; d.n[i] = d.p[i]/l; d.n[i+1] = d.p[i+1]/l; d.n[i+2] = d.p[i+2]/l; }
    return d;
  }
  const prims = { box: box(), cyl: cyl(18), cone: cyl(12, 0), sphere: sphere(), wedge: wedge(), lowsphere: sphere(8, 6) };

  // append a primitive into a merged geometry, transformed by m and tinted
  function addPrim(dst, name, m, col) {
    const s = prims[name], c = hexRGB(col);
    for (let i = 0; i < s.p.length; i += 3) {
      const x = s.p[i], y = s.p[i+1], z = s.p[i+2];
      dst.p.push(m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]);
      const nx = s.n[i], ny = s.n[i+1], nz = s.n[i+2];
      let ax = m[0]*nx+m[4]*ny+m[8]*nz, ay = m[1]*nx+m[5]*ny+m[9]*nz, az = m[2]*nx+m[6]*ny+m[10]*nz;
      const l = Math.hypot(ax, ay, az) || 1; dst.n.push(ax/l, ay/l, az/l);
      dst.c.push(c[0], c[1], c[2]);
    }
  }

  function init(cv) {
    canvas = cv;
    gl = cv.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    prog = program(VS, FS); dprog = program(DVS, DFS);
    ['uVP','uM','uLVP','uColor','uLight','uCam','uSkyTop','uSkyHor','uSun','uAlpha','uEmis','uFogN','uFogF','uHazeY','uMat','uShadow','uShadowOn'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    ['uLVP','uM'].forEach(n => DU[n] = gl.getUniformLocation(dprog, n));
    for (const k in prims) meshes[k] = upload(prims[k]);
    skyMesh = meshes.sphere;
    shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    shadowFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return canvas.clientWidth / Math.max(1, canvas.clientHeight);
  }

  let frame = null;
  // focus = point the shadow map is centred on, radius = how much ground it covers
  function begin(vp, cam, opts) { frame = { vp, cam, ...opts }; queue.length = 0; trans.length = 0; }

  function draw(name, m, col, alpha = 1, emis = 0, mat = 0, cast = true) {
    const mesh = typeof name === 'string' ? meshes[name] : name;
    const item = [mesh, m, hexRGB(col), alpha, emis, mat, cast];
    if (alpha < 0.999) trans.push(item); else queue.push(item);
  }

  function end() {
    const f = frame;
    // shadow pass
    const L = LIGHT, R = f.radius, fc = f.focus;
    const eye = [fc[0] + L[0] * 300, fc[1] + L[1] * 300, fc[2] + L[2] * 300];
    lightVP = M4.mul(M4.ortho(-R, R, -R, R, 50, 700), M4.lookAt(eye, fc, [0, 1, 0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
    gl.viewport(0, 0, SH, SH);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(dprog);
    gl.uniformMatrix4fv(DU.uLVP, false, lightVP);
    gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.disable(gl.CULL_FACE);
    for (const it of queue) if (it[6]) { gl.uniformMatrix4fv(DU.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // main pass, then any extra views (the mirror)
    gl.useProgram(prog);
    scene(f.vp, f.cam, [0, 0, canvas.width, canvas.height], false);
    for (const v of f.views || []) {
      const r = [v.rect[0] * canvas.width, v.rect[1] * canvas.height, v.rect[2] * canvas.width, v.rect[3] * canvas.height].map(Math.round);
      scene(v.vp, v.cam, r, true, v.flip);
    }
    gl.bindVertexArray(null);
  }
  function scene(vp, cam, rect, scissor, flip) {
    const f = frame, L = LIGHT;
    gl.viewport(...rect);
    if (scissor) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...rect); }
    gl.clearColor(...f.skyHor, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (flip) gl.frontFace(gl.CW);
    gl.uniformMatrix4fv(U.uVP, false, vp);
    gl.uniformMatrix4fv(U.uLVP, false, lightVP);
    gl.uniform3f(U.uCam, ...cam); gl.uniform3f(U.uLight, ...L); gl.uniform1f(U.uHazeY, f.hazeY ?? -60);
    gl.uniform3f(U.uSkyTop, ...f.skyTop); gl.uniform3f(U.uSkyHor, ...f.skyHor); gl.uniform3f(U.uSun, ...f.sun);
    gl.uniform1f(U.uFogN, f.fogN); gl.uniform1f(U.uFogF, f.fogF);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(U.uShadow, 0);
    gl.uniform1i(U.uShadowOn, 1);
    // sky dome
    gl.depthMask(false); gl.disable(gl.CULL_FACE);
    rawDraw(skyMesh, M4.TRS(cam[0], cam[1], cam[2], 0, 1500, 1500, 1500), [1,1,1], 1, 0, MAT.SKY);
    gl.enable(gl.CULL_FACE); gl.depthMask(true);
    gl.disable(gl.BLEND);
    for (const it of queue) rawDraw(...it);
    gl.enable(gl.BLEND); gl.depthMask(false);
    trans.sort((a, b) => dist2(b[1], cam) - dist2(a[1], cam));
    for (const it of trans) rawDraw(...it);
    gl.depthMask(true);
    if (flip) gl.frontFace(gl.CCW);
    if (scissor) gl.disable(gl.SCISSOR_TEST);
  }
  function dist2(m, c) { const x = m[12] - c[0], y = m[13] - c[1], z = m[14] - c[2]; return x*x + y*y + z*z; }
  function rawDraw(mesh, m, col, alpha, emis, mat) {
    gl.uniformMatrix4fv(U.uM, false, m);
    gl.uniform3f(U.uColor, col[0], col[1], col[2]);
    gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uEmis, emis); gl.uniform1i(U.uMat, mat);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  // A smooth body built from cross-sections along z. Each station: [z, centreY, halfHeight, halfWidth, topTaper].
  // Sections are rounded rectangles (superellipses), joined with smooth normals and closed at both ends.
  function loft(stations, segs = 20, round = .42) {
    const d = { p: [], n: [], c: [] }, rings = [];
    for (const [z, yc, hh, w, tp] of stations) {
      const ring = [];
      for (let k = 0; k < segs; k++) {
        const a = k / segs * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const y = yc + hh * Math.sign(s) * Math.pow(Math.abs(s), round);
        const ww = w * (s > 0 ? 1 - (1 - tp) * Math.pow(Math.abs(s), 1.5) : 1);
        ring.push([ww * Math.sign(c) * Math.pow(Math.abs(c), round), y, z]);
      }
      rings.push(ring);
    }
    const R = rings.length, nrm = (i, k) => {
      const a = rings[i][(k + 1) % segs], b = rings[i][(k + segs - 1) % segs];
      const f = rings[Math.min(R - 1, i + 1)][k], g = rings[Math.max(0, i - 1)][k];
      const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [f[0] - g[0], f[1] - g[1], f[2] - g[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const p = rings[i][k], ctr = stations[i];
      if (n[0] * p[0] + n[1] * (p[1] - ctr[1]) < 0) n = n.map(x => -x);
      const l = Math.hypot(...n) || 1; return n.map(x => x / l);
    };
    const N = rings.map((r, i) => r.map((_, k) => nrm(i, k)));
    const push = (pt, nn) => { d.p.push(...pt); d.n.push(...nn); d.c.push(1, 1, 1); };
    for (let i = 0; i < R - 1; i++) for (let k = 0; k < segs; k++) {
      const k2 = (k + 1) % segs, A = [i, k], B = [i, k2], C = [i + 1, k2], D = [i + 1, k];
      // winding: outward when viewed from outside
      for (const [x, y] of [A, C, B, A, D, C]) push(rings[x][y], N[x][y]);
    }
    for (const [i, dir] of [[0, -1], [R - 1, 1]]) { // end caps
      const ctr = [0, stations[i][1], stations[i][0]];
      for (let k = 0; k < segs; k++) {
        const a = rings[i][k], b = rings[i][(k + 1) % segs];
        const tri = dir > 0 ? [ctr, a, b] : [ctr, b, a];
        for (const pt of tri) push(pt, [0, 0, dir]);
      }
    }
    // make sure every triangle faces outwards (flip any that don't)
    for (let t = 0; t < d.p.length; t += 9) {
      const P = d.p, a = [P[t], P[t + 1], P[t + 2]], b = [P[t + 3], P[t + 4], P[t + 5]], c = [P[t + 6], P[t + 7], P[t + 8]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const fn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const nn = [d.n[t], d.n[t + 1], d.n[t + 2]];
      if (fn[0] * nn[0] + fn[1] * nn[1] + fn[2] * nn[2] < 0) for (let j = 0; j < 3; j++) { const x = d.p[t + 3 + j]; d.p[t + 3 + j] = d.p[t + 6 + j]; d.p[t + 6 + j] = x; const y = d.n[t + 3 + j]; d.n[t + 3 + j] = d.n[t + 6 + j]; d.n[t + 6 + j] = y; }
    }
    return upload(d);
  }

  return { init, resize, begin, draw, end, upload, addPrim, loft, prims, MAT, LIGHT, get canvas() { return canvas; } };
})();
