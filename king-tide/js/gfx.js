// Shared uniforms, shader pieces and materials.
import * as T from '../lib/three.module.min.js';
import * as TX from './textures.js';

const c3 = (r = 0, g = 0, b = 0) => ({ value: new T.Color(r, g, b) });
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uFog: { value: .0016 }, uLit: { value: .5 },
  uZen: c3(), uHor: c3(), uGlow: c3(), uSunCol: c3(), uGnd: c3(), uAmb: c3(), uSunDir: { value: new T.Vector3(0, 1, 0) },
  tFac: { value: null }, tGround: { value: null }, tDet: { value: null }, tRip: { value: null }, tHgt: { value: null },
  tRefl: { value: null }, uReflM: { value: new T.Matrix4() }, uReflOn: { value: 0 }, uWater: { value: -1.7 }, uFlash: { value: 0 },
  uHgt: { value: new T.Vector4(0, 0, 1, 1) },
};
export const SKY = /* glsl */`
uniform vec3 uZen,uHor,uGlow,uSunCol,uGnd,uAmb,uSunDir; uniform float uNight,uFog,uTime,uWet,uRain,uFlash,uLit;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 skyCol(vec3 d){
  float y=clamp(d.y,0.,1.); vec3 c=mix(uHor,uZen,1.-pow(1.-y,5.5));
  float s=max(dot(d,uSunDir),0.); c+=uGlow*(pow(s,5.)*.3*(1.-y)*(1.-y)+pow(s,40.)*.45); return c+uFlash*vec3(.5,.6,.7);
}
vec3 skyEnv(vec3 d){
  vec3 c=skyCol(d); float a=atan(d.x,d.z)*.159155+.5;
  float b=.035+.12*pow(h21(vec2(floor(a*34.),1.)),2.)+.05*h21(vec2(floor(a*83.),2.));
  float m=smoothstep(b+.02,b-.02,d.y);
  vec2 cw=vec2(a*640.,d.y*88.),cf=fwidth(cw),cq=abs(fract(cw)-.5); float cl=step(.64,h21(floor(cw)))*step(cq.x,.27)*step(cq.y,.3); vec3 city=mix(uHor*.32,vec3(1.,.68,.36)*mix(cl,.12,clamp(max(cf.x,cf.y)*1.4-.35,0.,1.))+vec3(.012,.02,.024),uNight*.6);
  c=mix(c,city,m*.8); c=mix(uGnd,c,smoothstep(-.08,.03,d.y));
  return c+uSunCol*pow(max(dot(d,uSunDir),0.),700.)*5.;
}
vec3 fogIt(vec3 c,vec3 wp){
  vec3 d=wp-cameraPosition; float l=length(d); d/=max(l,.001);
  float f=1.-exp(-pow(l*uFog,1.5)); return mix(c,skyCol(vec3(d.x,max(d.y,.015),d.z)),min(f,.985));
}`;
export const U_SKY = () => ({ ...U });

/** Adds shared lighting, haze and reflections to a built-in material. */
export function patch(m, key, o) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + (o.vp || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vn || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vb || ''))
      .replace('#include <project_vertex>', (o.vproj || '#include <project_vertex>') + '\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWP=(modelMatrix*wq).xyz;\n' + (o.vm || ''));
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + SKY + (o.fp || ''))
      .replace('#include <color_fragment>', o.fd || '#include <color_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.fe || ''))
      .replace('#include <opaque_fragment>', (o.fo || '') + '\noutgoingLight=fogIt(outgoingLight,vWP);\n#include <opaque_fragment>');
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', o.rough);
    if (o.metal) f = f.replace('#include <metalnessmap_fragment>', o.metal);
    if (o.oneNormal) f = f.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key; return m;
}
const lin = 'vec3 s2l(vec3 c){return pow(c,vec3(2.2));}\n';
const VIEW = 'vec3 Vw=normalize(vWP-cameraPosition); vec3 Nw=inverseTransformDirection(normal,viewMatrix);\n';

export const M = {};
export function initTextures(q) {
  const an = q.aniso;
  U.tFac.value = TX.facadeArray(an); U.tGround.value = TX.groundArray(Math.max(an, 4)); U.tDet.value = TX.noiseTex(); U.tRip.value = TX.rippleTex();
  M.signs = TX.signTex(an); M.leaves = TX.leafTex(); M.parts = TX.particleTex(); M.glow = TX.glowTex(); M.beam = TX.beamTex();
}
export function initMaterials() {
  /* buildings */
  M.facade = patch(new T.MeshLambertMaterial(), 'facade', {
    vp: lin + 'attribute vec4 aC,aP; attribute vec3 aU; varying vec3 vU,vC; flat varying vec4 vP;', vm: 'vU=aU; vP=aP; vC=s2l(aC.rgb);',
    fp: 'uniform highp sampler2DArray tFac; uniform sampler2D tDet; varying vec3 vU,vC; flat varying vec4 vP; float gG; vec2 gC; vec3 gW;',
    fd: `float lay=floor(vP.x+.5); vec4 tx=texture(tFac,vec3(vU.xy,lay)); gG=tx.a; gC=floor(vU.xy*4.+.002); bool shop=lay>11.5&&lay<14.5; if(shop) gC.y=0.;
      float gr=texture2D(tDet,vWP.xz*.02+vWP.y*.03).b; gW=tx.rgb*vC*(.84+.3*gr)*mix(.72,1.,smoothstep(0.,3.,vU.z));
      diffuseColor.rgb=mix(gW,tx.rgb*tx.rgb*.12,gG);`,
    fe: `{ float r1=h21(gC+vP.y*1.73),r2=h21(gC.yx*1.7+vP.y*.51+3.); float lt=shop?.86*step(.12,uLit):uLit*vP.z*.0118; float fw=max(fwidth(vU.x),fwidth(vU.y))*4.;
      float on=mix(step(r1,lt),lt,smoothstep(.45,1.5,fw)); vec3 lc=mix(vec3(1.,.6,.27),vec3(.62,.88,1.),step(.76,r2)); if(shop) lc=vec3(1.,.7,.38);
      totalEmissiveRadiance+=gG*on*lc*tx.rgb*tx.rgb*uNight*(shop?2.3:.5+1.9*r2);
      totalEmissiveRadiance+=gW*vec3(1.,.55,.22)*uNight*.34*exp(-vU.z*.17)*(1.-gG); }`,
    fo: VIEW + `{ vec3 n2=normalize(Nw+(vec3(h21(gC*3.1+vP.y),h21(gC*7.7+vP.y),h21(gC*1.3+vP.y))-.5)*.05); vec3 rd=reflect(Vw,n2); float fr=pow(1.-max(dot(-Vw,n2),0.),4.);
      float k=(lay>4.5&&lay<6.5)?.5:.24; outgoingLight+=gG*skyEnv(rd)*mix(k,.95,fr); }`,
  });
  /* streets, pavements, land */
  M.ground = patch(new T.MeshLambertMaterial(), 'ground', {
    vp: lin + 'attribute vec4 aC; attribute vec3 aU; varying vec3 vU,vC;', vm: 'vU=aU; vC=s2l(aC.rgb);',
    fp: `uniform highp sampler2DArray tGround; uniform sampler2D tDet,tRip,tRefl; uniform mat4 uReflM; uniform int uReflOn; varying vec3 vU,vC; float gWet,gPud;`,
    fd: `float lay=floor(vU.z+.5); vec4 tx=texture(tGround,vec3(vU.xy,lay)); vec4 dt=texture2D(tDet,vWP.xz*.55),db=texture2D(tDet,vWP.xz*.019),dm=texture2D(tDet,vWP.xz*.083);
      float soft=lay==7.||lay==8.||lay>12.5&&lay<14.5?1.:0.; gWet=smoothstep(.12,.95,uWet)*mix(1.,.25,soft); gPud=smoothstep(.53,.66,db.b*.55+dm.g*.45)*gWet*(1.-soft);
      diffuseColor.rgb=tx.rgb*vC*(.74+.5*dt.r)*(.86+.28*db.b)*mix(1.,.62,gWet);`,
    fo: VIEW + `if(gWet>.01){ vec2 rp=texture2D(tRip,vWP.xz*.21+uTime*.02).xy-.5; float ring=0.;
        if(uRain>.02){ vec2 q=vWP.xz*1.7,i=floor(q),f=fract(q)-.5; float r=h21(i),t=fract(uTime*1.4+r); vec2 o=(vec2(h21(i+3.),h21(i+7.))-.5)*.5; ring=smoothstep(.06,0.,abs(length(f-o)-t*.42))*(1.-t)*uRain; }
        vec3 n2=normalize(Nw+vec3(rp.x,0.,rp.y)*mix(.16,.035,gPud)+vec3(ring,0.,ring)*.22); vec3 rd=reflect(Vw,n2); rd.y=abs(rd.y); float nv=max(dot(-Vw,n2),0.); float fr=.03+.97*pow(1.-nv,4.5);
        vec3 env=skyEnv(rd);
        if(uReflOn==1){ vec4 q=uReflM*vec4(vWP,1.); vec2 uv=q.xy/q.w+n2.xz*.09; float sp=mix(.02,.004,gPud);
          env=(texture2D(tRefl,uv).rgb*2.+texture2D(tRefl,uv+vec2(0.,sp)).rgb+texture2D(tRefl,uv-vec2(0.,sp)).rgb+texture2D(tRefl,uv+vec2(0.,sp*2.4)).rgb)*.2; }
        outgoingLight+=env*fr*mix(.36,.95,gPud)*gWet*(lay<5.5||lay==6.?1.:.6)*(1.-.75*soft); }`,
  });
  /* small solid things: colour per vertex, alpha = glow at night */
  const detail = {
    vp: lin + 'attribute vec4 aC; varying vec4 vC;', vm: 'vC=vec4(s2l(aC.rgb),aC.a);', fp: 'varying vec4 vC;',
    fd: `diffuseColor.rgb=vC.rgb;
      #ifdef USE_INSTANCING_COLOR
      diffuseColor.rgb*=vColor;
      #endif
      `,
    fe: 'totalEmissiveRadiance+=diffuseColor.rgb*vC.a*(uNight*3.2+.12);',
  };
  M.detail = patch(new T.MeshLambertMaterial(), 'detail', detail);
  /* leaves: soft round shading and a little sway */
  M.leaf = patch(new T.MeshLambertMaterial({ map: M.leaves, alphaTest: .42, side: T.DoubleSide }), 'leaf', {
    oneNormal: true, vp: 'uniform float uTime; attribute float aS; varying float vS;', vb: `vS=aS;
      #ifdef USE_INSTANCING
      { vec3 o=instanceMatrix[3].xyz; transformed.xz+=aS*vec2(sin(uTime*1.3+o.x*.3+position.y),cos(uTime*1.1+o.z*.3+position.x))*.11; }
      #endif
      `, fp: 'varying float vS;',
    fd: `#ifdef USE_INSTANCING_COLOR
      diffuseColor.rgb*=vColor;
      #endif
      { vec2 dx=dFdx(vMapUv*512.),dy=dFdy(vMapUv*512.); diffuseColor.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.42; }
      diffuseColor.rgb*=.62+.5*vS;`,
    fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(uGlow*.16*pow(max(dot(normalize(vWP-cameraPosition),uSunDir),0.),3.)+vec3(1.,.55,.22)*uNight*.035);',
  });
  /* signs and billboards */
  M.sign = patch(new T.MeshLambertMaterial({ map: M.signs }), 'sign', { vp: 'attribute float aF; flat varying float vF;', vm: 'vF=aF;', fp: 'flat varying float vF;', fe: 'float fl=vF>.9?step(.12,h21(vec2(floor(uTime*9.),vF*77.)))*.8+.2:1.; totalEmissiveRadiance+=diffuseColor.rgb*(uNight*(1.5-.75*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))*fl+.05);' });
}
/** Additive glow billboards (lamps, lanterns, traffic lights). */
export function haloMaterial(signals) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, tG: { value: M.glow }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aCol; attribute float aSz; ${signals ? 'attribute vec4 aSig; attribute vec3 aDir;' : ''} uniform float uPx,uNight,uTime; varying vec3 vC;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=-p.z; vC=aCol; float s=aSz;
        ${signals ? `float t=mod(uTime+aSig.x,24.); if(aSig.y>.5) t=mod(t+12.,24.); float st=t<9.?2.:t<11.?1.:0.; float on=abs(st-aSig.z)<.5?1.:0.; vec3 v=normalize(cameraPosition-position); on*=smoothstep(.05,.3,dot(v,aDir)); s*=on; vC*=on*(1.1+uNight*.8);` : 'vC*=uNight;'}
        gl_PointSize=clamp(s*uPx/max(d,.1),0.,190.); if(s<.001||d<.3${signals ? '||d>330.' : '||uNight<.02'}) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform sampler2D tG; varying vec3 vC; void main(){ float a=texture2D(tG,gl_PointCoord).a; gl_FragColor=vec4(vC*a*a,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
}
/** Flat pools of light on the ground under lamps. */
export function poolMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { ...U, tG: { value: M.glow } },
    vertexShader: 'attribute vec4 aC; varying vec2 vQ; varying vec3 vC,vWP; void main(){ vQ=uv; vC=aC.rgb; vWP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tG,tDet; varying vec2 vQ; varying vec3 vC,vWP; ${SKY} void main(){ float a=texture2D(tG,vQ).a; float l=length(vWP-cameraPosition); gl_FragColor=vec4(vC*a*uNight*(.72+.4*texture2D(tDet,vWP.xz*.5).r)*exp(-l*.0035)*.95,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
}
export function waterMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: true, uniforms: { ...U },
    vertexShader: 'varying vec3 vWP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D tRip,tHgt,tRefl,tDet; uniform mat4 uReflM; uniform int uReflOn; uniform vec4 uHgt; varying vec3 vWP; ${SKY}
      void main(){
        vec2 q=(vWP.xz-uHgt.xy)/uHgt.zw; float gh=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?-8.:texture2D(tHgt,q).r*10.-8.; float dep=vWP.y-gh; if(dep<-.12) discard;
        vec2 p=vWP.xz; float t=uTime; float l=length(vWP-cameraPosition);
        vec2 a=texture2D(tRip,p*.017+t*vec2(.006,.011)).xy-.5,b=texture2D(tRip,p*.052-t*vec2(.013,.009)).xy-.5,c=texture2D(tRip,p*.19+t*vec2(.031,-.02)).xy-.5;
        float calm=smoothstep(.1,2.5,dep); vec2 s=(a*.9+b*.8+c*.55*exp(-l*.012))*mix(.06,.2,calm)*(1.+uRain*.7);
        if(uRain>.02&&l<60.){ vec2 k=p*1.3,i=floor(k),f=fract(k)-.5; float r=h21(i),tt=fract(uTime*1.3+r); s+=normalize(f+.001)*smoothstep(.07,0.,abs(length(f)-tt*.42))*(1.-tt)*uRain*.4; }
        vec3 N=normalize(vec3(s.x,1.,s.y)),V=normalize(vWP-cameraPosition); vec3 rd=reflect(V,N); rd.y=abs(rd.y)+.01; float nv=max(dot(-V,N),0.); float fr=.025+.975*pow(1.-nv,5.); fr*=mix(.75,1.,exp(-l*.004));
        vec3 env=skyEnv(normalize(rd)); if(uReflOn==1){ vec4 m=uReflM*vec4(vWP,1.); vec2 uv=m.xy/m.w+s*.22; env=mix(env,texture2D(tRefl,clamp(uv,.002,.998)).rgb,.92); }
        vec3 L=uAmb+uSunCol*max(uSunDir.y,0.)*.5; vec3 deep=vec3(.012,.075,.072),mud=vec3(.085,.12,.075); vec3 body=mix(mud,deep,smoothstep(.2,3.5,dep))*L*1.25;
        body+=vec3(.02,.09,.075)*L*smoothstep(.02,.16,a.x+b.y)*.6;
        float fn=texture2D(tDet,p*.16+t*.02).g*.6+texture2D(tDet,p*.45-t*.03).r*.4; float edge=smoothstep(.42,0.,dep+.12*sin(t*1.1+p.x*.25+p.y*.2)); float foam=smoothstep(.52,.75,fn+edge*.42)*smoothstep(0.,.35,edge+.05);
        vec3 col=mix(body,env,fr)+foam*L*.42; col+=uSunCol*pow(max(dot(rd,uSunDir),0.),260.)*3.; col=fogIt(col,vWP);
        float al=mix(.42,1.,smoothstep(.05,1.9,dep)); al=max(al,max(fr,foam)); al*=smoothstep(-.12,.03,dep); gl_FragColor=vec4(col,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
export function skyMaterial() {
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uMoon: { value: new T.Vector3(0, 1, 0) }, uCloud: { value: .5 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform sampler2D tDet; uniform vec3 uMoon; uniform float uCloud; varying vec3 vD; ${SKY}
      void main(){ vec3 d=normalize(vD); vec3 c=skyCol(vec3(d.x,max(d.y,0.),d.z)); float up=max(d.y,0.);
        if(uNight>.05){ vec2 g=vec2(atan(d.x,d.z)*70.,asin(clamp(d.y,-1.,1.))*110.); vec2 i=floor(g); float r=h21(i); if(r>.982){ vec2 f=fract(g)-.5; c+=smoothstep(.22,0.,length(f))*(.4+.6*sin(uTime*2.+r*90.))*uNight*.7*smoothstep(.02,.25,d.y); }
          float m=dot(d,uMoon); c+=vec3(.75,.85,.9)*(smoothstep(.99978,.99986,m)*2.2+pow(max(m,0.),420.)*.2)*smoothstep(.45,.9,uNight); }
        c+=uSunCol*smoothstep(.9993,.9997,dot(d,uSunDir))*9.;
        if(d.y>.012){ vec2 p=d.xz/(d.y+.09); float n=texture2D(tDet,p*.045+uTime*.0011).a*.62+texture2D(tDet,p*.13+uTime*.0021).a*.38; float n2=texture2D(tDet,p*.045+uTime*.0011+uSunDir.xz*.02).a*.62+texture2D(tDet,p*.13+uTime*.0021+uSunDir.xz*.02).a*.38;
          float th=mix(.66,.3,uCloud); float k=smoothstep(th,th+.2,n)*smoothstep(.012,.17,d.y); float s=max(dot(d,uSunDir),0.); vec3 lit=uSunCol*(.17+.5*pow(s,7.))+uAmb*.75+uHor*.35; vec3 dk=uAmb*.42+uHor*.18; vec3 cc=mix(lit,dk,clamp((n2-th)*3.+uCloud*.28,0.,1.)); c=mix(c,cc,k*.9); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
