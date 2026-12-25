// Desert pipeline: bake dunes, bake light, trace terrain, resolve grains, shade.
#include "common.isph"

// ---------- dune shape ----------
static inline float duneProfile(float f){            // gentle windward side, sharp crest, slip face
  const uniform float a=0.70f; float u=f/a; float up=u*u*(1.65f-0.65f*u);
  float d=(f-a)/(1-a); float dn=(1-d); dn=dn*(0.75f+0.25f*dn);
  return f<a? up: dn;
}
static inline float duneLayer(float x,float z,uniform float lam,uniform float ang,uniform float seed,uniform float warp){
  uniform float c=cos(ang), s=sin(ang);
  float u=(x*c+z*s)/lam, v=(-x*s+z*c)/lam;
  u+=warp*(noise2(v*0.55f+seed,u*0.35f)+0.45f*noise2(v*1.35f+seed*2.1f,u*0.7f+4));
  float amp=0.55f+0.45f*noise2(v*0.42f+seed*3,floor(u)*7.3f+seed);
  return duneProfile(fract(u))*max(amp,0.05f);
}
static inline float ripples(float x,float z,uniform float seed,uniform float wl){
  float wx=x+0.55f*noise2(x*0.55f+seed,z*0.8f)+0.13f*noise2(x*2.3f,z*2.6f+seed);
  float ph=wx/wl+0.7f*noise2(x*0.9f+9,z*1.7f+seed)+0.35f*noise2(x*3.1f+seed,z*4.7f);
  float f=fract(ph); float p=f<0.68f? f/0.68f : (1-f)/0.32f; p=p*p*(3-2*p);
  return p*(0.62f+0.5f*noise2(x*1.3f+seed,z*1.1f));
}
struct DuneP { float seed, amp, lam, ang, flatR, flatW, base, ripA, ripW, ripAng, nearAmp, ripR; };

export void bake_dunes(uniform float out[], uniform int N, uniform float ext, uniform float cx, uniform float cz,
                       const uniform DuneP &d, uniform bool rip, uniform int y0, uniform int y1){
  uniform float rc=cos(d.ripAng), rs=sin(d.ripAng);
  for(uniform int j=y0;j<y1;j++) foreach(i=0 ... N){
    float x=cx+((i+0.5f)/N*2-1)*ext, z=cz+((j+0.5f)/N*2-1)*ext;
    float r=sqrt(x*x+z*z);
    float a=duneLayer(x,z,d.lam,d.ang,d.seed,0.55f);
    float b=duneLayer(x,z,d.lam*0.62f,d.ang+0.55f,d.seed+11,0.6f)*0.62f;
    float c=duneLayer(x,z,d.lam*2.7f,d.ang-0.3f,d.seed+23,0.5f)*2.1f;
    float big=ss(d.lam*1.2f,d.lam*7,r);
    float m=max(max(a,b),c*big)*d.amp;
    float fl=ss(d.flatR,d.flatR+d.flatW,r);
    float soft=0.16f*fbm2(x*0.07f+d.seed,z*0.07f,3)*d.nearAmp + 0.05f*noise2(x*0.31f,z*0.27f+d.seed)*d.nearAmp;
    float h=d.base+m*fl+soft;
    if(rip){
      float rx=x*rc+z*rs, rz=-x*rs+z*rc; float fade=1-ss(d.ripR*0.55f,d.ripR*0.95f,max(abs(x-cx),abs(z-cz)));
      h+=ripples(rx,rz,d.seed,d.ripW)*d.ripA*fade*(1-0.6f*ss(0.2f,0.7f,noise2(x*0.12f+3,z*0.14f)));
      h+=0.0016f*(h2i(i,j)-0.5f)*fade;
    }
    out[j*N+i]=h;
  }
}

// ---------- sampling ----------
static inline float bil(const uniform float a[],uniform int N,float fx,float fy){
  int ix=clamp((int)floor(fx),0,N-2), iy=clamp((int)floor(fy),0,N-2); float x=sat(fx-ix),y=sat(fy-iy);
  #pragma ignore warning(perf)
  float p=a[iy*N+ix],q=a[iy*N+ix+1],r=a[iy*N+N+ix],s=a[iy*N+N+ix+1];
  return mixf(mixf(p,q,x),mixf(r,s,x),y);
}
static inline int levelOf(const uniform Terrain &T,float x,float z){
  float m=max(abs(x-T.cx),abs(z-T.cz)); int l=T.nlev-1;
  for(uniform int k=T.nlev-2;k>=0;k--) if(m<T.ext[k]*0.985f) l=k;
  return l;
}
static inline float sampleL(uniform float * uniform const * uniform arr,const uniform Terrain &T,float x,float z){
  int l=levelOf(T,x,z); float r=0;
  foreach_unique(k in l){ float s=T.N/(2*T.ext[k]); r=bil(arr[k],T.N,(x-T.cx+T.ext[k])*s-0.5f,(z-T.cz+T.ext[k])*s-0.5f); }
  return r;
}
static inline float hAt(const uniform Terrain &T,float x,float z){ return sampleL(T.h,T,x,z); }
static inline float hL(const uniform Terrain &T,int l,float x,float z){ float r=0; foreach_unique(k in l){ float s=T.N/(2*T.ext[k]); r=bil(T.h[k],T.N,(x-T.cx+T.ext[k])*s-0.5f,(z-T.cz+T.ext[k])*s-0.5f); } return r; }
static inline vec3 nAt(const uniform Terrain &T,float x,float z,float foot){
  int l=levelOf(T,x,z); float e=0; for(uniform int k=0;k<T.nlev;k++) if(l==k) e=2*T.ext[k]/T.N;
  e=max(e*1.05f,foot*0.7f);
  return norm(v3(hL(T,l,x-e,z)-hL(T,l,x+e,z),2*e,hL(T,l,x,z-e)-hL(T,l,x,z+e)));
}

export void bake_light(const uniform Terrain &T,uniform int lev,const uniform float sd[3],uniform int y0,uniform int y1){
  uniform int N=T.N; uniform float ext=T.ext[lev]; uniform float tx=2*ext/N; uniform float hl=sqrt(sd[0]*sd[0]+sd[2]*sd[2]);
  uniform float dx=sd[0]/hl, dz=sd[2]/hl, sl=sd[1]/hl;
  for(uniform int j=y0;j<y1;j++) foreach(i=0 ... N){
    float x=T.cx+((i+0.5f)/N*2-1)*ext, z=T.cz+((j+0.5f)/N*2-1)*ext; float h0=T.h[lev][j*N+i];
    float t=tx*1.5f, sh=1; float jit=0.8f+0.4f*h2i(i,j);
    for(uniform int s=0;s<44;s++){ float hh=hAt(T,x+dx*t,z+dz*t); float c=(h0+sl*t+tx*0.25f-hh)/(t*0.045f+tx*0.12f); sh=min(sh,c*0.5f+0.5f); t=t*1.17f+tx*0.7f*jit; if(all(sh<=0)) break; }
    T.sh[lev][j*N+i]=ss(0.0f,1.0f,sh);
    float occ=0; for(uniform int a=0;a<6;a++){ uniform float ca=cos(a*PI/3+0.3f),sa=sin(a*PI/3+0.3f); float mx=0; float r=tx*2; for(uniform int s=0;s<6;s++){ mx=max(mx,(hAt(T,x+ca*r,z+sa*r)-h0)/r); r*=2.1f; } occ+=mx/sqrt(1+mx*mx); }
    T.ao[lev][j*N+i]=1-0.95f*occ/6;
  }
}
export uniform float terrain_h(const uniform Terrain &T,uniform float x,uniform float z){ return extract(hAt(T,x,z),0); }

// ---------- trace ----------
export void trace_terrain(const uniform Terrain &T,const uniform Cam &c,uniform float zb[],uniform int y0,uniform int y1){
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rd=camRay(c,x+0.5f,y+0.5f); float t=0.02f, res=1e9f;
    if(ro.y>T.ymax){ if(rd.y<-1e-5f) t=(T.ymax-ro.y)/rd.y; else t=1e9f; }
    float hl=sqrt(rd.x*rd.x+rd.z*rd.z); float pt=t, pd=1; uniform float px=2*c.ty/c.H;
    if(t<1e8f){
      for(uniform int s=0;s<170;s++){
        vec3 p=ro+rd*t; float d=p.y-hAt(T,p.x,p.z);
        if(d<0.0006f*t*px*400*0.02f){ float a=pt,b=t; for(uniform int k=0;k<5;k++){ float m=0.5f*(a+b); vec3 q=ro+rd*m; if(q.y-hAt(T,q.x,q.z)<0) b=m; else a=m; } res=0.5f*(a+b); break; }
        pt=t; pd=d; float st=d/max(0.62f*hl-rd.y,0.06f); t+=max(st*0.92f,t*px*0.75f);
        if(t>4200 || (rd.y>0 && p.y>T.ymax)) break;
      }
    }
    zb[y*c.W+x]=res;
  }
}

// ---------- shade ----------
struct Frame {
  float *zt; uint64 *vis; float *z; float *accum;       // accum: rgb planar + depth
  uint32 *gn; uint32 *gc; float *gx; float *gy; float *gr;
  int seed; float aoR, aoStr; float dustGain; int debug; float subsurf; float groundMix[3]; float tint; float textGlow;
};
static inline float smTap(const uniform ShadowMap &S,vec3 p,uniform float bias,float rot){
  vec3 q=p-v3u(S.c); float u=dot(q,v3u(S.r))*S.scale+0.5f*S.S, v=dot(q,v3u(S.u))*S.scale+0.5f*S.S, d=dot(q,v3u(S.l));
  if(u<8||v<8||u>S.S-9||v>S.S-9) return 1;
  float s=0; float ca=cos(rot),sa=sin(rot);
  static const uniform float ox[8]={0.1f,-0.62f,0.72f,-0.25f,0.35f,-0.85f,0.55f,-0.1f}, oy[8]={0.12f,0.3f,0.25f,-0.7f,0.8f,-0.35f,-0.6f,0.95f};
  // blocker distance widens the penumbra
  float bl=0,nb=0;
  for(uniform int k=0;k<4;k++){ int iu=(int)(u+ox[k]*S.soft*3),iv=(int)(v+oy[k]*S.soft*3); 
    #pragma ignore warning(perf)
    float o=S.d[clamp(iv,0,S.S-1)*S.S+clamp(iu,0,S.S-1)]; if(o>d+bias){ bl+=o-d; nb+=1; } }
  float w=S.soft; if(nb>0) w=clamp(bl/nb*0.03f*S.scale,S.soft*0.7f,S.soft*7);
  for(uniform int k=0;k<8;k++){ float a=(ox[k]*ca-oy[k]*sa)*w,b=(ox[k]*sa+oy[k]*ca)*w; int iu=clamp((int)(u+a),0,S.S-1),iv=clamp((int)(v+b),0,S.S-1);
    #pragma ignore warning(perf)
    float o=S.d[iv*S.S+iu]; s+=1-sat((o-d-bias)*S.scale*0.5f); }
  return s*0.125f;
}
export void compose_z(uniform Frame &F,const uniform Cam &c,uniform int y0,uniform int y1){
  foreach(i=y0*c.W ... y1*c.W){ float g=floatbits((unsigned int)(F.vis[i]>>32)); F.z[i]=min(F.zt[i],g); }
}
static inline vec3 unpackN(unsigned int n){ return v3((n&1023)*(2.0f/1023)-1,((n>>10)&1023)*(2.0f/1023)-1,((n>>20)&1023)*(2.0f/1023)-1); }

export void shade(uniform Frame &F,const uniform Cam &c,const uniform Sky &S,const uniform Terrain &T,const uniform ShadowMap &M,uniform int y0,uniform int y1){
  uniform float foc=c.H/(2*c.ty);
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    int i=y*c.W+x; float z=F.z[i]; vec3 rd=camRay(c,x+0.5f,y+0.5f), ro=v3u(c.pos); float rl=len(rd); vec3 v=rd/rl; vec3 col; vec3 L=v3u(S.sunDir);
    float rnd=h3i(x,y,F.seed);
    if(z>1e8f){ col=skyFull(S,v); if(F.debug>0) col=v3(0.02f,0.02f,0.03f); z=5000; }
    else{
      vec3 p=ro+rd*z; vec3 n,alb; float sh,ao,gl=0,emis=0,sss=0; bool isG=z<F.zt[i];
      if(isG){
        unsigned int id=(unsigned int)(F.vis[i]&0xffffffffU);
        #pragma ignore warning(perf)
        unsigned int pn=F.gn[id];
        #pragma ignore warning(perf)
        unsigned int pc=F.gc[id];
        #pragma ignore warning(perf)
        float gx=F.gx[id],gy=F.gy[id],gr=F.gr[id];
        n=unpackN(pn); alb=v3((pc&255)*(1.0f/255),((pc>>8)&255)*(1.0f/255),((pc>>16)&255)*(1.0f/255)); alb=alb*alb;
        ao=((pc>>24)&255)*(1.0f/255); emis=(pn>>30)*(1.0f/3);
        float r1=h1(id*3+1),r2=h1(id*3+2),r3=h1(id*3+3);
        float br=0.80f+0.40f*r1; alb=alb*br;
        // real grain relief: small spheres when large on screen, jittered facets otherwise
        float big=ss(1.6f,4.5f,gr); float ux=(x+0.5f+c.jx-gx)/max(gr,0.5f),uy=-(y+0.5f+c.jy-gy)/max(gr,0.5f); float uz=sqrt(max(0.0f,1-min(ux*ux+uy*uy,1.0f)));
        vec3 ns=v3u(c.r)*ux+v3u(c.u)*uy-v3u(c.f)*uz; n=norm(n+ns*(0.75f*big)+(v3(r1,r2,r3)-0.5f)*(0.42f*(1-0.4f*big)));
        ao*=mixf(1.0f,0.72f+0.28f*uz,big);
        sh=smTap(M,p+n*(0.6f/M.scale),2.0f/M.scale,rnd*6.28f);
        float hg=p.y-hAt(T,p.x,p.z); sh*=mixf(sampleL(T.sh,T,p.x,p.z),1.0f,ss(0.1f,1.2f,hg));
        vec3 hv=norm(L-v); vec3 fn=norm(v3(r2,r3,r1)-0.5f+n*0.5f); gl=pow(max(dot(fn,hv),0.0f),90.0f)*1.8f*T.glint; sss=F.subsurf;
      } else {
        float foot=z*2*c.ty/c.H; n=nAt(T,p.x,p.z,foot); sh=sampleL(T.sh,T,p.x,p.z); ao=sampleL(T.ao,T,p.x,p.z);
        sh*=smTap(M,p+n*(0.4f/M.scale),1.5f/M.scale,rnd*6.28f);
        // individual surface grains, filtered by pixel footprint
        float gs=max(0.0035f,exp(0.6931472f*ceil(log(max(foot*0.9f,1e-5f))*1.4426950f)));
        int gx=(int)floor(p.x/gs),gz=(int)floor(p.z/gs); float r1=h2i(gx,gz),r2=h2i(gx+91,gz),r3=h2i(gx,gz+57);
        float vis=1-ss(0.02f,0.35f,foot); alb=v3u(T.alb)*(1+(r1-0.5f)*0.42f*vis);
        float tone=fbm2(p.x*0.35f,p.z*0.35f,3); alb=alb*(1+0.12f*tone); alb.z*=1-0.10f*tone;
        float cr=ss(0.55f,1.0f,1-n.y); alb=alb*(1-0.1f*cr);
        n=norm(n+(v3(r1,r2,r3)-0.5f)*(T.rough*(0.35f+0.65f*vis)));
        vec3 hv=norm(L-v); vec3 fn=norm(v3(r2,r3,r1)-0.5f+n*0.4f); gl=pow(max(dot(fn,hv),0.0f),140.0f)*2.2f*T.glint*vis;
      }
      // screen space AO
      float occ=0; if(F.aoStr>0){ float pr=clamp(F.aoR*foc/z,3.0f,90.0f); float a=rnd*6.2831f;
        for(uniform int k=0;k<7;k++){ uniform float rr=(k+0.5f)/7; float an=a+k*2.39996f; float rad=pr*(rr*0.92f+0.08f*rnd); int sx=clamp((int)(x+cos(an)*rad),0,c.W-1),sy=clamp((int)(y+sin(an)*rad),0,c.H-1);
          #pragma ignore warning(perf)
          float zz=F.z[sy*c.W+sx]; vec3 q=ro+camRay(c,sx+0.5f,sy+0.5f)*zz-p; float d2=dot(q,q); float f=max(0.0f,dot(q,n)-0.02f*F.aoR)/(sqrt(d2)+1e-4f); occ+=f*sat(1.4f-d2/(F.aoR*F.aoR)); }
        occ=sat(1-occ*F.aoStr/7*1.7f); }
      else occ=1;
      ao*=occ;
      float ndl=dot(n,L); float wrap=sat((ndl+0.12f)/1.12f); 
      // sand scatters: flatten the terminator and brighten at grazing back light
      float dif=mixf(sat(ndl),wrap,0.55f); float back=gpow(max(dot(v,L),0.0f),3)*(1-abs(dot(n,v)))*0.55f;
      vec3 sun=v3u(S.sunCol)*(sh*(dif+back));
      vec3 am=mixv(v3u(S.bounce),v3u(S.amb),n.y*0.5f+0.5f)*ao;
      col=alb*(sun+am+v3u(S.bounce)*(0.25f*ao))+v3u(S.sunCol)*(gl*sh)+alb*(emis*6);
      col=col+alb*v3u(S.sunCol)*(sss*0.12f*ao);
      if(F.debug==0) col=applyFog(S,col,ro,v,z*rl);
      else if(F.debug==1){ col=v3(1,1,1)*(0.9f*exp(-z*rl*0.045f)); }
      else if(F.debug==2){ col=n*0.35f+0.36f; }
      else if(F.debug==3){ col=v3(1,1,1)*(0.05f+0.75f*sh*sat(ndl)); }
      else if(F.debug==4){ col=v3(1,1,1)*(0.7f*ao*ao); }
      else if(F.debug==5){ unsigned int id=(unsigned int)(F.vis[i]&0xffffffffU); if(!isG) id=(unsigned int)floor(p.x*3)*977+(unsigned int)floor(p.z*3)*31; col=v3(h1(id),h1(id+77),h1(id+177)); col=col*col*0.8f; if(!isG) col=col*0.12f; }
      else if(F.debug==6){ col=alb; }
    }
    uniform int np=c.W*c.H; F.accum[i]+=col.x; F.accum[np+i]+=col.y; F.accum[2*np+i]+=col.z; F.accum[3*np+i]+=min(z,5000.0f);
  }
}
