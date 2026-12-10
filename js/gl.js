'use strict';
// Tiny WebGL2 renderer: matrices, a few primitive meshes and one lit shader.

const M4 = {
  ident() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    }
    return o;
  },
  T(x, y, z) { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]); },
  S(x, y, z) { return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]); },
  RY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); },
  RX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); },
  RZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); },
  chain(...ms) { let o = ms[0]; for (let i = 1; i < ms.length; i++) o = M4.mul(o, ms[i]); return o; },
  // translate * yaw * scale, the common case
  TRS(x, y, z, ry, sx, sy, sz) {
    const c = Math.cos(ry), s = Math.sin(ry);
    return new Float32Array([c*sx,0,-s*sx,0, 0,sy,0,0, s*sz,0,c*sz,0, x,y,z,1]);
  },
  persp(fovy, a, n, f) {
    const t = 1 / Math.tan(fovy / 2);
    return new Float32Array([t/a,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]);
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

function hexRGB(h) {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

const GL = (() => {
  let gl, prog, U = {}, canvas, VP, camPos = [0, 0, 0];
  const trans = [];
  const meshes = {};

  const VS = `#version 300 es
  in vec3 aPos; in vec3 aNor; in vec3 aCol;
  uniform mat4 uVP, uM;
  out vec3 vN; out vec3 vW; out vec3 vC;
  void main(){ vec4 w = uM*vec4(aPos,1.); vW=w.xyz; vN=mat3(uM)*aNor; vC=aCol; gl_Position=uVP*w; }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vW; in vec3 vC;
  uniform vec3 uColor, uLight, uFog, uCam; uniform float uAlpha, uEmis, uFogN, uFogF;
  out vec4 o;
  void main(){
    vec3 n = normalize(vN); float d = max(dot(n,uLight),0.); float h = .5+.5*n.y;
    vec3 b = uColor*vC; vec3 c = b*(.34+.26*h+.6*d); c = mix(c, b*1.2, uEmis);
    float f = smoothstep(uFogN,uFogF,distance(vW,uCam)); c = mix(c,uFog,f);
    o = vec4(c,uAlpha);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function upload(d) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [['aPos', d.p], ['aNor', d.n], ['aCol', d.c]].forEach(([name, arr]) => {
      const loc = gl.getAttribLocation(prog, name);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    return { vao, count: d.p.length / 3 };
  }

  // ---- primitive builders: {p, n, c} flat arrays ----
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
  // cylinder along y, radius .5 bottom / r2 top, height 1, centred
  function cyl(n, r2 = 0.5) {
    const d = { p: [], n: [], c: [] }, r1 = 0.5;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const am = (a0 + a1) / 2, sl = (r1 - r2);
      const nn = [Math.cos(am), sl, Math.sin(am)], nl = Math.hypot(...nn);
      quad(d, [c0*r1,-.5,s0*r1], [c0*r2,.5,s0*r2], [c1*r2,.5,s1*r2], [c1*r1,-.5,s1*r1], nn.map(v => v / nl));
      if (r2 > 0) tri(d, [0,.5,0], [c1*r2,.5,s1*r2], [c0*r2,.5,s0*r2], [0,1,0]);
      tri(d, [0,-.5,0], [c0*r1,-.5,s0*r1], [c1*r1,-.5,s1*r1], [0,-1,0]);
    }
    return d;
  }
  function sphere(seg = 10, rings = 7) {
    const d = { p: [], n: [], c: [] };
    const pt = (i, j) => { const th = j / rings * Math.PI, ph = i / seg * Math.PI * 2;
      return [Math.sin(th) * Math.cos(ph) * .5, Math.cos(th) * .5, Math.sin(th) * Math.sin(ph) * .5]; };
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), e = pt(i, j + 1);
      const m = [(a[0]+c[0])/2, (a[1]+c[1])/2, (a[2]+c[2])/2], l = Math.hypot(...m);
      quad(d, a, b, c, e, m.map(v => v / l));
    }
    return d;
  }

  function init(cv) {
    canvas = cv;
    gl = cv.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    ['uVP','uM','uColor','uLight','uFog','uCam','uAlpha','uEmis','uFogN','uFogF'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    meshes.box = upload(box());
    meshes.cyl = upload(cyl(16));
    meshes.cone = upload(cyl(10, 0));
    meshes.sphere = upload(sphere());
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const l = [0.45, 0.85, 0.3], ll = Math.hypot(...l);
    gl.uniform3f(U.uLight, l[0]/ll, l[1]/ll, l[2]/ll);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    return canvas.clientWidth / Math.max(1, canvas.clientHeight);
  }

  function begin(vp, cam, sky, fogN, fogF) {
    VP = vp; camPos = cam;
    gl.clearColor(sky[0], sky[1], sky[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(U.uVP, false, vp);
    gl.uniform3f(U.uCam, cam[0], cam[1], cam[2]);
    gl.uniform3f(U.uFog, sky[0], sky[1], sky[2]);
    gl.uniform1f(U.uFogN, fogN); gl.uniform1f(U.uFogF, fogF);
    gl.depthMask(true);
  }

  function raw(mesh, m, col, alpha, emis) {
    gl.uniformMatrix4fv(U.uM, false, m);
    gl.uniform3f(U.uColor, col[0], col[1], col[2]);
    gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uEmis, emis);
    gl.bindVertexArray(mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  // draw a mesh by name; transparent things are queued until end()
  function draw(name, m, col, alpha = 1, emis = 0) {
    if (typeof col === 'string') col = hexRGB(col);
    if (alpha < 0.999) { trans.push([meshes[name], m, col, alpha, emis]); return; }
    raw(meshes[name], m, col, 1, emis);
  }

  function end() {
    gl.depthMask(false);
    for (const t of trans) raw(...t);
    trans.length = 0;
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  return { init, resize, begin, draw, end, get canvas() { return canvas; } };
})();
