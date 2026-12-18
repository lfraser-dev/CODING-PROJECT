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
const MAT = { PLAIN: 0, ROAD: 1, GROUND: 2, SKY: 3, GLOSS: 4, CAR: 5, WATER: 6, SEA: 7, GLASS: 8 };

const GL = (() => {
  let gl, prog, dprog, pprog, PU = {}, U = {}, DU = {}, canvas, shadowFB, shadowTex;
  const SH = 2048;
  const queue = [], trans = [];
  const meshes = {};
  let lightVP = M4.ident(), skyMesh;
  const LIGHT = (() => { const l = [0.42, 0.8, 0.43], n = Math.hypot(...l); return l.map(v => v / n); })();

  // the swell on open water: a few long rolling waves in different directions. Returns height, and its slope in x and z
  const SWELL = `
  vec3 swell(vec2 p, float T){
    vec2 d1 = vec2(.8,.6), d2 = vec2(-.45,.89), d3 = vec2(.2,-.98), d4 = vec2(-.95,-.3);
    float a1 = dot(p,d1)*.055 + T*.75, a2 = dot(p,d2)*.09 + T*1.05, a3 = dot(p,d3)*.16 + T*1.5, a4 = dot(p,d4)*.27 + T*2.1;
    float h = .55*sin(a1) + .32*sin(a2) + .16*sin(a3) + .08*sin(a4);
    vec2 g = d1*.55*.055*cos(a1) + d2*.32*.09*cos(a2) + d3*.16*.16*cos(a3) + d4*.08*.27*cos(a4);
    return vec3(h, g);
  }`;
  const VS = `#version 300 es
  in vec3 aPos; in vec3 aNor; in vec3 aCol;
  uniform mat4 uVP, uM, uLVP; uniform float uWave, uTimeV;
  out vec3 vN; out vec3 vW; out vec3 vC; out vec4 vL; out float vH;
  ${SWELL}
  void main(){ vec4 w = uM*vec4(aPos,1.); vN=mat3(uM)*aNor; vH = 0.;
    if(uWave > 0. && vN.y > .5){ vec3 sw = swell(w.xz, uTimeV); w.y += sw.x*uWave; vN = vec3(-sw.y*uWave, 1., -sw.z*uWave); vH = sw.x; }   // open water rolls
    vW=w.xyz; vC=aCol; vL=uLVP*w; gl_Position=uVP*w; }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN; in vec3 vW; in vec3 vC; in vec4 vL; in float vH;
  uniform vec3 uColor, uLight, uCam, uSkyTop, uSkyHor, uSun;
  uniform float uAlpha, uEmis, uFogN, uFogF, uHazeY, uNight, uTime; uniform int uMat, uPcf; uniform bool uShadowOn; uniform vec4 uMoon, uFx;
  uniform highp sampler2D uShadow;
  out vec4 o;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  vec3 sky(vec3 d){
    float h = clamp(d.y*1.3+.08, 0., 1.);
    vec3 c = mix(uSkyHor, uSkyTop, pow(h, .6));
    if (d.y < 0.) c = mix(uSkyHor, uSkyHor*vec3(.82,.88,.98), clamp(-d.y*2.,0.,1.));
    if (uMoon.w > 0.) { float md = dot(d, uMoon.xyz);   // a big full moon with a pale halo (painted on the sky, so the fog can't hide it)
      c += vec3(.55,.6,.85)*pow(max(md, 0.), 90.)*.55 + vec3(.3,.32,.45)*pow(max(md, 0.), 12.)*.25;
      float disc = smoothstep(uMoon.w - .0012, uMoon.w + .0004, md);
      vec2 mq = (d.xz - uMoon.xz)*90.; c = mix(c, vec3(1.02,.98,.88) - (vnoise(mq)*.5 + vnoise(mq*2.3)*.3)*.22, disc); }
    if (uFx.x == 1. && d.y > -.05) { // the northern lights: green curtains with violet tops, rippling slowly, vertical rays in them
      vec2 q = d.xz/(max(d.y, 0.) + .3);
      float a = 0.;
      for (int i = 0; i < 3; i++) { float fi = float(i);
        float wv = q.x*.55 + q.y*.25*fi + fi*1.9 + sin(q.y*.9 + uTime*.11 + fi*2.)*.9 + vnoise(q*.5 + vec2(uTime*.03, fi*5.))*2.4;
        float ln = abs(fract(wv*.28) - .5);
        float cur = smoothstep(.16, .0, ln)*(.65 + .35*sin(uTime*.7 + fi*3. + q.x));
        float rays = .45 + .55*vnoise(vec2(wv*18., fi*7. + uTime*.4));
        a += cur*rays*(.7 - fi*.15); }
      float hgt = smoothstep(-.02, .22, d.y)*smoothstep(.95, .4, d.y);
      vec3 ac = mix(vec3(.12, 1., .55), vec3(.55, .35, 1.), smoothstep(.3, .75, d.y));
      c += ac*a*hgt*1.1;
    }
    if (uFx.x == 2.) { // under the sea: light from the surface above, shafts of it slanting down, a shimmering surface overhead
      float up = clamp(d.y*.5 + .5, 0., 1.);
      float az = atan(d.z, d.x);
      float sh = vnoise(vec2(az*9., uTime*.12))*vnoise(vec2(az*23. + 3., uTime*.2));
      c += vec3(.3, .6, .7)*sh*smoothstep(.15, .85, up)*.4;
      if (d.y > .45) { vec2 q = d.xz/d.y*6.; float rip = vnoise(q + uTime*.3)*vnoise(q*1.7 - uTime*.25); c += vec3(.6, .85, .9)*smoothstep(.25, .55, rip)*smoothstep(.45, .9, d.y)*.6; }
      return c;
    }
    if (d.y > .02) { // soft clouds painted on the dome
      vec2 q = d.xz/(d.y+.25)*1.6;
      float cl = vnoise(q*1.3)*.55 + vnoise(q*3.1)*.3 + vnoise(q*7.)*.15;
      cl = smoothstep(.55, .85, cl) * smoothstep(.02, .25, d.y);
      c = mix(c, mix(vec3(1.), uSkyHor*1.5 + vec3(.04,.02,.08), uNight), cl*.75);
      if (uNight > 0.) { // stars, twinkling a little
        vec2 sq = d.xz/(d.y + .3)*230.; float st = h21(floor(sq));
        c += vec3(.85, .88, 1.)*step(.9962, st)*smoothstep(.04, .3, d.y)*(1. - cl)*uNight*(1.2 + .8*h21(floor(sq) + 7.));
      }
    }
    float s = max(dot(d, uLight), 0.);
    return c + uSun*(pow(s, 900.)*6. + pow(s, 14.)*.25 + pow(s, 3.)*.06);
  }
  float shadow(){
    if(!uShadowOn) return 1.;
    vec3 p = vL.xyz/vL.w*.5+.5;
    if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.) return 1.;
    float s=0., b=.0012; vec2 t=vec2(1./${SH}.);
    for(int i=-uPcf;i<=uPcf;i++) for(int j=-uPcf;j<=uPcf;j++) s += (p.z-b > texture(uShadow, p.xy+vec2(i,j)*t*(uPcf > 1 ? .9 : 1.6)).r) ? 0. : 1.;
    float nn = float(2*uPcf+1); return mix(.25, 1., s/(nn*nn));
  }
  void main(){
    vec3 V = vW - uCam; float dist = length(V); V/=dist;
    if(uMat==3){ o=vec4(sky(V),1.); return; }
    vec3 n = normalize(vN);
    vec3 base = uColor*vC;
    float spec = 0.;
    float near = 1. - smoothstep(25., 110., dist);     // fine detail fades with distance (no shimmering far away)
    if(uMat==1){ // asphalt: big soft patches, repaired squares, aggregate speckle, a few polished, glossier bits
      float g = vnoise(vW.xz*2.5)*.5 + vnoise(vW.xz*.35)*.5; base *= .86 + .22*g;
      float pa = vnoise(vW.xz*.09 + 7.3); base *= mix(1., .86, smoothstep(.63, .67, pa));
      base *= 1. + (vnoise(vW.xz*31.) - .5)*.2*near + (h21(floor(vW.xz*40.)) - .5)*.06*near;
      spec = .06 + .14*smoothstep(.45, .85, vnoise(vW.xz*.22 + 3.1));
    }
    if(uMat==2){ // grass and earth: lush and dry patches, blade grain close up, rocky banding on steep slopes
      float g = vnoise(vW.xz*.8)*.6 + vnoise(vW.xz*4.)*.4; base *= .8 + .35*g;
      float green = clamp((base.g - max(base.r, base.b))*5., 0., 1.);
      float pt = vnoise(vW.xz*.05 + 11.);
      base = mix(base, base*vec3(1.16, 1.06, .7), smoothstep(.55, .8, pt)*.55*green);     // dry, yellowed patches
      base = mix(base, base*vec3(.78, .92, .78), smoothstep(.45, .2, pt)*.45*green);      // deeper, lusher green
      base *= 1. + (vnoise(vW.xz*9.) - .5)*.26*near*green + (vnoise(vW.xz*23. + 4.) - .5)*.14*near*green;   // soft blade grain, no pixel blocks
      float gl0 = dot(base, vec3(.3, .59, .11)); base = mix(base, vec3(gl0)*vec3(.92, 1.04, .82), .2*green);                    // a less neon, more natural green
      float steep = smoothstep(.62, .3, n.y);
      float st = vnoise(vec2(vW.y*1.4, (vW.x + vW.z)*.12)) * .6 + vnoise(vW.xz*.7 + vW.y)*.4;
      base *= mix(1., .72 + .52*st, steep);
    }
    if(uMat==4) spec = .55;
    if(uMat==5) base *= .86;                          // car paint: a deeper base coat under the clear coat
    float sh = shadow();
    float d = max(dot(n, uLight), 0.)*sh;
    float hemi = .5+.5*n.y;
    vec3 amb = mix(vec3(.40,.40,.42), vec3(.50,.60,.78), hemi);   // light bounces up off the sea of clouds below
    amb = mix(amb, mix(vec3(.2,.17,.34), vec3(.34,.32,.62), hemi), uNight);   // at night: a dim violet glow
    if (uFx.x == 1.) amb = mix(vec3(.12, .19, .26), vec3(.27, .43, .5), hemi);   // polar night: a cold blue fill with a breath of green from the aurora
    if (uFx.x == 2.) amb = mix(vec3(.08, .2, .26), vec3(.22, .45, .55), hemi);   // deep water: blue-green light from above, dark below
    vec3 c = base*(amb*.85 + uSun*d*1.05);
    if(spec>0.){ vec3 hv = normalize(uLight - V); c += uSun*pow(max(dot(n,hv),0.), 60.)*spec*sh; }
    if(uMat==4){ float fr = pow(1.-max(dot(n,-V),0.), 3.); c += sky(reflect(V,n))*fr*.35; }
    if(uMat==1 && uNight > 0.){ // the pinball playfield: a polished, lacquered table that mirrors the night sky
      float fr = .06 + .94*pow(1.-max(dot(n,-V),0.), 5.); c = mix(c, sky(reflect(V,n)), clamp(fr*.6, 0., .6));
      vec3 hv = normalize(uLight - V); c += uSun*pow(max(dot(n,hv),0.), 120.)*.8*sh;
    }
    if(uMat==5){ // clear coat: a sharp sun glint, a soft sheen, metallic flake, and the world reflected with a horizon line
      c *= mix(.48, 1., smoothstep(-.55, .4, n.y));   // the lower body falls into shade, so the car reads as a solid shape, not a flat cut-out
      vec3 hv = normalize(uLight - V); float nh = max(dot(n,hv),0.);
      c += uSun*(pow(nh, 220.)*1.6 + pow(nh, 22.)*.18)*sh;
      c += uSun*pow(nh, 6.)*smoothstep(.72, 1., vnoise(vW.xz*90. + vW.y*57.))*.12*sh;
      vec3 r = reflect(V,n); float fr = .05 + .95*pow(1.-max(dot(n,-V),0.), 5.);
      vec3 env = r.y > 0. ? sky(r) : mix(vec3(.16,.18,.17), vec3(.55,.62,.7), smoothstep(-.35, 0., r.y));
      env = mix(env, vec3(.95), smoothstep(.012, 0., abs(r.y))*.35);   // a bright horizon line sliding over the curves
      c = mix(c, env, clamp(fr*.75 + .06, 0., 1.));
    }
    if(uMat==8){ // tinted car glass: dark, with the world reflected in it (a horizon line sliding over it) and a tight sun glint, never a white slab
      vec3 hv = normalize(uLight - V); float nh = max(dot(n,hv),0.);
      vec3 r = reflect(V,n); float fr = .08 + .92*pow(1.-max(dot(n,-V),0.), 4.);
      vec3 env = r.y > 0. ? sky(r)*.75 : mix(vec3(.08,.09,.1), vec3(.35,.4,.46), smoothstep(-.4, 0., r.y));
      env = mix(env, vec3(.9), smoothstep(.015, 0., abs(r.y))*.3);
      c = mix(base*.35, env, clamp(fr*.7 + .12, 0., .85)) + uSun*pow(nh, 400.)*1.2*sh;
    }
    float wa = 1.;
    if(uMat==6 || uMat==7){ // water: rolling waves in several directions, fine ripples close up, the sky mirrored by Fresnel, sun glitter, drifting foam
      vec2 p = vW.xz; float T = uTime; vec2 g = vec2(0.);
      g += vec2(.8,.6)*cos(dot(p, vec2(.8,.6))*.21 + T*1.1)*.30;
      g += vec2(-.5,.86)*cos(dot(p, vec2(-.5,.86))*.47 + T*1.7)*.20;
      g += vec2(.3,-.95)*cos(dot(p, vec2(.3,-.95))*1.1 + T*2.5)*.12;
      g += vec2(-.9,-.4)*cos(dot(p, vec2(-.9,-.4))*2.6 + T*3.6)*.08*near;
      g += (vec2(vnoise(p*1.9 + T*.7), vnoise(p*1.9 - T*.6 + 5.)) - .5)*.5*near;
      float flow = clamp(1. - n.y, 0., 1.);                        // on a slope (a chute) the ripples stream downhill
      vec3 wn = normalize(n + vec3(-g.x, 0., -g.y)*(.22 + flow*.4));
      float ndv = max(dot(wn, -V), 0.), fr = .02 + .98*pow(1. - ndv, 5.);
      vec3 deep = base*.55, shallow = base*vec3(.85, 1.15, 1.1) + vec3(.02, .06, .05);
      vec3 body = mix(shallow, deep, smoothstep(.15, .9, ndv*.6 + .3))*(amb*.8 + uSun*d*.45);
      vec3 rv = reflect(V, wn); vec3 env = sky(vec3(rv.x, abs(rv.y), rv.z));
      body += shallow*uSun*smoothstep(.1, .9, vH)*.35*(1. - fr);   // light through the crests: turquoise where the swell is thin
      c = mix(body, env, clamp(fr*.9 + .04, 0., 1.));
      vec3 hv = normalize(uLight - V); float nh = max(dot(wn, hv), 0.);
      c += uSun*(pow(nh, 420.)*5. + pow(nh, 60.)*.25)*sh;            // the sun glinting off the wave tops
      float fo = vnoise(p*.35 + vec2(T*.15, -T*.1))*.55 + vnoise(p*1.6 - T*.35)*.45;
      fo = smoothstep(.66, .86, fo + flow*.25 + smoothstep(.55, 1.05, vH)*.35);   // (and foam on the crests of the swell)
      c = mix(c, vec3(.92, .96, 1.)*(amb + uSun*d*.6), fo*(.25 + flow*.5));   // foam, thicker where it's rushing
      wa = mix(.72, 1., clamp(fr + fo*.5, 0., 1.));                   // see a little way in when looking straight down
    }
    if(uMat!=3){ float rim = pow(1. - max(dot(n, -V), 0.), 4.); c += uSkyHor*rim*.10*(.4 + .6*max(n.y, 0.))*sh; }   // a soft sky rim on every edge
    c = mix(c, base*(1.25 + 2.2*smoothstep(.6, 1., uEmis)), uEmis);   // really bright things go over 1, so they bloom
    c = c*(1.06) / (1. + c*.06);                       // gentle highlight roll-off
    float lum = dot(c, vec3(.299,.587,.114)); c = mix(vec3(lum), c, 1.02);
    if (uFx.x == 2. && uMat != 3) { // sunlight through the waves: rippling caustics on everything facing up
      vec2 cp = vW.xz*.13 + vW.y*.02; float T2 = uTime*.6;
      vec2 q1 = cp + vec2(sin(cp.y*1.7 + T2), cos(cp.x*1.5 - T2*.8))*.6, q2 = cp*1.6 + vec2(cos(cp.y*2.1 - T2*1.2), sin(cp.x*1.9 + T2))*.5;
      float ca = pow(abs(sin(q1.x*3.1) + sin(q1.y*3.4)), 3.)*.12 + pow(abs(sin(q2.x*2.6 + q2.y*2.2)), 6.)*.35;
      c *= vec3(.78, .9, .98);   // the water soaks up the reds
      c += base*vec3(.55, .8, .85)*ca*.4*max(n.y, 0.)*(.6 + .4*sh)*smoothstep(220., 30., dist);
    }
    float f = smoothstep(uFogN, uFogF, dist);
    f = max(f, smoothstep(uHazeY, uHazeY-110., vW.y));   // haze in the depths: pillars and towers vanish into it
    vec3 fogc = sky(normalize(vec3(V.x, max(V.y, .02), V.z)));
    fogc = mix(fogc, mix(vec3(.93,.96,1.), uSkyHor*1.3, uNight), smoothstep(uHazeY+20., uHazeY-90., vW.y)*.6);   // the depths glow a soft cloud white
    c = mix(c, fogc, f);
    o = vec4(c, uAlpha*wa);
  }`;
  // ---- post-processing: a full-screen triangle, a bright pass, blurs, and the final composite
  const PVS = `#version 300 es
  out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv = p; gl_Position = vec4(p*2.-1., 0., 1.); }`;
  const BRIGHT = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 px; uniform float th, knee; out vec4 o;
  void main(){ vec3 c = (texture(t, uv + px*vec2(-.5,-.5)).rgb + texture(t, uv + px*vec2(.5,-.5)).rgb + texture(t, uv + px*vec2(-.5,.5)).rgb + texture(t, uv + px*vec2(.5,.5)).rgb)*.25;
    float b = max(c.r, max(c.g, c.b)), w = clamp((b - th)/knee, 0., 1.); o = vec4(c*w*w, 1.); }`;
  const DOWN = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 px; out vec4 o;
  void main(){ o = vec4((texture(t, uv + px*vec2(-1,-1)).rgb + texture(t, uv + px*vec2(1,-1)).rgb + texture(t, uv + px*vec2(-1,1)).rgb + texture(t, uv + px*vec2(1,1)).rgb)*.25, 1.); }`;
  const BLUR = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D t; uniform vec2 px; out vec4 o;
  void main(){ vec3 c = texture(t, uv).rgb*.227;
    c += (texture(t, uv + px*1.385).rgb + texture(t, uv - px*1.385).rgb)*.316;
    c += (texture(t, uv + px*3.231).rgb + texture(t, uv - px*3.231).rgb)*.07; o = vec4(c, 1.); }`;
  const COMP = `#version 300 es
  precision highp float; in vec2 uv; uniform sampler2D t, b1, b2; uniform float bloom, vig, sunTh; uniform vec2 res; uniform vec3 sunP; out vec4 o;
  float sh(float x){ return x < .78 ? x : .78 + .22*(1. - exp(-(x - .78)/.22)); }            // a filmic shoulder: highlights roll off instead of clipping
  void main(){
    vec3 c = texture(t, uv).rgb;
    vec3 bl = texture(b1, uv).rgb*.55 + texture(b2, uv).rgb*.75;
    c += bl*bloom;
    if (sunP.z > 0.) { // the sun in the lens: only if it's really in view (bright where it should be, so not when it's behind a mountain)
      vec3 sc = texture(t, sunP.xy).rgb + texture(t, sunP.xy + vec2(.004, 0)).rgb + texture(t, sunP.xy - vec2(.004, 0)).rgb;
      float vis = smoothstep(sunTh, sunTh*1.6, dot(sc, vec3(.33))/3.)*sunP.z;
      if (vis > 0.) {
        vec2 a = vec2(res.x/res.y, 1.), d = (uv - sunP.xy)*a; float r = length(d);
        c += vec3(1., .86, .62)*vis*(exp(-r*9.)*.35 + exp(-r*2.5)*.06);                                  // glare round the sun
        c += vec3(1., .9, .75)*vis*exp(-abs(d.y)*180.)*exp(-abs(d.x)*3.)*.12;                         // a horizontal streak
        vec2 dir = vec2(.5) - sunP.xy;
        for (int i = 0; i < 4; i++) { float k = float(i)*.45 + .45, rr = .02 + .025*float(i%3);        // ghosts along the line through the middle of the screen
          vec2 gp = sunP.xy + dir*k*2.; float g = smoothstep(rr, rr*.6, length((uv - gp)*a));
          c += mix(vec3(.4,.7,1.), vec3(1.,.6,.35), float(i)/3.)*g*vis*.05; }
      }
    }
    c = vec3(sh(c.r), sh(c.g), sh(c.b));
    float l = dot(c, vec3(.2126, .7152, .0722));
    c = mix(c, c*vec3(.95, .99, 1.06), (1. - l)*.35);                                       // cool, clean shadows
    c = mix(c, c*vec3(1.05, 1.01, .94), smoothstep(.55, 1., l)*.4);                         // warm sunny highlights
    c = mix(vec3(l), c, 1.08);
    c = mix(c, c*c*(3. - 2.*c), .18);                                                        // a little contrast
    vec2 q = uv - .5; c *= 1. - vig*smoothstep(.35, .95, length(q*vec2(res.x/res.y, 1.)*.9));
    c += (fract(sin(dot(uv*res, vec2(12.9898, 78.233)))*43758.5453) - .5)/255.;              // dither: no banding in the sky
    o = vec4(c, 1.);
  }`;
  // ---- sprites: textured quads (the sponsor boards) and soft blob shadows under the cars
  const SVS = `#version 300 es
  in vec3 aPos; uniform mat4 uVP, uM; uniform vec4 uUV; out vec2 vUV; out vec3 vW; out vec3 vN;
  void main(){ vec4 w = uM*vec4(aPos, 1.); vW = w.xyz; vN = normalize(mat3(uM)*vec3(0, 0, 1)); vUV = uUV.xy + vec2(aPos.x + .5, .5 - aPos.y)*uUV.zw; gl_Position = uVP*w; }`;
  const SFS = `#version 300 es
  precision highp float; in vec2 vUV; in vec3 vW; in vec3 vN; uniform sampler2D uTex; uniform int uMode; uniform float uAlpha, uFogN, uFogF;
  uniform vec3 uLight, uSun, uCam, uSkyHor; out vec4 o;
  void main(){
    vec4 tx = texture(uTex, vUV);
    if (uMode == 1) { o = vec4(0., 0., 0., tx.a*uAlpha); return; }
    if (tx.a < .5) discard;
    float d = max(dot(normalize(vN), uLight), 0.);
    vec3 c = tx.rgb*(.62 + .5*d*uSun) + tx.rgb*.12;
    float f = smoothstep(uFogN, uFogF, length(vW - uCam));
    o = vec4(mix(c, uSkyHor, f*.92), 1.);
  }`;

  // ---- particles: soft camera-facing puffs (smoke, dust, steam, spray) and glowing additive flecks (fire, sparks, flashes)
  const PTV = `#version 300 es
  in vec3 aPos; uniform mat4 uVP; uniform vec3 uC, uR, uU; uniform vec3 uSz; out vec2 q; out vec3 vW;
  void main(){ float cr = cos(uSz.z), sr = sin(uSz.z); vec2 p = vec2(aPos.x*cr - aPos.y*sr, aPos.x*sr + aPos.y*cr);
    vec3 w = uC + uR*p.x*uSz.x*2. + uU*p.y*uSz.y*2.; q = aPos.xy*2.; vW = w; gl_Position = uVP*vec4(w, 1.); }`;
  const PTF = `#version 300 es
  precision highp float; in vec2 q; in vec3 vW; uniform vec4 uCol; uniform int uKind; uniform float uSeed, uFogN, uFogF, uLit, uT;
  uniform vec3 uCam, uSun, uSkyHor, uLightS; out vec4 o;
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  void main(){
    float fog = smoothstep(uFogN, uFogF, length(vW - uCam));
    if (uKind == 2) { // fire: turbulent flame rising and breaking up, white-yellow where it's hottest, through orange to a dark red edge
      float y = .5 - q.y*.5, t = uT*2.4 + uSeed*17.;                            // y: 0 at the base, 1 at the top (the quad runs top-down)
      vec2 p = vec2(q.x*1.15, y);
      vec2 w = vec2(vn(p*vec2(2.3, 1.8) + vec2(uSeed*3.1, -t*1.3)), vn(p*vec2(2.1, 1.6) + vec2(uSeed*5.7 + 7., -t*1.1))) - .5;
      p.x += w.x*(.25 + .55*y);                                                 // domain warp: the flame sways and curls more towards the top
      float n = vn(vec2(p.x*3., p.y*3.4 - t*2.2) + uSeed*2.)*.55 + vn(vec2(p.x*6.5, p.y*7. - t*3.6) + uSeed*4.)*.3 + vn(vec2(p.x*13., p.y*14. - t*5.5))*.15;
      float shape = 1.05 - y*1.05 - abs(p.x)*(1.25 + y*1.5);                    // broad at the base, narrowing upwards
      float dens = shape + (n - .5)*(.75 + .5*y);
      float a = smoothstep(-.06, .42, dens)*smoothstep(-.02, .16, y)*smoothstep(1., .7, abs(q.x))*smoothstep(1., .82, y);
      if (a <= 0.004) discard;
      float lum = dot(uCol.rgb, vec3(.3, .5, .2));                                // the particle cools as it ages: its colour says how hot it still is
      float heat = clamp((dens*1.5 - y*.35)*(.35 + .75*lum), 0., 1.);
      vec3 c = mix(vec3(.55, .07, .02), vec3(1., .38, .05), smoothstep(.0, .35, heat));
      c = mix(c, vec3(1., .7, .2), smoothstep(.35, .75, heat)); c = mix(c, vec3(1., .93, .7), smoothstep(.88, 1., heat));
      c = mix(c, vec3(.18, .1, .08), smoothstep(.55, .15, lum)*smoothstep(.2, .7, y)*.6);   // old flame turning to soot at the top
      a *= uCol.a*(1. - fog);
      o = vec4(c*a*(.7 + .6*heat), a*(.55 + .35*(1. - heat))); return; }   // (premultiplied: adds light, and blocks enough of what's behind that it stays fiery against a bright sky)
    if (uKind == 3) { // a fireball: a billowing ball, white-hot in the middle, orange, then dark and sooty round the rolling edge
      float r = length(q), t = uT*1.6 + uSeed*11.;
      vec2 w = vec2(vn(q*2.2 + vec2(uSeed*3., t*.7)), vn(q*2.2 + vec2(uSeed*5. + 4., -t*.6))) - .5;
      float n = vn((q + w*.6)*3.2 + uSeed*2.)*.6 + vn((q + w*.4)*7. - t*.5)*.4;
      float e = r + (n - .5)*.55;
      float a = smoothstep(1., .62, e);
      if (a <= 0.004) discard;
      float lum = dot(uCol.rgb, vec3(.3, .5, .2));
      float heat = clamp((1. - e*1.15 + (n - .5)*.4)*(.3 + .85*lum), 0., 1.);
      vec3 c = mix(vec3(.16, .09, .07), vec3(.75, .16, .03), smoothstep(.05, .3, heat));
      c = mix(c, vec3(1., .5, .08), smoothstep(.3, .6, heat)); c = mix(c, vec3(1., .9, .6), smoothstep(.78, 1., heat));
      a *= uCol.a*(1. - fog);
      o = vec4(c*a*(.75 + .5*heat), a*(.75 + .2*(1. - heat))); return; }
    float r = length(q); if (r > 1.) discard;
    if (uKind == 1) { // glow: a hot core fading out, added on top
      float a = pow(1. - r, 2.4); vec3 c = uCol.rgb*(.8 + 1.1*pow(1. - r, 5.));
      o = vec4(c*a*uCol.a*.75*(1. - fog), 0.); return; }
    // a puff: lumpy round edges, lit from the sun's side, darker underneath
    vec2 s = q*1.6 + uSeed*7.3;
    float n = vn(s)*.6 + vn(s*2.3 + 3.)*.4;
    float e = r + (n - .5)*.45;                                   // a wobbly edge
    float a = exp(-e*e*3.5) * (1. - smoothstep(.75, 1., r)) * (.8 + .4*n) * uCol.a;
    float lit = .72 + .38*clamp(dot(normalize(q + vec2(0., .001)), uLightS.xy)*.5 + .5 - r*.3, 0., 1.) + (n - .5)*.18;
    vec3 c = uCol.rgb*mix(1., lit*(.75 + .35*uSun.r), uLit);
    c = mix(c, uSkyHor, fog*.9);
    o = vec4(c, a*(1. - fog*.6));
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

  // a big merged mesh cut into square tiles (by where each triangle sits), each its own mesh: the scenery behind you,
  // or far down the track, then gets skipped as a block instead of the whole map being drawn every frame
  function uploadTiles(d, size = 140) {
    const P = d.p, N = d.n, C = d.c, nt = P.length / 9, key = new Int32Array(nt), cnt = new Map();
    for (let t = 0; t < nt; t++) { const i = t * 9, cx = (P[i] + P[i + 3] + P[i + 6]) / 3, cz = (P[i + 2] + P[i + 5] + P[i + 8]) / 3;
      const k = (Math.floor(cx / size) + 2048) * 4096 + Math.floor(cz / size) + 2048; key[t] = k; cnt.set(k, (cnt.get(k) || 0) + 1); }
    const tiles = new Map(); for (const [k, n] of cnt) tiles.set(k, { p: new Float32Array(n * 9), n: new Float32Array(n * 9), c: new Float32Array(n * 9), o: 0 });
    for (let t = 0; t < nt; t++) { const T = tiles.get(key[t]), i = t * 9, o = T.o;
      for (let j = 0; j < 9; j++) { T.p[o + j] = P[i + j]; T.n[o + j] = N[i + j]; T.c[o + j] = C[i + j]; } T.o += 9; }
    return [...tiles.values()].map(T => upload(T));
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
    // a bounding sphere, so whatever's off screen (or out of the shadow map) can be skipped
    const P = d.p; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const bc = P.length ? [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] : [0, 0, 0], br = P.length ? Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 : 0;
    return { vao, bufs, count: d.p.length / 3, bc, br };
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
  const prims = { box: box(), cyl: cyl(18), cone: cyl(12, 0), sphere: sphere(), wedge: wedge(), lowsphere: sphere(8, 6), blade: cyl(3, 0), stem: cyl(4), disc: cyl(6), pebble: sphere(6, 4), flame: cyl(5, 0) };   // flame: a faceted five-sided tongue of fire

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

  // quality levels, best first. The game steps down by itself when the frame rate drops (and ?lowfx starts at the bottom)
  // quality levels, best first. dpr: resolution scale; ms: anti-aliasing samples; pcf: shadow softness; post: glow/colour pass;
  // shEvery: redraw the shadows every n frames; tiny: how far (in object sizes) small things are drawn; mirror: far limit for the mirror
  const QUAL = [
    { dpr: 2, ms: 4, pcf: 2, post: true, shEvery: 1, tiny: 600, mirror: 500, puffs: 900 },
    { dpr: 1.5, ms: 2, pcf: 2, post: true, shEvery: 1, tiny: 500, mirror: 380, puffs: 700 },
    { dpr: 1.25, ms: 0, pcf: 1, post: true, shEvery: 1, tiny: 420, mirror: 300, puffs: 500 },
    { dpr: 1, ms: 0, pcf: 1, post: false, shEvery: 2, tiny: 340, mirror: 220, puffs: 350 },
    { dpr: .85, ms: 0, pcf: 0, post: false, shEvery: 2, tiny: 260, mirror: 0, puffs: 250 },
    { dpr: .7, ms: 0, pcf: 0, post: false, shEvery: 3, tiny: 200, mirror: 0, puffs: 160 }];
  // start sensibly: phones, tablets and small laptops start lower; the game then tunes itself every second
  const weak = /Android|iPhone|iPad|Mobile|CrOS/.test(navigator.userAgent) || (navigator.hardwareConcurrency || 4) <= 4;
  let Q = /lowfx/.test(location.search) ? 4 : /hq/.test(location.search) ? 0 : weak ? 3 : 1;
  const perf = { acc: 0, n: 0, slow: 0, good: 0, lastDown: -1e9, ups: 0 };
  function setQuality(q) { q = Math.max(0, Math.min(QUAL.length - 1, q)); if (q === Q) return; Q = q; P.w = 0; P.on = false; if (!QUAL[Q].post) P.on = false; console.log('quality', Q); }
  // the game reports each frame's real duration; every 2 seconds we decide whether to step down (or, carefully, back up)
  function frameTime(dt, now) {
    if (/hq/.test(location.search)) return;   // pinned to full quality (for screenshots)
    if (dt > .25) return;   // (a stall from switching tabs or loading a map isn't the game being slow)
    perf.acc += dt; perf.n++;
    if (perf.acc < 1) return;
    const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
    if (avg > 1 / 50) { perf.good = 0; if (Q < QUAL.length - 1) { setQuality(Q + (avg > 1 / 30 && Q < QUAL.length - 2 ? 2 : 1)); perf.lastDown = now; } }
    else if (avg < 1 / 58) { if (++perf.good >= 10 && Q > 0 && now - perf.lastDown > 30 && perf.ups < 3) { setQuality(Q - 1); perf.ups++; perf.good = 0; } }
    else { perf.slow = 0; perf.good = 0; }
  }
  // post-processing state: the scene goes into a multisampled (and, where supported, high-range) buffer first
  const P = { on: false, w: 0, h: 0 };
  let sprog, SU = {}, quadMesh, atlas = null;
  const sprites = [], blobs = [], puffs = [];
  // a particle: centre, size (w, h), colour, alpha, kind 0 = soft puff (sorted, alpha-blended), 1 = glow (added), rotation, seed
  function puff(x, y, z, w, h, col, a, kind = 0, rot = 0, seed = 0) { if (puffs.length < QUAL[Q].puffs) puffs.push([x, y, z, w, h, col, a, kind, rot, seed]); }
  function makeTex(w, h, fmt, type, intFmt) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, intFmt, w, h, 0, fmt, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function fbFor(tex) { const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return fb; }
  function setupPost(w, h) {
    try {
      if (P.fail || !QUAL[Q].post) { P.on = false; return false; }
      if (!P.progs) {
        P.progs = { bright: program(PVS, BRIGHT), down: program(PVS, DOWN), blur: program(PVS, BLUR), comp: program(PVS, COMP) };
        P.vao = gl.createVertexArray();
        P.float = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
      }
      for (const k of ['ms', 'res', 'f1', 'f2a', 'f2b', 'f3a', 'f3b']) if (P[k]) gl.deleteFramebuffer(P[k]);
      for (const k of ['t', 't1', 't2a', 't2b', 't3a', 't3b']) if (P[k]) gl.deleteTexture(P[k]);
      for (const k of ['rbC', 'rbD']) if (P[k]) gl.deleteRenderbuffer(P[k]);
      const IF = P.float ? gl.RGBA16F : gl.RGBA8, TY = P.float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
      const samples = Math.min(QUAL[Q].ms, gl.getParameter(gl.MAX_SAMPLES) || 0);
      P.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, P.ms);
      P.rbC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, P.rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, IF, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, P.rbC);
      P.rbD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, P.rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, P.rbD);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('ms fb');
      P.t = makeTex(w, h, gl.RGBA, TY, IF); P.res = fbFor(P.t);
      const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), w4 = Math.max(1, w >> 2), h4 = Math.max(1, h >> 2), w8 = Math.max(1, w >> 3), h8 = Math.max(1, h >> 3);
      P.t1 = makeTex(w2, h2, gl.RGBA, TY, IF); P.f1 = fbFor(P.t1);
      P.t2a = makeTex(w4, h4, gl.RGBA, TY, IF); P.f2a = fbFor(P.t2a); P.t2b = makeTex(w4, h4, gl.RGBA, TY, IF); P.f2b = fbFor(P.t2b);
      P.t3a = makeTex(w8, h8, gl.RGBA, TY, IF); P.f3a = fbFor(P.t3a); P.t3b = makeTex(w8, h8, gl.RGBA, TY, IF); P.f3b = fbFor(P.t3b);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('bloom fb');
      Object.assign(P, { w, h, w2, h2, w4, h4, w8, h8, on: true });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return true;
    } catch (e) { console.warn('post-processing off:', e.message); P.fail = true; P.on = false; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return false; }
  }
  function pass(p, fb, w, h, tex, uni) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(gl.getUniformLocation(p, 't'), 0);
    for (const k in uni) { const u = gl.getUniformLocation(p, k), v = uni[k]; if (Array.isArray(v)) gl.uniform2f(u, v[0], v[1]); else gl.uniform1f(u, v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function postProcess() {
    const { progs: R } = P;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(P.vao);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.res);
    gl.blitFramebuffer(0, 0, P.w, P.h, 0, 0, P.w, P.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    pass(R.bright, P.f1, P.w2, P.h2, P.t, { px: [1 / P.w, 1 / P.h], th: P.float ? 1.0 : .86, knee: P.float ? .7 : .3 });
    pass(R.down, P.f2a, P.w4, P.h4, P.t1, { px: [1 / P.w2, 1 / P.h2] });
    pass(R.blur, P.f2b, P.w4, P.h4, P.t2a, { px: [1 / P.w4, 0] });
    pass(R.blur, P.f2a, P.w4, P.h4, P.t2b, { px: [0, 1 / P.h4] });
    pass(R.down, P.f3a, P.w8, P.h8, P.t2a, { px: [1 / P.w4, 1 / P.h4] });
    pass(R.blur, P.f3b, P.w8, P.h8, P.t3a, { px: [1 / P.w8, 0] });
    pass(R.blur, P.f3a, P.w8, P.h8, P.t3b, { px: [0, 1 / P.h8] });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, P.w, P.h); gl.useProgram(R.comp);
    const cu = n => gl.getUniformLocation(R.comp, n);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, P.t); gl.uniform1i(cu('t'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, P.t2a); gl.uniform1i(cu('b1'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, P.t3a); gl.uniform1i(cu('b2'), 2);
    gl.uniform1f(cu('bloom'), .42); gl.uniform1f(cu('vig'), .22); gl.uniform2f(cu('res'), P.w, P.h);
    { // where the sun is on screen (if it's in front of us), for the lens flare
      const f = frame, c = f.cam, L = LIGHT, p = [c[0] + L[0] * 1000, c[1] + L[1] * 1000, c[2] + L[2] * 1000], m = f.vp;
      const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      const sx = x / w * .5 + .5, sy = y / w * .5 + .5, on = w > 0 && !f.night && sx > -.1 && sx < 1.1 && sy > -.1 && sy < 1.1 ? 1 : 0;
      gl.uniform3f(cu('sunP'), sx, sy, on); gl.uniform1f(cu('sunTh'), P.float ? 1.6 : .93);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }
  // the sprite atlas (a canvas: sponsor boards and the blob shadow)
  function setAtlas(cv) {
    if (!gl) return;
    if (!atlas) atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  // a textured quad (unit square in x/y, facing +z). uv: [u, v, w, h] in the atlas. mode 0 = lit board, 1 = soft shadow
  function sprite(m, uv, mode = 0, alpha = 1) { (mode ? blobs : sprites).push([m, uv, alpha]); }

  function init(cv) {
    canvas = cv;
    gl = cv.getContext('webgl2', { antialias: !!/lowfx/.test(location.search) });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    prog = program(VS, FS); dprog = program(DVS, DFS);
    sprog = program(SVS, SFS); pprog = program(PTV, PTF);
    ['uVP', 'uC', 'uR', 'uU', 'uSz', 'uCol', 'uKind', 'uSeed', 'uFogN', 'uFogF', 'uLit', 'uCam', 'uSun', 'uSkyHor', 'uLightS', 'uT'].forEach(n => PU[n] = gl.getUniformLocation(pprog, n));
    ['uVP', 'uM', 'uUV', 'uTex', 'uMode', 'uAlpha', 'uFogN', 'uFogF', 'uLight', 'uSun', 'uCam', 'uSkyHor'].forEach(n => SU[n] = gl.getUniformLocation(sprog, n));
    quadMesh = upload({ p: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, -.5, 0, .5, .5, 0, -.5, .5, 0], n: Array(18).fill(0).map((_, i) => i % 3 === 2 ? 1 : 0), c: Array(18).fill(1) });
    ['uVP','uM','uLVP','uColor','uLight','uCam','uSkyTop','uSkyHor','uSun','uAlpha','uEmis','uFogN','uFogF','uHazeY','uMat','uShadow','uShadowOn','uNight','uPcf','uTime','uWave','uTimeV','uMoon','uFx'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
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
    const dpr = Math.min(window.devicePixelRatio || 1, QUAL[Q].dpr);
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return canvas.clientWidth / Math.max(1, canvas.clientHeight);
  }

  let frame = null;
  // focus = point the shadow map is centred on, radius = how much ground it covers
  function begin(vp, cam, opts) { freeNow(); frame = { vp, cam, ...opts }; queue.length = 0; trans.length = 0; sprites.length = 0; blobs.length = 0; puffs.length = 0; }

  function draw(name, m, col, alpha = 1, emis = 0, mat = 0, cast = true) {
    const mesh = typeof name === 'string' ? meshes[name] : name;
    // where it is in the world, and how big: for culling
    const b = mesh.bc || [0, 0, 0], bx = b[0], by = b[1], bz = b[2];
    const cx = m[0] * bx + m[4] * by + m[8] * bz + m[12], cy = m[1] * bx + m[5] * by + m[9] * bz + m[13], cz = m[2] * bx + m[6] * by + m[10] * bz + m[14];
    const sc = Math.sqrt(Math.max(m[0] * m[0] + m[1] * m[1] + m[2] * m[2], m[4] * m[4] + m[5] * m[5] + m[6] * m[6], m[8] * m[8] + m[9] * m[9] + m[10] * m[10]));
    const item = [mesh, m, hexRGB(col), alpha, emis, mat, cast, cx, cy, cz, (mesh.br ?? 1e9) * sc];
    if (alpha < 0.999) trans.push(item); else queue.push(item);
  }

  // the six planes of a view-projection matrix, for sphere culling
  function planes(vp) {
    const r = (a, b, c, d) => { const l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, d / l]; }, m = vp;
    return [r(m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]), r(m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]),
      r(m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]), r(m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]),
      r(m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]), r(m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14])];
  }
  function visible(it, pl, cam, far, tiny) {
    const x = it[7], y = it[8], z = it[9], r = it[10];
    if (far && cam) { const dx = x - cam[0], dy = y - cam[1], dz = z - cam[2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > (far + r) * (far + r)) return false;
      if (tiny && r < 4 && d2 > r * r * tiny * tiny) return false; }   // small things far away are only a pixel or two: skip them
    for (let k = 0; k < 6; k++) { const p = pl[k]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; }
    return true;
  }
  let culled = 0;
  function end() {
    const f = frame; culled = 0;
    // shadow pass
    const L = LIGHT, R = f.radius, fc = f.focus;
    shN++;
    if (lightVP && QUAL[Q].shEvery > 1 && shN % QUAL[Q].shEvery) { /* reuse last frame's shadows */ } else {
    const eye = [fc[0] + L[0] * 300, fc[1] + L[1] * 300, fc[2] + L[2] * 300];
    lightVP = M4.mul(M4.ortho(-R, R, -R, R, 50, 700), M4.lookAt(eye, fc, [0, 1, 0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFB);
    gl.viewport(0, 0, SH, SH);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(dprog);
    gl.uniformMatrix4fv(DU.uLVP, false, lightVP);
    gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
    gl.disable(gl.CULL_FACE);
    const lp = planes(lightVP);
    const tinyS = QUAL[Q].tiny * .6;
    for (const it of queue) if (it[6] && visible(it, lp, f.cam, 1e9, tinyS)) { gl.uniformMatrix4fv(DU.uM, false, it[1]); gl.bindVertexArray(it[0].vao); gl.drawArrays(gl.TRIANGLES, 0, it[0].count); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // main pass, then any extra views (the mirror): into the off-screen buffer when post-processing is on
    if (!P.fail && QUAL[Q].post && (P.w !== canvas.width || P.h !== canvas.height || !P.on)) setupPost(canvas.width, canvas.height);
    if (!QUAL[Q].post) P.on = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.on ? P.ms : null);
    gl.useProgram(prog);
    scene(f.vp, f.cam, [0, 0, canvas.width, canvas.height], false);
    for (const v of QUAL[Q].mirror ? f.views || [] : []) {
      const r = [v.rect[0] * canvas.width, v.rect[1] * canvas.height, v.rect[2] * canvas.width, v.rect[3] * canvas.height].map(Math.round);
      scene(v.vp, v.cam, r, true, v.flip);
    }
    if (P.on) postProcess();
    gl.bindVertexArray(null);
  }
  function drawSprites(vp, cam, list, mode) {
    if (!atlas || !list.length) return;
    const f = frame;
    gl.useProgram(sprog);
    gl.uniformMatrix4fv(SU.uVP, false, vp); gl.uniform3f(SU.uCam, ...cam); gl.uniform3f(SU.uLight, ...LIGHT); gl.uniform3f(SU.uSun, ...f.sun); gl.uniform3f(SU.uSkyHor, ...f.skyHor);
    gl.uniform1f(SU.uFogN, f.fogN); gl.uniform1f(SU.uFogF, f.fogF); gl.uniform1i(SU.uMode, mode);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(SU.uTex, 1);
    gl.bindVertexArray(quadMesh.vao);
    for (const [m, uv, a] of list) { gl.uniformMatrix4fv(SU.uM, false, m); gl.uniform4f(SU.uUV, uv[0], uv[1], uv[2], uv[3]); gl.uniform1f(SU.uAlpha, a); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(prog);
  }
  let shN = 0;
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
    gl.uniform1f(U.uFogN, f.fogN); gl.uniform1f(U.uFogF, f.fogF); gl.uniform1f(U.uNight, f.night || 0); { const mo = f.moon; gl.uniform4f(U.uMoon, mo ? mo[0] : 0, mo ? mo[1] : 1, mo ? mo[2] : 0, mo ? mo[3] : 0); gl.uniform4f(U.uFx, f.fx || 0, 0, 0, 0); } gl.uniform1i(U.uPcf, QUAL[Q].pcf); gl.uniform1f(U.uTime, (performance.now() / 1000) % 3600); gl.uniform1f(U.uTimeV, (performance.now() / 1000) % 3600); gl.uniform1f(U.uWave, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(U.uShadow, 0);
    gl.uniform1i(U.uShadowOn, 1);
    // sky dome
    gl.depthMask(false); gl.disable(gl.CULL_FACE);
    rawDraw(skyMesh, M4.TRS(cam[0], cam[1], cam[2], 0, 1500, 1500, 1500), [1,1,1], 1, 0, MAT.SKY);
    gl.enable(gl.CULL_FACE); gl.depthMask(true);
    gl.disable(gl.BLEND);
    const pl = planes(vp), far = scissor ? Math.min(f.fogF * 1.05, QUAL[Q].mirror) : f.fogF * 1.05, tiny = QUAL[Q].tiny * (scissor ? .5 : 1);   // (the mirror is small: it needs far less)
    for (const it of queue) if (visible(it, pl, cam, far, tiny)) rawDraw(...it); else culled++;
    drawSprites(vp, cam, sprites, 0);
    gl.enable(gl.BLEND); gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); drawSprites(vp, cam, blobs, 1); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindVertexArray(null);
    trans.sort((a, b) => dist2(b[1], cam) - dist2(a[1], cam));
    for (const it of trans) if (visible(it, pl, cam, far, tiny)) rawDraw(...it);
    if (!scissor) drawPuffs(vp, cam);
    gl.depthMask(true);
    if (flip) gl.frontFace(gl.CCW);
    if (scissor) gl.disable(gl.SCISSOR_TEST);
  }
  function drawPuffs(vp, cam) {
    if (!puffs.length) return;
    const f = frame, look = f.look || [cam[0], cam[1], cam[2] + 1];
    let fx = look[0] - cam[0], fy = look[1] - cam[1], fz = look[2] - cam[2]; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let rx = fz, rz = -fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;            // right = forward x up
    const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;                                // up = right x forward
    // which way the sun is, on screen: puffs are lit on that side
    const L = LIGHT, ls = [L[0] * rx + L[2] * rz, L[0] * ux + L[1] * uy + L[2] * uz]; const ll = Math.hypot(ls[0], ls[1]) || 1;
    gl.useProgram(pprog);
    gl.uniformMatrix4fv(PU.uVP, false, vp); gl.uniform3f(PU.uCam, ...cam); gl.uniform3f(PU.uSun, ...f.sun); gl.uniform3f(PU.uSkyHor, ...f.skyHor);
    gl.uniform3f(PU.uLightS, ls[0] / ll, ls[1] / ll, 0); gl.uniform1f(PU.uFogN, f.fogN); gl.uniform1f(PU.uFogF, f.fogF);
    gl.uniform3f(PU.uR, rx, 0, rz); gl.uniform3f(PU.uU, ux, uy, uz); gl.uniform1f(PU.uT, (performance.now() / 1000) % 1000);
    gl.bindVertexArray(quadMesh.vao); gl.disable(gl.CULL_FACE);
    const soft = puffs.filter(p => !p[7]).sort((a, b) => ((b[0] - cam[0]) ** 2 + (b[1] - cam[1]) ** 2 + (b[2] - cam[2]) ** 2) - ((a[0] - cam[0]) ** 2 + (a[1] - cam[1]) ** 2 + (a[2] - cam[2]) ** 2));
    const one = p => { const c = typeof p[5] === 'string' ? hexRGB(p[5]) : p[5];
      gl.uniform3f(PU.uC, p[0], p[1], p[2]); gl.uniform3f(PU.uSz, p[3], p[4], p[8]); gl.uniform4f(PU.uCol, c[0], c[1], c[2], p[6]); gl.uniform1i(PU.uKind, p[7]); gl.uniform1f(PU.uSeed, p[9]); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    gl.uniform1f(PU.uLit, 1); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const p of soft) one(p);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   // glows add (alpha 0); flames add and dim the background a little
    for (const p of puffs) if (p[7]) one(p);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE); gl.useProgram(prog);
  }
  function dist2(m, c) { const x = m[12] - c[0], y = m[13] - c[1], z = m[14] - c[2]; return x*x + y*y + z*z; }
  function rawDraw(mesh, m, col, alpha, emis, mat) {
    gl.uniformMatrix4fv(U.uM, false, m);
    gl.uniform3f(U.uColor, col[0], col[1], col[2]);
    gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uEmis, emis); gl.uniform1i(U.uMat, mat); gl.uniform1f(U.uWave, mat === 7 ? 1 : 0);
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

  // give a mesh's buffers back to the graphics card (an old map's scenery, when a new map loads)
  const toFree = [];
  function free(m) { if (m && m.vao) toFree.push(m); }   // (done after the next frame, in case it's still queued to draw)
  function freeNow() { for (const m of toFree.splice(0)) { if (!m.vao) continue; gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); m.vao = null; m.count = 0; } }
  return { init, resize, begin, draw, end, upload, uploadTiles, free, addPrim, loft, prims, MAT, LIGHT, sprite, puff, setAtlas, frameTime, setQuality, get quality() { return Q; }, get culled() { return culled; }, get post() { return P.on; }, get canvas() { return canvas; } };
})();
