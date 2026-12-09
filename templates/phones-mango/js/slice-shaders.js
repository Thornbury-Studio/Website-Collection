/* MANGO — shader sources for the slice hero. Plain strings, no build step.
   The mango and the phone are signed distance fields; js/slice.js mirrors the same numbers
   on the CPU for picking, so every constant is injected from one table (MANGO_CONST). */
(function () {
  'use strict';

  var U = 0.0085; // world units per millimetre (the mango is about 235 mm tall)
  var K = {
    U: U, MAXC: 12, MAXP: 4,
    MR: [0.585, 1.0, 0.47], TAPER: 0.14, BEND: 0.20,
    BEAK: [0.235, -0.9, 0.0], BEAK_R: 0.125,
    DIMPLE: [0.076, 1.065, 0.0], DIMPLE_R: 0.1,
    STEM: [0.076, 0.965, 0.0],
    PH: [35.8 * U, 76 * U, 2.7 * U], PR: 12 * U,
    CAMX: -16.3 * U, CAMY: 56.5 * U,   // lens centre 19.5 mm in from the button edge and from the top
    RING_R: 10.5 * U, RING_H: 1.5 * U,
    MARKX: 21.8 * U, MARKY: -60 * U, MARKW: 8 * U
  };
  function f(x) { var s = String(+x.toFixed(6)); return s.indexOf('.') < 0 ? s + '.0' : s; }
  function v3(a) { return 'vec3(' + f(a[0]) + ',' + f(a[1]) + ',' + f(a[2]) + ')'; }

  var HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';

  var DEFS =
    '#define MAXC ' + K.MAXC + '\n#define MAXP ' + K.MAXP + '\n' +
    'const float UU=' + f(U) + ';\n' +
    'const vec3 MR=' + v3(K.MR) + ';\nconst float TAPER=' + f(K.TAPER) + ';\nconst float BEND=' + f(K.BEND) + ';\n' +
    'const vec3 BEAK=' + v3(K.BEAK) + ';\nconst float BEAK_R=' + f(K.BEAK_R) + ';\n' +
    'const vec3 DIMPLE=' + v3(K.DIMPLE) + ';\nconst float DIMPLE_R=' + f(K.DIMPLE_R) + ';\n' +
    'const vec3 STEM=' + v3(K.STEM) + ';\n' +
    'const vec3 PH=' + v3(K.PH) + ';\nconst float PR=' + f(K.PR) + ';\n' +
    'const float CAMX=' + f(K.CAMX) + ';\nconst float CAMY=' + f(K.CAMY) + ';\nconst float RING_R=' + f(K.RING_R) + ';\nconst float RING_H=' + f(K.RING_H) + ';\n' +
    'const float MARKX=' + f(K.MARKX) + ';\nconst float MARKY=' + f(K.MARKY) + ';\nconst float MARKW=' + f(K.MARKW) + ';\n';

  var QUAD_VS = HEAD +
    'out vec2 vUv;\nvoid main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }\n';

  /* ------------------------------------------------------------------ scene */
  var SCENE_FS = HEAD + DEFS + [
    'in vec2 vUv; out vec4 fragColor;',
    'uniform vec2 uRes; uniform float uTime;',
    'uniform vec3 uCamPos; uniform vec2 uView; uniform vec2 uShift;',
    'uniform vec4 uPlane[MAXC]; uniform int uNCut;',
    'uniform mat3 uBodyR; uniform vec3 uBodyP; uniform float uBodyRad;',
    'uniform float uErode; uniform float uFlesh;',
    'uniform int uNPiece; uniform mat3 uPcR[MAXP]; uniform vec3 uPcP[MAXP]; uniform int uPcCut[MAXP];',
    'uniform vec4 uPcB[MAXP]; uniform float uPcFade[MAXP];',
    'uniform sampler2D uMark; uniform sampler2D uScreen; uniform float uScreenOn; uniform float uHalo;',
    'uniform vec3 uBg0; uniform vec3 uBg1; uniform float uShadow; uniform float uExposure; uniform vec4 uSh; uniform vec4 uCt; uniform float uContact;',

    'vec3 S(float r,float g,float b){ return pow(vec3(r,g,b),vec3(2.2)); }',
    'float sat(float x){ return clamp(x,0.0,1.0); }',
    'float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }',
    'float smax(float a,float b,float k){ return -smin(-a,-b,k); }',

    /* precision-safe hashes and value noise (PATTERNS.md) */
    'float h31(vec3 p){ p=fract(p*0.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }',
    'vec3 h33(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }',
    'float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),',
    '             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }',
    'float fbm(vec3 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }',
    'float worley(vec3 p){ vec3 i=floor(p),f=fract(p); float d=1.0;',
    '  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)); vec3 r=g+h33(i+g)-f; d=min(d,dot(r,r)); }',
    '  return sqrt(d); }',

    /* ---- the mango: an ellipsoid, tapered, bent into a kidney, with a beak and a stem scar */
    'float sdMango(vec3 p){',
    '  vec3 q=p; float v=clamp(q.y,-1.25,1.25);',
    '  q.x-=BEND*MR.x*(v*v-0.35);',
    '  float tw=1.0+TAPER*v; q.xz/=tw;',
    '  float k0=length(q/MR), k1=max(length(q/(MR*MR)),1e-4);',
    '  float d=k0*(k0-1.0)/k1;',
    '  d=smin(d,length(p-BEAK)-BEAK_R,0.2);',
    '  d=smax(d,-(length(p-DIMPLE)-DIMPLE_R),0.06);',
    '  vec3 s=p-STEM; vec2 w=vec2(length(s.xz)-0.022,abs(s.y)-0.034);',
    '  float st=min(max(w.x,w.y),0.0)+length(max(w,0.0))-0.006;',
    '  return min(d,st);',
    '}',

    /* ---- the phone, straight from the bible: 152 x 71.6 x 5.4, 12 mm corners, a full stone edge */
    'float sdRR(vec2 p,vec2 b,float r){ vec2 q=abs(p)-(b-vec2(r)); return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }',
    'float sdPhone(vec3 p){',
    '  float d2=sdRR(p.xy,PH.xy,PR);',
    '  float d=length(vec2(max(d2+PH.z,0.0),p.z))-PH.z;',
    '  float rr=length(p.xy-vec2(CAMX,CAMY));',
    '  vec2 w=vec2(rr-(RING_R-0.003),abs(p.z-(PH.z+RING_H*0.5-0.003))-(RING_H*0.5+0.003-0.003));',
    '  d=min(d,min(max(w.x,w.y),0.0)+length(max(w,0.0))-0.003);',
    '  vec3 b1=abs(p-vec3(-PH.x+0.0062,30.0*UU,0.0))-vec3(0.0022,12.0*UU-0.007,0.0002);',
    '  vec3 b2=abs(p-vec3(-PH.x+0.0062,6.0*UU,0.0))-vec3(0.0022,5.5*UU-0.007,0.0002);',
    '  d=min(d,length(max(b1,0.0))+min(max(b1.x,max(b1.y,b1.z)),0.0)-0.007);',
    '  d=min(d,length(max(b2,0.0))+min(max(b2.x,max(b2.y,b2.z)),0.0)-0.007);',
    '  return d;',
    '}',

    'float sdFlesh(vec3 p,out float pm,out vec3 pn){',
    '  pm=-1e9; pn=vec3(0.0,1.0,0.0);',
    '  for(int i=0;i<MAXC;i++){ if(i>=uNCut) break; float v=dot(uPlane[i].xyz,p)+uPlane[i].w; if(v>pm){ pm=v; pn=uPlane[i].xyz; } }',
    '  return max(sdMango(p),pm)+uErode;',
    '}',
    'float fl(vec3 p){ float pm; vec3 pn; return sdFlesh(p,pm,pn); }',
    'float mapPiece(vec3 p,int ci,out float pm,out vec3 pn){',
    '  pm=-(dot(uPlane[ci].xyz,p)+uPlane[ci].w); pn=-uPlane[ci].xyz;',
    '  for(int i=0;i<MAXC;i++){ if(i>=ci) break; float v=dot(uPlane[i].xyz,p)+uPlane[i].w; if(v>pm){ pm=v; pn=uPlane[i].xyz; } }',
    '  return max(sdMango(p),pm);',
    '}',
    'vec3 nMango(vec3 p){ const vec2 e=vec2(0.0012,-0.0012);',
    '  return normalize(e.xyy*sdMango(p+e.xyy)+e.yyx*sdMango(p+e.yyx)+e.yxy*sdMango(p+e.yxy)+e.xxx*sdMango(p+e.xxx)); }',
    'vec3 nPhone(vec3 p){ const vec2 e=vec2(0.0005,-0.0005);',
    '  return normalize(e.xyy*sdPhone(p+e.xyy)+e.yyx*sdPhone(p+e.yyx)+e.yxy*sdPhone(p+e.yxy)+e.xxx*sdPhone(p+e.xxx)); }',

    /* ---- a small studio: one big top softbox, two strips, a dark flag. No blue anywhere. */
    'float sbox(vec3 d,vec3 ax,vec2 sz,float soft){ float t=dot(d,ax); if(t<=0.0) return 0.0;',
    '  vec3 u=normalize(cross(ax,vec3(0.0,1.0,0.013))); vec3 v=cross(u,ax);',
    '  vec2 q=abs(vec2(dot(d,u),dot(d,v))/t); vec2 m=smoothstep(sz+soft,sz-soft,q); return m.x*m.y; }',
    'vec3 env(vec3 d,float r){',
    '  float soft=0.04+r*0.6;',
    '  vec3 c=mix(vec3(0.36,0.32,0.27),vec3(0.86,0.84,0.80),smoothstep(-0.7,0.9,d.y));',
    '  c+=vec3(1.0,0.985,0.95)*2.6*sbox(d,normalize(vec3(-0.22,0.86,0.42)),vec2(0.85,0.55),soft);',
    '  c+=vec3(1.0,0.97,0.93)*1.9*sbox(d,normalize(vec3(-0.92,0.12,0.36)),vec2(0.16,0.95),soft);',
    '  c+=vec3(1.0,0.96,0.90)*1.7*sbox(d,normalize(vec3(0.82,0.22,-0.52)),vec2(0.2,0.9),soft);',
    '  c*=1.0-0.55*sbox(d,normalize(vec3(0.55,-0.25,0.8)),vec2(0.55,0.45),soft+0.12);',
    '  return c;',
    '}',
    'vec3 gP=vec3(0.0);',
    'const vec3 L1=vec3(-0.4288,0.6432,0.6345); const vec3 C1=vec3(1.0,0.97,0.92)*2.1;',
    'const vec3 KEY=vec3(-1.9,2.7,2.9);',
    'const vec3 STRIP=vec3(0.394,0.055,0.383);',
    'const vec3 L2=vec3(0.7643,0.2548,-0.5923); const vec3 C2=vec3(1.0,0.95,0.88)*1.5;',
    'const vec3 L3=vec3(0.5970,-0.0995,0.7960); const vec3 C3=vec3(1.0,0.96,0.92)*0.35;',
    'float ggx(float nh,float a){ float a2=a*a; float d=nh*nh*(a2-1.0)+1.0; return min(a2/(3.14159*d*d),24.0); }',
    'vec3 lit(vec3 alb,vec3 N,vec3 V,float rough,vec3 f0,float wrap,float ao,vec3 scat,float envK){',
    '  vec3 c=alb*mix(vec3(0.20,0.17,0.14),vec3(0.52,0.50,0.47),N.y*0.5+0.5)*mix(scat,vec3(1.0),0.55)*ao;',
    '  float a=max(rough*rough,0.003); float nv=max(dot(N,V),0.0);',
    '  vec3 kd=KEY-gP; float kl=length(kd); vec3 Lk=kd/kl; float kf=18.2/(kl*kl);',
    '  vec3 Ls[3]=vec3[3](Lk,L2,L3); vec3 Cs[3]=vec3[3](C1*kf,C2,C3);',
    '  for(int i=0;i<3;i++){ float nl=dot(N,Ls[i]); float dif=sat((nl+wrap)/(1.0+wrap));',
    '    c+=alb*Cs[i]*dif*mix(scat,vec3(1.0),smoothstep(0.0,0.62,dif))*ao;',
    '    vec3 H=normalize(Ls[i]+V); vec3 F=f0+(1.0-f0)*pow(1.0-max(dot(H,V),0.0),5.0);',
    '    c+=Cs[i]*F*ggx(max(dot(N,H),0.0),a)*0.25*max(nl,0.0)*envK; }',
    '  vec3 F=f0+(max(vec3(1.0-rough),f0)-f0)*pow(1.0-nv,5.0);',
    '  c+=env(reflect(-V,N),rough)*F*mix(1.0,0.5,rough)*ao*envK;',
    '  return c;',
    '}',

    /* ---- mango skin: gold body, a blush cheek, green by the beak, lenticels, wax */
    'vec3 skinAlbedo(vec3 p){',
    '  vec3 pn=normalize(p/MR);',
    '  float a=fbm(p*2.1+3.0), b=fbm(p*5.3+11.0), c=fbm(p*14.0);',
    '  float sun=dot(pn,normalize(vec3(0.35,0.5,0.8)))+(a-0.5)*1.0+(b-0.5)*0.35;',
    '  float shade=dot(pn,normalize(vec3(-0.25,-0.75,-0.6)))+(b-0.5)*0.9;',
    '  vec3 col=mix(S(1.0,0.72,0.09),S(0.99,0.55,0.05),smoothstep(0.3,0.75,b));',
    '  col=mix(col,S(0.56,0.63,0.13),smoothstep(0.15,0.85,shade)*0.85);',
    '  col=mix(col,S(0.93,0.33,0.08),smoothstep(-0.25,0.35,sun));',
    '  col=mix(col,S(0.80,0.11,0.07),smoothstep(0.2,0.8,sun)*(0.55+0.45*c));',
    '  col=mix(col,S(0.52,0.05,0.07),smoothstep(0.65,1.15,sun)*0.55);',
    '  col*=0.84+0.30*c;',
    '  vec3 cell=floor(p*30.0); float w=worley(p*30.0);',
    '  float dotm=smoothstep(0.17,0.06,w);',
    '  col=mix(col,mix(S(1.0,0.88,0.52),S(0.42,0.22,0.08),step(0.7,h31(cell))),dotm*0.55);',
    '  return col;',
    '}',
    'vec3 fleshAlbedo(vec3 p){',
    '  float rr=length(vec2(p.x,p.z*1.7));',
    '  vec3 col=mix(S(0.98,0.63,0.08),S(0.95,0.45,0.02),smoothstep(0.02,0.5,rr));',
    '  float ang=atan(p.z*1.7,p.x);',
    '  float fib=fbm(vec3(ang*7.0,p.y*2.2,rr*2.5)); float fine=n3(vec3(ang*40.0,p.y*10.0,rr*11.0));',
    /* fibres run out from the stone: long along the fruit, fine across it, so a cut face reads as flesh and not as a slab */
    '  float hair=n3(vec3(ang*96.0,p.y*3.0,rr*5.0)); float hair2=n3(vec3(ang*31.0,p.y*1.6,rr*26.0));',
    '  col*=0.74+0.30*fib+0.12*fine+0.16*hair+0.08*hair2;',
    '  float streak=smoothstep(0.58,0.92,n3(vec3(ang*24.0,p.y*1.3,rr*1.2)));',
    '  col=mix(col,col*vec3(1.08,1.06,0.80)+vec3(0.06,0.05,0.0),streak*0.75*smoothstep(0.03,0.2,rr));',
    '  return col;',
    '}',
    'vec3 shadeFruit(vec3 p,vec3 Nl,mat3 R,vec3 V,float cutF,float thin,float ao){',
    '  float dm=sdMango(p); vec3 N=R*Nl; vec3 col;',
    '  vec3 s=p-STEM;',
    '  if(length(s.xz)<0.034 && p.y>0.925 && cutF<0.5){',
    '    vec3 alb=S(0.30,0.20,0.11)*(0.7+0.5*n3(p*60.0));',
    '    return lit(alb,N,V,0.8,vec3(0.03),0.0,ao,vec3(1.0),1.0);',
    '  }',
    '  if(cutF>0.5){',
    '    float peel=smoothstep(-0.021,-0.013,dm);',
    '    float pith=smoothstep(-0.052,-0.023,dm)*(1.0-peel);',
    '    vec3 alb=fleshAlbedo(p);',
    '    alb=mix(alb,alb*vec3(1.05,1.04,0.70)+0.03,pith*0.6);',
    '    alb=mix(alb,skinAlbedo(p)*0.55,peel);',
    '    float near=smoothstep(0.045,0.004,sdPhone(p));',
    '    alb=mix(alb,alb*vec3(0.62,0.44,0.26),near*0.75);',
    '    float g=n3(p*46.0)-0.5; float g2=n3(p*120.0)-0.5;',
    '    vec3 Nb=normalize(N+R*(vec3(g,g2,g-g2)*0.11*(1.0-peel)));',
    '    float rough=mix(0.15,0.45,peel);',
    '    col=lit(alb,Nb,V,rough,vec3(0.04),0.6,ao,vec3(1.0,0.55,0.12),1.0);',
    '    vec3 back=C1*max(dot(-N,L1),0.0)+C2*max(dot(-N,L2),0.0);',
    '    col+=alb*vec3(1.0,0.60,0.14)*(back*0.85+0.20)*thin*(1.0-peel*0.7);',
    '    col+=alb*vec3(1.0,0.82,0.5)*0.05;',
    /* wet: a thin film of juice over the fibres, sharp where it pools */
    '    float wet=(0.35+0.65*smoothstep(0.30,0.72,n3(p*8.0+4.0)))*(1.0-peel);',
    '    vec3 Nw=normalize(N+R*(vec3(g2,g,g2-g)*0.035));',
    '    float nvw=max(dot(Nw,V),0.0); float fw=0.04+0.96*pow(1.0-nvw,5.0);',
    '    col+=env(reflect(-V,Nw),0.05)*min(fw,0.38)*wet*0.8;',
    '    vec3 Lw=normalize(KEY-gP);',
    '    col+=C1*ggx(max(dot(Nw,normalize(Lw+V)),0.0),0.02)*0.035*max(dot(Nw,Lw),0.0)*wet;',
    '  } else {',
    '    vec3 alb=skinAlbedo(p);',
    '    float g=n3(p*70.0)-0.5; float g2=n3(p*70.0+19.0)-0.5;',
    '    vec3 lump=vec3(n3(p*3.1+2.0),n3(p*3.1+8.0),n3(p*3.1+15.0))-0.5;',
    '    vec3 Nb=normalize(N+R*(vec3(g,g2,g+g2)*0.03+lump*0.13));',
    '    col=lit(alb,Nb,V,0.44,vec3(0.035),0.42,ao,vec3(1.0,0.36,0.10),0.62);',
    '    float rim=pow(1.0-max(dot(N,V),0.0),3.0);',
    '    col+=alb*vec3(1.0,0.62,0.30)*rim*0.42;',
    '  }',
    '  return col;',
    '}',

    /* ---- phone materials, read off the bible */
    'vec3 shadePhone(vec3 p,vec3 Nl,mat3 R,vec3 V){',
    '  vec3 N=R*Nl; float nv=max(dot(N,V),0.0);',
    '  vec3 gold=S(0.804,0.725,0.541);',
    '  float d2=sdRR(p.xy,PH.xy,PR);',
    '  vec2 rc=p.xy-vec2(CAMX,CAMY); float rr=length(rc)/UU;',
    '  float zb=p.z-PH.z;',
    '  if(zb>0.0008 && rr<10.9){',
    /* the lens ring: polished champagne, brighter than the bead-blasted frame, as in the photographs */
    '    if(rr>8.9 || Nl.z<0.6) return lit(gold*0.44,N,V,0.27,gold*1.12,0.0,1.0,vec3(1.0),1.0)+gold*0.17;',
    '    float fg=0.045+0.955*pow(1.0-nv,5.0);',
    '    vec3 glass=vec3(0.006)+env(reflect(-V,N),0.02)*fg;',
    '    if(rr>7.6 && rr<8.3){',
    '      vec3 milk=S(0.80,0.78,0.72)*(0.22+0.5*max(dot(N,L1),0.0));',
    '      return milk*0.55+vec3(1.0,0.82,0.52)*uHalo*2.4+glass;',
    '    }',
    '    if(rr<5.25){',
    '      vec3 Nd=normalize(N+R*vec3(rc/UU/5.25*0.55,0.0));',
    '      vec3 rf=env(reflect(-V,Nd),0.03);',
    '      float ringMask=smoothstep(2.1,2.4,rr)*smoothstep(5.25,4.9,rr);',
    '      vec3 coat=mix(vec3(1.0,0.62,0.22),vec3(0.55,0.85,0.32),0.5+0.5*sin(rr*2.4+nv*4.0));',
    '      vec3 c=vec3(0.004)+rf*coat*0.16*ringMask+rf*0.05;',
    '      c+=vec3(0.02,0.012,0.006)*smoothstep(4.2,3.4,rr)*smoothstep(1.9,2.3,rr);',
    '      return c+glass*0.18;',
    '    }',
    '    return glass*0.55;',
    '  }',
    '  if(abs(p.z)<1.3*UU && d2>-PH.z*1.15){',
    '    float ant=smoothstep(0.55,0.35,abs(abs(p.y)-62.0*UU)/UU);',
    '    vec3 f0=mix(gold,gold*1.25+0.05,ant*step(-0.004,d2));',
    '    return lit(f0*0.26,N,V,0.36,f0,0.0,1.0,vec3(1.0),1.0)+f0*0.06;',
    '  }',
    '  if(p.x<-PH.x-0.0004) return lit(gold*0.26,N,V,0.38,gold,0.0,1.0,vec3(1.0),1.0)+gold*0.06;',
    '  if(p.z>0.0){',
    /* the colours and their run are read off the photographs the reveal settles into (img/sway): deep gold,
       leaf green in the bottom corner below the lens, a blush in the top corner above the mark */
    '    float t=sat(0.5+0.5*(0.75*p.x/PH.x+0.80*p.y/PH.y)/1.55);',
    '    vec3 alb=mix(S(0.47,0.64,0.09),S(0.975,0.545,0.02),smoothstep(0.03,0.27,t));',
    '    alb=mix(alb,S(0.86,0.15,0.05),smoothstep(0.55,0.96,t));',
    '    vec2 muv=vec2((p.x-MARKX)/MARKW+0.5,0.5-(p.y-MARKY)/MARKW);',
    '    float mk=0.0; if(muv.x>0.0&&muv.x<1.0&&muv.y>0.0&&muv.y<1.0) mk=texture(uMark,muv).r;',
    '    float rough=mix(0.40,0.05,mk);',
    '    vec3 c=lit(alb*mix(1.0,0.78,mk),N,V,rough,vec3(0.03),0.0,1.0,vec3(1.0),mix(0.9,1.0,mk));',
    '    c+=alb*pow(1.0-nv,2.5)*0.35;',
    /* the clear coat over the satin glass: it carries the studio's strips as one moving band */
    '    float fc=0.05+0.95*pow(1.0-nv,5.0);',
    '    vec3 Rr=reflect(-V,N);',
    '    c+=max(env(Rr,0.03)-vec3(0.9),0.0)*fc*2.0;',
    /* one tall strip held close to the phone, the way a product is lit: being near, its mirror image is a soft band
       that slides a little way across the flat glass as the phone sways, which is what makes a flat back read as glass */
    '    vec3 sn=normalize(STRIP); float dn=dot(Rr,sn);',
    '    if(dn>0.05){',
    '      vec3 q=gP+Rr*(dot(STRIP-gP,sn)/dn)-STRIP;',
    '      vec3 ta=normalize(vec3(0.22,1.0,0.0)-sn*dot(vec3(0.22,1.0,0.0),sn)); vec3 tb=cross(sn,ta);',
    '      float su=dot(q,tb);',
    '      float band=0.90*smoothstep(0.118,0.100,abs(su))+0.10*exp(-su*su/0.16);',
    '      c+=vec3(1.0,0.975,0.93)*band*(0.11+0.89*pow(1.0-nv,5.0))*5.5*mix(1.0,1.25,mk);',
    '    }',
    '    return c;',
    '  }',
    '  vec2 sb=PH.xy-vec2(1.5*UU);',
    '  float ds=sdRR(p.xy,sb,10.5*UU);',
    '  float fg=0.045+0.955*pow(1.0-nv,5.0);',
    '  vec3 c=vec3(0.004)+env(reflect(-V,N),0.02)*fg;',
    '  if(ds<0.0){',
    '    vec2 suv=vec2(0.5-p.x/(2.0*sb.x),0.5-p.y/(2.0*sb.y));',
    '    vec3 scr=pow(texture(uScreen,suv).rgb,vec3(2.2));',
    '    float pin=smoothstep(1.5*UU,1.7*UU,length(p.xy-vec2(0.0,sb.y-5.6*UU)));',
    '    c+=scr*1.15*uScreenOn*pin*smoothstep(0.0,-0.0015,ds);',
    '  }',
    '  return c;',
    '}',

    'bool sph(vec3 ro,vec3 rd,vec3 c,float r,out float t0,out float t1){',
    '  vec3 oc=ro-c; float b=dot(oc,rd); float h=b*b-(dot(oc,oc)-r*r); if(h<0.0) return false;',
    '  h=sqrt(h); t0=max(-b-h,0.0); t1=-b+h; return t1>0.0; }',
    'bool ell(vec3 ro,vec3 rd,vec3 rad,out float t0,out float t1){',
    '  vec3 o=ro/rad, d=rd/rad; float a=dot(d,d), b=dot(o,d), h=b*b-a*(dot(o,o)-1.0); if(h<0.0) return false;',
    '  h=sqrt(h); t0=max((-b-h)/a,0.0); t1=(-b+h)/a; return t1>0.0; }',
    'bool box(vec3 ro,vec3 rd,vec3 lo,vec3 hi,out float t0,out float t1){',
    '  vec3 inv=1.0/(rd+vec3(1e-6)); vec3 a=(lo-ro)*inv, b=(hi-ro)*inv; vec3 mn=min(a,b), mx=max(a,b);',
    '  t0=max(max(max(mn.x,mn.y),mn.z),0.0); t1=min(min(mx.x,mx.y),mx.z); return t1>t0; }',
    'const vec3 BOUND=vec3(0.72,1.10,0.56);',

    'vec3 tone(vec3 c){ c*=uExposure; c=1.0-exp(-c*1.12); float l=dot(c,vec3(0.2126,0.7152,0.0722)); c=max(mix(vec3(l),c,1.16),0.0); return pow(c,vec3(1.0/2.2)); }',

    'void main(){',
    '  vec2 ndc=vUv*2.0-1.0;',
    '  vec3 rd=normalize(vec3((ndc-uShift)*uView,-1.0)); vec3 ro=uCamPos; vec3 V=-rd;',
    /* backdrop: warm white, lighter behind the subject, and the fruit's own colour in its shadow */
    '  vec2 bc=uShift+uBodyP.xy/((uCamPos.z-uBodyP.z)*uView);',
    '  float halo=smoothstep(1.35,0.0,length((ndc-bc)*vec2(uView.x/uView.y,1.0)*0.9));',
    '  vec3 col=mix(uBg1,uBg0,halo);',
    /* the ground shadow: uSh = offset from the subject, height of the ground, radii. Once the phone has
       landed there is a second, tight one where its foot meets the ground (uCt, tilted like the foot). */
    '  vec2 wp=(ndc-uShift)*uView*uCamPos.z;',
    '  vec2 sq=(wp-vec2(uBodyP.x+uSh.x,uSh.y))/uSh.zw;',
    '  col*=1.0-uShadow*vec3(0.20,0.25,0.36)*exp(-dot(sq,sq)*0.9);',
    '  vec2 cd=wp-vec2(uBodyP.x+uCt.x,uCt.y); cd=vec2(cd.x*0.994+cd.y*0.105,cd.y*0.994-cd.x*0.105);',
    '  vec2 cq=cd/uCt.zw; col*=1.0-uContact*vec3(0.42,0.46,0.54)*exp(-pow(dot(cq,cq),0.8)*1.5);',
    '  col=mix(col,uBg1,smoothstep(-0.62,-1.0,ndc.y));',
    '  float tHit=1e9; float t0,t1,e0,e1;',
    '  if(sph(ro,rd,uBodyP,uBodyRad,t0,t1)){',
    '    vec3 lo=(ro-uBodyP)*uBodyR, ld=rd*uBodyR; float tF=1e9, tP=1e9; float pm; vec3 pn;',
    '    if(uFlesh>0.5 && ell(lo,ld,BOUND,e0,e1)){',
    '      float t=max(t0,e0), te=min(t1,e1);',
    '      for(int i=0;i<80;i++){ if(t>te) break; float d=sdFlesh(lo+ld*t,pm,pn); if(d<0.0006+t*0.00015){ tF=t; break; } t+=d*0.92; }',
    '    }',
    '    if(box(lo,ld,vec3(-PH.x-0.012,-PH.y-0.004,-PH.z-0.002),vec3(PH.x+0.004,PH.y+0.004,PH.z+RING_H+0.002),e0,e1) && e0<tF){',
    '      float t=e0, te=min(e1,tF);',
    '      for(int i=0;i<72;i++){ if(t>te) break; float d=sdPhone(lo+ld*t); if(d<0.00028){ tP=t; break; } t+=d; }',
    '    }',
    '    if(tP<tF){ vec3 p=lo+ld*tP; gP=uBodyP+uBodyR*p; col=tone(shadePhone(p,nPhone(p),uBodyR,V)); tHit=tP; }',
    '    else if(tF<1e8){',
    '      vec3 p=lo+ld*tF; gP=uBodyP+uBodyR*p; sdFlesh(p,pm,pn); float dm=sdMango(p);',
    '      float cutF=step(dm-0.0012,pm); vec3 Nl;',
    '      if(uErode>0.001){ cutF=1.0; const vec2 e=vec2(0.002,-0.002); Nl=normalize(e.xyy*fl(p+e.xyy)+e.yyx*fl(p+e.yyx)+e.yxy*fl(p+e.yxy)+e.xxx*fl(p+e.xxx)); }',
    '      else Nl=cutF>0.5 ? pn : nMango(p);',
    '      float thin=sat(1.0+fl(p-Nl*0.16)/0.16);',
    '      float ao=0.6+0.4*sat(min(fl(p+Nl*0.09),sdPhone(p+Nl*0.09)+0.03)/0.09);',
    '      col=tone(shadeFruit(p,Nl,uBodyR,V,cutF,thin,ao)); tHit=tF;',
    '    }',
    '  }',
    '  for(int k=0;k<MAXP;k++){ if(k>=uNPiece) break;',
    '    vec3 bcn=uPcP[k]+uPcR[k]*uPcB[k].xyz;',
    '    if(sph(ro,rd,bcn,uPcB[k].w,t0,t1) && t0<tHit){',
    '      vec3 lo=(ro-uPcP[k])*uPcR[k], ld=rd*uPcR[k]; int ci=uPcCut[k]; float pm; vec3 pn; bool hit=false; float t=t0, te=t1;',
    '      if(ell(lo,ld,BOUND,e0,e1)){ t=max(t0,e0); te=min(t1,e1);',
    '        for(int i=0;i<72;i++){ if(t>te) break; float d=mapPiece(lo+ld*t,ci,pm,pn); if(d<0.0006+t*0.00015){ hit=true; break; } t+=d*0.92; } }',
    '      if(hit && t<tHit){',
    '        vec3 p=lo+ld*t; gP=uPcP[k]+uPcR[k]*p; float dm=sdMango(p); float cutF=step(dm-0.0012,pm);',
    '        vec3 Nl=cutF>0.5 ? pn : nMango(p);',
    '        float pm2; vec3 pn2; float thin=sat(1.0+mapPiece(p-Nl*0.16,ci,pm2,pn2)/0.16);',
    '        vec3 c=tone(shadeFruit(p,Nl,uPcR[k],V,cutF,thin,1.0));',
    '        col=mix(col,c,uPcFade[k]); if(uPcFade[k]>0.6) tHit=t;',
    '      }',
    '    }',
    '  }',
    /* this target is 8-bit, so the slow backdrop gradient is dithered here, before it is quantised */
    '  vec2 dq=gl_FragCoord.xy+fract(uTime)*37.0;',
    '  float dn=fract(sin(dot(dq,vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(dq,vec2(39.346,11.135)))*24634.6345)-1.0;',
    '  fragColor=vec4(col+dn/255.0,1.0);',
    '}'
  ].join('\n');

  /* ------------------------------------------------------- juice on the glass */
  var DECAY_FS = HEAD +
    'in vec2 vUv; out vec4 o; uniform sampler2D uPrev; uniform float uDecay; uniform vec2 uPx;\n' +
    'void main(){ float a=texture(uPrev,vUv).r; float b=texture(uPrev,vUv+vec2(0.0,uPx.y)).r; o=vec4(max(a,b*0.6)*uDecay,0.0,0.0,1.0); }\n';

  var STAMP_VS = HEAD +
    'layout(location=0) in vec2 aQ; layout(location=1) in vec4 aI; uniform vec2 uInv; uniform float uScale; out vec2 vQ; out float vA;\n' +
    'void main(){ vQ=aQ; vA=aI.w; vec2 p=(aI.xy+aQ*aI.z*uScale)*uInv*2.0-1.0; gl_Position=vec4(p.x,-p.y,0.0,1.0); }\n';
  var STAMP_FS = HEAD +
    'in vec2 vQ; in float vA; out vec4 o;\n' +
    'void main(){ float d=length(vQ); float h=sqrt(max(1.0-d*d,0.0)); h*=smoothstep(1.0,0.82,d); o=vec4(h*vA,h*vA,0.0,1.0); }\n';

  var COMP_FS = HEAD + [
    'in vec2 vUv; out vec4 o;',
    'uniform sampler2D uScene; uniform sampler2D uDrops; uniform vec2 uScenePx; uniform vec2 uDropPx; uniform float uTime; uniform float uFlash;',
    'float lum(vec3 c){ return dot(c,vec3(0.299,0.587,0.114)); }',
    'vec3 fxaa(vec2 uv){',
    '  vec2 px=uScenePx;',
    '  vec3 m=texture(uScene,uv).rgb;',
    '  float lnw=lum(texture(uScene,uv+vec2(-1.0,-1.0)*px).rgb), lne=lum(texture(uScene,uv+vec2(1.0,-1.0)*px).rgb);',
    '  float lsw=lum(texture(uScene,uv+vec2(-1.0,1.0)*px).rgb), lse=lum(texture(uScene,uv+vec2(1.0,1.0)*px).rgb), lm=lum(m);',
    '  float lmin=min(lm,min(min(lnw,lne),min(lsw,lse))), lmax=max(lm,max(max(lnw,lne),max(lsw,lse)));',
    '  if(lmax-lmin<0.03) return m;',
    '  vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),((lnw+lsw)-(lne+lse)));',
    '  float red=max((lnw+lne+lsw+lse)*0.03125,0.0078125);',
    '  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),-8.0,8.0)*px;',
    '  vec3 a=0.5*(texture(uScene,uv+dir*(1.0/3.0-0.5)).rgb+texture(uScene,uv+dir*(2.0/3.0-0.5)).rgb);',
    '  vec3 b=a*0.5+0.25*(texture(uScene,uv-dir*0.5).rgb+texture(uScene,uv+dir*0.5).rgb);',
    '  float lb=lum(b); return (lb<lmin||lb>lmax)?a:b;',
    '}',
    'float hgt(vec2 uv){ vec2 d=texture(uDrops,uv).rg; return max(d.r*0.55,d.g); }',
    'void main(){',
    '  float h=hgt(vUv);',
    '  vec2 e=uDropPx*1.5;',
    '  vec2 g=vec2(hgt(vUv+vec2(e.x,0.0))-hgt(vUv-vec2(e.x,0.0)),hgt(vUv+vec2(0.0,e.y))-hgt(vUv-vec2(0.0,e.y)));',
    '  float m=smoothstep(0.02,0.14,h);',
    '  vec2 uv=vUv-g*0.055*m;',
    '  vec3 col=fxaa(uv);',
    '  if(m>0.001){',
    '    vec3 n=normalize(vec3(-g*5.0,1.0));',
    '    vec3 amber=mix(vec3(1.0,0.92,0.66),vec3(1.0,0.78,0.36),sat(h*1.4));',
    '    col=mix(col,col*amber,m*0.7);',
    '    col*=1.0-0.12*m*smoothstep(0.30,0.06,h);',
    '    float sp=pow(max(dot(n,normalize(vec3(-0.45,0.62,0.64))),0.0),60.0);',
    '    float sp2=pow(max(dot(n,normalize(vec3(0.5,-0.5,0.7))),0.0),14.0);',
    '    col+=vec3(1.0,0.98,0.94)*sp*0.95*m+vec3(1.0,0.75,0.3)*sp2*0.10*m;',
    '  }',
    '  col+=uFlash*vec3(0.06,0.05,0.03);',
    '  float nz=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.0,vec2(12.9898,78.233)))*43758.5453);',
    '  col+=(nz-0.5)/255.0*1.5;',
    '  o=vec4(col,1.0);',
    '}'
  ].join('\n').replace('void main(){\n  float h=hgt', 'float sat(float x){ return clamp(x,0.0,1.0); }\nvoid main(){\n  float h=hgt');

  /* ------------------------------------------------------------ flying juice */
  var BEAD_VS = HEAD +
    'layout(location=0) in vec2 aQ; layout(location=1) in vec4 aI; layout(location=2) in vec4 aJ; uniform vec2 uInv; out vec2 vQ; out float vA; out float vS;\n' +
    'void main(){ vQ=aQ; vA=aI.w; vec2 d=aJ.xy; float len=length(d); vec2 ax=len>0.001?d/len:vec2(1.0,0.0); vec2 pe=vec2(-ax.y,ax.x);\n' +
    '  float st=1.0+aJ.z; vS=st; vec2 off=ax*aQ.x*aI.z*st+pe*aQ.y*aI.z; vec2 p=(aI.xy+off)*uInv*2.0-1.0; gl_Position=vec4(p.x,-p.y,0.0,1.0); }\n';
  var BEAD_FS = HEAD +
    'in vec2 vQ; in float vA; in float vS; out vec4 o;\n' +
    'void main(){ float d=length(vQ); if(d>1.0) discard; float z=sqrt(1.0-d*d); vec3 n=vec3(vQ.x,-vQ.y,z);\n' +
    /* juice is clear: thin and pale through the middle, amber where the drop is thick at its rim, one caustic, one glint */
    '  float rim=pow(1.0-z,1.4);\n' +
    '  vec3 base=mix(vec3(1.0,0.80,0.30),vec3(0.93,0.46,0.03),rim);\n' +
    '  float sp=pow(max(dot(n,normalize(vec3(-0.45,0.62,0.64))),0.0),38.0);\n' +
    '  float inner=pow(max(dot(n,normalize(vec3(0.5,-0.55,0.4))),0.0),3.0);\n' +
    '  float e=smoothstep(1.0,0.86,d)*vA; float a=(0.34+0.60*rim)*e;\n' +
    '  o=vec4(base*a+(vec3(1.0,0.88,0.5)*inner*0.30+vec3(1.0)*sp*0.9)*e,min(a+sp*e,1.0)); }\n';

  /* ------------------------------------------------------------------ blade */
  var BLADE_VS = HEAD +
    'layout(location=0) in vec4 aP; uniform vec2 uInv; out vec2 vK;\n' +
    'void main(){ vK=aP.zw; vec2 p=aP.xy*uInv*2.0-1.0; gl_Position=vec4(p.x,-p.y,0.0,1.0); }\n';
  var BLADE_FS = HEAD +
    'in vec2 vK; out vec4 o;\n' +
    'void main(){ float e=abs(vK.x); float core=smoothstep(0.34,0.0,e); float edge=smoothstep(1.0,0.2,e);\n' +
    '  vec3 c=mix(vec3(0.16,0.11,0.05),vec3(1.0,0.99,0.96),core); float a=(core*0.95+edge*0.30)*vK.y; o=vec4(c*a,a); }\n';

  window.MANGO_CONST = K;
  window.MANGO_GLSL = {
    quadVS: QUAD_VS, sceneFS: SCENE_FS, decayFS: DECAY_FS, stampVS: STAMP_VS, stampFS: STAMP_FS,
    compFS: COMP_FS, beadVS: BEAD_VS, beadFS: BEAD_FS, bladeVS: BLADE_VS, bladeFS: BLADE_FS
  };
})();
