// Ray traced close-ups: crystal grain, hourglass, melt, wafer, chip city, quartz lattice, splash.
#include "common.isph"
struct Gem { float c[3]; float rad; float m[9]; };
struct Opt { float t; int seed; float a, b, cc, d, e, g; float *inner; float innerX, innerY, innerS; };

static inline float box2(float x,float y,uniform float cx,uniform float cy,uniform float w,uniform float h,uniform float s){ return (1-ss(w-s,w+s,abs(x-cx)))*(1-ss(h-s,h+s,abs(y-cy))); }
// Dark studio with softboxes. Everything glossy in the film reflects this.
static inline vec3 studio(vec3 d){
  float az=atan2(d.x,-d.z), el=asin(clamp(d.y,-1.0f,1.0f));
  vec3 c=v3(0.010f,0.008f,0.006f)+v3(0.05f,0.032f,0.016f)*sat(0.5f+0.5f*d.y);
  c=c+v3(9.5f,7.2f,4.6f)*(box2(az,el,-1.05f,0.62f,0.34f,0.36f,0.10f)*(0.30f+0.9f*sat(0.5f+(el-0.5f)*1.6f+(az+1.05f)*1.2f)));
  c=c+v3(6.5f,4.2f,1.9f)*box2(az,el,1.55f,0.25f,0.10f,0.75f,0.04f);
  c=c+v3(0.9f,1.35f,2.3f)*box2(az,el,2.55f,0.15f,0.20f,0.55f,0.06f);
  c=c+v3(3.2f,2.2f,1.1f)*box2(az,el,-2.5f,-0.35f,0.35f,0.16f,0.05f);
  c=c+v3(2.4f,1.7f,1.0f)*box2(az,el,0.25f,1.15f,0.5f,0.12f,0.05f);
  return c;
}
static inline float studioCh(vec3 d,uniform int ch){ vec3 c=studio(d); return ch==0?c.x:ch==1?c.y:c.z; }
static inline void put(uniform float acc[],uniform int np,int i,vec3 c,float z){ 
  #pragma ignore warning(perf)
  acc[i]+=c.x; 
  #pragma ignore warning(perf)
  acc[np+i]+=c.y; 
  #pragma ignore warning(perf)
  acc[2*np+i]+=c.z; 
  #pragma ignore warning(perf)
  acc[3*np+i]+=z; }

static inline float step(uniform float e,float x){ return x<e?0.0f:1.0f; }

// ---------- crystal ----------
static inline bool refr(vec3 d,vec3 n,float eta,vec3 &o){ float c=-dot(d,n); float k=1-eta*eta*(1-c*c); if(k<0) return false; o=d*eta+n*(eta*c-sqrt(k)); return true; }
static inline float schl(float c,uniform float n){ uniform float r0=((n-1)/(n+1))*((n-1)/(n+1)); float x=1-c; float x2=x*x; return r0+(1-r0)*x2*x2*x; }
static vec3 traceGem(vec3 o,vec3 d,const uniform float pl[],uniform int n,float t0,vec3 n0){
  vec3 p=o+d*t0; vec3 res=studio(reflectv(d,n0))*schl(max(-dot(d,n0),0.0f),1.54f)*1.3f;
  // etched facets: faint cloudy streaks catch the key light
  float etch=fbm3(p*v3(5,9,5),4); res=res+v3(0.10f,0.075f,0.045f)*(max(etch,0.0f)*sat(dot(n0,norm(v3(-0.7f,0.6f,0.6f)))));
  static const uniform float ior[3]={1.500f,1.545f,1.600f}; static const uniform float ab[3]={0.10f,0.32f,0.95f};
  for(uniform int ch=0;ch<3;ch++){
    vec3 rd; vec3 rp=p; float w=1-schl(max(-dot(d,n0),0.0f),1.54f); float s=0; refr(d,n0,1/ior[ch],rd);
    for(uniform int b=0;b<9;b++){
      float tb=1e9f; vec3 nb=v3(0,1,0);
      for(uniform int k=0;k<n;k++){ uniform vec3 pn={pl[4*k],pl[4*k+1],pl[4*k+2]}; float dn=rd.x*pn.x+rd.y*pn.y+rd.z*pn.z; if(dn>1e-5f){ float tt=(pl[4*k+3]-(rp.x*pn.x+rp.y*pn.y+rp.z*pn.z))/dn; if(tt<tb){ tb=max(tt,0.0f); nb.x=pn.x;nb.y=pn.y;nb.z=pn.z; } } }
      rp=rp+rd*tb; w*=exp(-tb*ab[ch]);
      float haze=max(noise3(rp*7),0.0f); s+=w*haze*0.010f;
      vec3 q; vec3 ni=nb*-1.0f;
      if(refr(rd,ni,ior[ch],q)){ float F=schl(max(dot(q,nb),0.0f),1.54f); s+=w*(1-F)*studioCh(q,ch); w*=F; }
      rd=reflectv(rd,nb); if(all(w<0.01f)) break;
    }
    if(ch==0) res.x+=s; else if(ch==1) res.y+=s; else res.z+=s;
  }
  return res;
}
export void crystal(uniform float acc[],const uniform Cam &c,const uniform Gem gems[],uniform int ng,const uniform float pl[],uniform int n,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rdz=camRay(c,x+0.5f,y+0.5f); float rl=len(rdz); vec3 rd=rdz/rl; float best=1e9f; vec3 col=v3(0.004f,0.0032f,0.0025f)*(1.4f-abs((y+0.5f)/c.H-0.5f)*2);
    for(uniform int g=0;g<ng;g++){ const uniform Gem &G=gems[g]; vec3 oc=(ro-v3u(G.c))/G.rad; float b=dot(oc,rd),q=dot(oc,oc)-1.7f; 
      if(b*b-q>0){ vec3 o=v3(G.m[0]*oc.x+G.m[1]*oc.y+G.m[2]*oc.z,G.m[3]*oc.x+G.m[4]*oc.y+G.m[5]*oc.z,G.m[6]*oc.x+G.m[7]*oc.y+G.m[8]*oc.z), d=v3(G.m[0]*rd.x+G.m[1]*rd.y+G.m[2]*rd.z,G.m[3]*rd.x+G.m[4]*rd.y+G.m[5]*rd.z,G.m[6]*rd.x+G.m[7]*rd.y+G.m[8]*rd.z);
        float ta=-1e9f,tb=1e9f; vec3 nn=v3(0,1,0); for(uniform int k=0;k<n;k++){ uniform vec3 pn={pl[4*k],pl[4*k+1],pl[4*k+2]}; float dn=d.x*pn.x+d.y*pn.y+d.z*pn.z; float tt=(pl[4*k+3]-(o.x*pn.x+o.y*pn.y+o.z*pn.z))/dn; if(dn<0){ if(tt>ta){ ta=tt; nn.x=pn.x;nn.y=pn.y;nn.z=pn.z; } } else tb=min(tb,tt); }
        if(ta<tb && ta>0 && ta*G.rad<best){ best=ta*G.rad; vec3 L=traceGem(o,d,pl,n,ta,nn); col=L; } } }
    col=col*O.a; put(acc,np,y*c.W+x,col,best<1e8f? best/rl:O.b);
  }
}

// ---------- hourglass ----------
#define HB 1.30f
static inline float hgR(float y,uniform float r0){ float a=abs(y); float s=ss(0.0f,HB,a); float r=r0+(1-r0)*s*(0.55f+0.45f*s); if(a>HB){ float q=(a-HB)/0.85f; r=1-0.42f*q*q; } return r; }
struct HG { float neck, topLvl, botLvl, gs, stream, macroG, t; int nfall; float fall[12]; float portal; };
static inline float sandBase(vec3 p,const uniform HG &H){
  float q=sqrt(p.x*p.x+p.z*p.z); float wall=q-(hgR(p.y,H.neck)-0.02f*min(1.0f,H.neck*18));
  float top=max(p.y-(H.topLvl+0.16f*q-0.16f*(1-q)*(1-q)),max(wall*0.72f,-(p.y+0.02f)));          // cone crater on the upper sand
  float bot=max(p.y-(H.botLvl-0.62f*q),max(wall*0.8f,-(p.y+2.05f)));
  if(H.portal>0.5f) bot=1;
  float s=max(q-H.stream*(1+0.25f*noise3(p*v3(40,14,40)+v3(0,H.t*30,0))),max(p.y-0.02f,-p.y+H.botLvl)); if(H.stream<=0) s=1;
  return min(min(top,bot*0.82f),s);
}
static inline float grainPack(vec3 p,const uniform HG &H,float base){
  if(base>H.gs*1.2f) return base-H.gs*0.62f;
  vec3 q=p/H.gs; float fx=floor(q.x),fy=floor(q.y),fz=floor(q.z); float best=1e9f;
  for(uniform int k=-1;k<=1;k++) for(uniform int j=-1;j<=1;j++) for(uniform int i=-1;i<=1;i++){ int ix=(int)fx+i,iy=(int)fy+j,iz=(int)fz+k; float a=h3i(ix,iy,iz),b=h3i(ix+31,iy,iz),e=h3i(ix,iy+57,iz);
    vec3 cc=v3(fx+i+0.5f+(a-0.5f)*0.62f,fy+j+0.5f+(b-0.5f)*0.62f,fz+k+0.5f+(e-0.5f)*0.62f); vec3 dd=q-cc; float r=0.44f+0.16f*b; float d=len(dd*v3(1,0.85f+0.3f*e,1))-r;
    if(d<best){ float sb=sandBase(cc*H.gs,H)/H.gs; if(sb<-0.05f) best=min(best,d); else best=min(best,d+0.6f+sb); } }
  return min(best*0.85f,1.2f)*H.gs;
}
static inline float rods(vec3 p){ float d=1e9f; for(uniform int k=0;k<4;k++){ uniform float a=k*PI/2+0.62f; float x=p.x-1.32f*cos(a),z=p.z-1.32f*sin(a); float r=0.046f+0.008f*sin(p.y*2.4f)*sin(p.y*2.4f)+0.034f*exp(-(abs(p.y)-0.95f)*(abs(p.y)-0.95f)*420)+0.022f*exp(-(abs(p.y)-1.06f)*(abs(p.y)-1.06f)*900); d=min(d,sqrt(x*x+z*z)-r); }
  float q=sqrt(p.x*p.x+p.z*p.z); float yy=abs(p.y)-2.17f; float cap=max(abs(yy)-0.07f,q-1.52f+0.04f*abs(yy)*10); float cap2=max(abs(abs(p.y)-2.06f)-0.05f,q-0.75f); return min(d,min(cap,cap2)*0.9f); }
static inline float hgOpaque(vec3 p,const uniform HG &H,uniform bool fine,int &mat){
  float r=rods(p); float b=sandBase(p,H); float s=b; if(fine&&H.macroG>0) s=grainPack(p,H,b);
  for(uniform int k=0;k<H.nfall;k++){ vec3 q=p-v3((hu(k*7+1)-0.5f)*H.neck*0.5f,H.fall[k],(hu(k*7+2)-0.5f)*H.neck*0.5f); uniform float rr=H.gs*(0.62f+0.35f*hu(k*7+3)); float d=len(q)-rr; if(d<rr*0.5f) d+=rr*0.16f*noise3(q*(3.2f/rr)+k*3.0f); s=min(s,d*0.8f); }
  mat=r<s?1:0; return min(r,s);
}
export void hourglass(uniform float acc[],const uniform Cam &c,const uniform HG &H,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rdz=camRay(c,x+0.5f,y+0.5f); float rl=len(rdz); vec3 rd=rdz/rl; uniform float pix=2*c.ty/c.H;
    vec3 bg=v3(0.020f,0.0135f,0.0065f)*(0.35f+1.5f*exp(-6*((float)x/c.W-0.86f)*((float)x/c.W-0.86f)-3*((float)y/c.H-0.55f)*((float)y/c.H-0.55f)));
    float t=0; int mat=-1; vec3 col=bg; float tg=1e9f; vec3 p;
    // glass, front and back walls
    float q0=ro.x*ro.x+ro.z*ro.z-1.7f*1.7f; float A=rd.x*rd.x+rd.z*rd.z,B=ro.x*rd.x+ro.z*rd.z; float disc=B*B-A*q0; float tz=disc>0?max((-B-sqrt(max(disc,0.0f)))/A,0.0f):1e9f; float tmax=disc>0?(-B+sqrt(max(disc,0.0f)))/A:-1;
    t=tz; bool hit=false; int m=0;
    if(disc>0) for(uniform int s=0;s<150;s++){ p=ro+rd*t; float d=hgOpaque(p,H,true,m); if(d<pix*t*0.55f){ hit=true; break; } t+=d*0.85f; if(t>tmax) break; }
    float to=hit?t:1e9f; 
    if(hit){ p=ro+rd*t; uniform float e0=0.0006f; float e=max(pix*t*0.8f,e0*0.5f); int mm; vec3 n=norm(v3(hgOpaque(p+v3(e,0,0),H,true,mm)-hgOpaque(p-v3(e,0,0),H,true,mm),hgOpaque(p+v3(0,e,0),H,true,mm)-hgOpaque(p-v3(0,e,0),H,true,mm),hgOpaque(p+v3(0,0,e),H,true,mm)-hgOpaque(p-v3(0,0,e),H,true,mm)));
      if(m==1){ vec3 r=reflectv(rd,n); float f=schl(max(-dot(rd,n),0.0f),1.5f); col=studio(r)*v3(1.0f,0.70f,0.32f)*(0.62f+0.38f*f)+v3(0.012f,0.007f,0.003f); }
      else { vec3 L1=norm(v3(-0.72f,0.62f,0.55f)),L2=norm(v3(0.95f,0.15f,-0.35f)); vec3 g=p/H.gs; g=v3(floor(g.x),floor(g.y),floor(g.z)); float r1=h3i((int)g.x,(int)g.y,(int)g.z),r2=h3i((int)g.x+5,(int)g.y,(int)g.z); 
        if(H.macroG<=0){ n=norm(n+(v3(r1,r2,h3i((int)g.x,(int)g.y+9,(int)g.z))-0.5f)*0.9f); }
        vec3 alb=mixv(v3(0.62f,0.37f,0.15f),v3(0.80f,0.58f,0.30f),r1); float b=sandBase(p,H); float ao=H.macroG>0? sat(0.35f+(b/H.gs+0.75f)*0.75f):0.8f+0.2f*r2;
        float d1=sat(dot(n,L1)*0.85f+0.15f),d2=sat(dot(n,L2)); vec3 hv=norm(L1-rd); float sp=pow(max(dot(n,hv),0.0f),60.0f)*(0.3f+1.2f*r2*r2);
        col=alb*(v3(2.3f,1.72f,1.05f)*d1+v3(1.1f,0.72f,0.36f)*d2*0.8f+v3(0.06f,0.055f,0.06f))*ao+v3(1.4f,1.1f,0.75f)*sp*ao; } }
    // front glass
    float gt=tz; bool gh=false; if(disc>0) for(uniform int s=0;s<90;s++){ vec3 q=ro+rd*gt; float rr=sqrt(q.x*q.x+q.z*q.z); float d=(rr-hgR(q.y,H.neck)); if(abs(q.y)>2.1f) d=max(d,0.03f+abs(q.y)-2.1f); if(d<0.0006f){ gh=abs(q.y)<2.08f; break; } gt+=max(d*0.55f,0.0004f); if(gt>tmax||gt>to) break; }
    if(gh){ vec3 q=ro+rd*gt; float e=0.004f; float sl=(hgR(q.y+e,H.neck)-hgR(q.y-e,H.neck))/(2*e); float rr=sqrt(q.x*q.x+q.z*q.z)+1e-6f; vec3 n=norm(v3(q.x/rr,-sl,q.z/rr)); float cs=max(-dot(rd,n),0.0f);
      if(H.portal>0.5f && q.y<-0.02f){ // the little world inside the lower bulb
        float s0=(0-(ro.x*0+ro.z))/rd.z; vec3 cp=ro+rd*s0; float ed=1-cs; float ux=(cp.x+dot(n,v3u(c.r))*0.16f*ed*ed-O.innerX)*O.innerS+0.5f, uy=0.5f-(cp.y+dot(n,v3u(c.u))*0.12f*ed*ed-O.innerY)*O.innerS*c.W/c.H;
        float gx=clamp(ux*c.W-0.5f,0.0f,c.W-1.01f),gy=clamp(uy*c.H-0.5f,0.0f,c.H-1.01f); int ix=(int)gx,iy=(int)gy; float ax=gx-ix,ay=gy-iy; int k=iy*c.W+ix; vec3 inr;
        #pragma ignore warning(perf)
        inr.x=mixf(mixf(O.inner[k],O.inner[k+1],ax),mixf(O.inner[k+c.W],O.inner[k+c.W+1],ax),ay);
        #pragma ignore warning(perf)
        inr.y=mixf(mixf(O.inner[np+k],O.inner[np+k+1],ax),mixf(O.inner[np+k+c.W],O.inner[np+k+c.W+1],ax),ay);
        #pragma ignore warning(perf)
        inr.z=mixf(mixf(O.inner[2*np+k],O.inner[2*np+k+1],ax),mixf(O.inner[2*np+k+c.W],O.inner[2*np+k+c.W+1],ax),ay);
        vec3 cc=inr*(0.92f*gpow(cs,0.45f)); if(!(hit&&m==0&&to<gt+2&&to>gt)) { if(!(hit&&to<gt)) col=cc; } 
      }
      float F=0.035f+0.96f*gpow(1-cs,4.2f); vec3 r=reflectv(rd,n); col=col*(1-F*0.9f)*mixf(0.55f,1.0f,ss(0.0f,0.35f,cs))+studio(r)*(F*0.95f+0.02f);
      // back wall reflection
      float bt=gt+0.02f; if(!hit||to>gt+0.3f){ for(uniform int s=0;s<60;s++){ vec3 w=ro+rd*bt; float r2=sqrt(w.x*w.x+w.z*w.z); float d=hgR(w.y,H.neck)-r2; if(d<0.0008f) break; bt+=max(d*0.6f,0.0006f); } 
        if(bt<to&&!(H.portal>0.5f&&q.y<0)){ vec3 w=ro+rd*bt; float s2=(hgR(w.y+e,H.neck)-hgR(w.y-e,H.neck))/(2*e); float r2=sqrt(w.x*w.x+w.z*w.z)+1e-6f; vec3 nb=norm(v3(-w.x/r2,s2,-w.z/r2)); float cb=max(-dot(rd,nb),0.0f); col=col+studio(reflectv(rd,nb))*((0.04f+0.9f*gpow(1-cb,4.5f))*0.45f); } } }
    put(acc,np,y*c.W+x,col*O.a,min(to,gh?gt+1.0f:1e9f)<1e8f?min(to,1e8f)<1e7f?to/rl:gt/rl:20.0f);
  }
}

// ---------- melt ----------
static inline float meltH(float x,float z,uniform float t,float &vein){
  float wx=x+1.15f*fbm2(x*0.55f+t*0.10f,z*0.55f-t*0.05f,3)*2, wz=z+1.15f*fbm2(x*0.55f+7.7f-t*0.07f,z*0.55f+3.1f,3)*2;
  float n=fbm2(wx*0.62f+t*0.05f,wz*0.62f+t*0.12f,4); float n2=fbm2(wx*1.3f+13,wz*1.3f-t*0.1f,3);
  vein=gpow(1-min(abs(n)*3.3f,1.0f),5)+0.55f*gpow(1-min(abs(n2-0.08f)*4.2f,1.0f),7); return n*0.35f+n2*0.12f;
}
export void melt(uniform float acc[],const uniform Cam &c,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rd=norm(camRay(c,x+0.5f+1.5f*sin(y*0.05f+O.t*9),y+0.5f)); vec3 col; float yy=(1-(y+0.5f)/c.H*2)*c.ty; vec3 hz=v3(0.52f,0.085f,0.020f);
    float up=max(rd.y,0.0f); vec3 sky=v3(0.075f,0.012f,0.010f)+hz*(exp(-up*7)*0.85f)+v3(0.5f,0.12f,0.03f)*exp(-up*24)*(0.7f+0.3f*sat(rd.x+0.6f));
    if(rd.y>-0.0015f) { col=sky; put(acc,np,y*c.W+x,col,60); }
    else{ float t=-ro.y/rd.y; vec3 p=ro+rd*t; float v; float h=meltH(p.x,p.z,O.t,v); for(uniform int k=0;k<2;k++){ t=-(ro.y-h*0.35f)/rd.y; p=ro+rd*t; h=meltH(p.x,p.z,O.t,v); }
      float e=0.02f+t*0.0015f,vv; float hx=meltH(p.x+e,p.z,O.t,vv)-h,hz2=meltH(p.x,p.z+e,O.t,vv)-h; vec3 n=norm(v3(-hx*0.8f,e,-hz2*0.8f)); vec3 r=reflectv(rd,n);
      float hot=sat(0.42f+h*1.35f); float far=ss(6.0f,40.0f,t); v=mixf(v,0.32f,far);
      col=mixv(v3(0.42f,0.026f,0.006f),v3(1.25f,0.17f,0.02f),hot)+v3(3.0f,1.15f,0.22f)*(v*(0.5f+0.8f*hot))+v3(2.6f,1.7f,0.7f)*gpow(v,3)*0.8f;
      float sp=gpow(sat(1-abs(r.y-0.28f)*3.5f),5)*(0.4f+0.6f*noise2(p.x*0.5f,p.z*0.3f)); col=col+v3(1.6f,0.75f,0.30f)*max(sp,0.0f)*0.5f*(1-far); 
      float f=1-exp(-t*0.035f); col=mixv(col,hz+v3(0.42f,0.10f,0.03f),f); put(acc,np,y*c.W+x,col*O.a,t); }
  }
}

// ---------- wafer ----------
static inline vec3 spectrum(float l){ // l in micrometres, soft visible spectrum
  vec3 c; float a=(l-0.605f)/0.055f,b=(l-0.540f)/0.045f,d=(l-0.455f)/0.034f,e=(l-0.42f)/0.02f; c.x=exp(-0.5f*a*a)+0.25f*exp(-0.5f*e*e); c.y=exp(-0.5f*b*b); c.z=exp(-0.5f*d*d)*1.15f; return c; }
export void wafer(uniform float acc[],const uniform Cam &c,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H; uniform float ca=cos(O.b),sa=sin(O.b);
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rd=norm(camRay(c,x+0.5f,y+0.5f)); vec3 col=v3(0.0025f,0.003f,0.0045f); float zz=10; float t=-ro.y/rd.y;
    if(t>0){ vec3 p=ro+rd*t; float r=sqrt(p.x*p.x+p.z*p.z); uniform float px=2*c.ty/c.H; 
      if(r<1.0f){ zz=t; float X=p.x*ca+p.z*sa,Z=-p.x*sa+p.z*ca; vec3 n=v3(0,1,0); float edge=ss(0.985f,0.998f,r); if(r>0.985f) n=norm(v3(p.x*1.2f,1-0.6f*edge,p.z*1.2f)); vec3 rr=reflectv(rd,n);
        float sheen=0.5f+0.5f*sin(atan2(p.x,p.z)*2+0.9f+O.t*0.7f); col=v3(0.105f,0.115f,0.130f)*(0.28f+1.0f*sheen*sheen)+v3(0.5f,0.52f,0.55f)*edge*(0.2f+sheen);
        uniform float dw=0.094f,dh=0.066f; float gx=X/dw,gz=Z/dh; int ix=(int)floor(gx),iz=(int)floor(gz); float fx=gx-ix,fz=gz-iz; float cx=(abs(ix+0.5f)+0.5f)*dw,cz=(abs(iz+0.5f)+0.5f)*dh; float rm=sqrt(cx*cx+cz*cz);
        float dd=sqrt(((ix+0.5f)*dw+0.35f)*((ix+0.5f)*dw+0.35f)+((iz+0.5f)*dh+0.3f)*((iz+0.5f)*dh+0.3f)); float on=(rm<0.965f)?sat((O.a-dd-0.10f*h2i(ix,iz))*14):0;
        if(on>0 && fx>0.028f&&fx<0.972f&&fz>0.036f&&fz<0.964f){
          // floorplan: nested blocks, each block is a diffraction grating with its own pitch and direction
          float bx=fx,bz=fz; int id=1; for(uniform int k=0;k<3;k++){ float h=h2i(id*17+k,3); float cut=0.32f+0.36f*h; if(k%2==0){ if(bx<cut){ bx=bx/cut; id=id*2; } else { bx=(bx-cut)/(1-cut); id=id*2+1; } } else { if(bz<cut){ bz=bz/cut; id=id*2; } else { bz=(bz-cut)/(1-cut); id=id*2+1; } } }
          float gap=min(min(bx,1-bx),min(bz,1-bz)); float ga=h1(id*91)>0.5f?1.0f:0.0f; vec3 gd=ga>0.5f?v3(ca,0,sa):v3(-sa,0,ca); float pitch=1.35f+1.5f*h1(id*37); vec3 sp=v3(0,0,0);
          for(uniform int l=0;l<3;l++){ uniform vec3 lp; if(l==0){lp.x=-1.6f;lp.y=1.7f;lp.z=-1.9f;} else if(l==1){lp.x=1.9f;lp.y=1.4f;lp.z=-0.6f;} else {lp.x=0.2f+0.9f*sin(O.t*0.9f);lp.y=2.2f;lp.z=1.6f;} vec3 L=v3(lp.x,lp.y,lp.z)-p; L=norm(L); vec3 hh=L-rd; float u=abs(dot(hh,gd))*pitch; float v=dot(hh,cross(gd,v3(0,1,0))); float fall=exp(-v*v*7.0f); for(uniform int m=1;m<4;m++) sp=sp+spectrum(u/m)*(fall*1.25f/m); }
          vec3 die=v3(0.014f,0.015f,0.021f)+sp*(0.40f+0.5f*h1(id*13))*ss(0.0f,0.05f,gap); float ln=0.8f+0.2f*step(0.5f,fract((ga>0.5f?bx:bz)*14)); col=mixv(col,die*ln,on); float fl=sat(1-abs(O.a-dd-0.10f*h2i(ix,iz))*9)*(1-ss(1.6f,1.8f,O.a)); col=col+v3(0.35f,0.5f,0.9f)*(fl*0.5f); }
      } }
    put(acc,np,y*c.W+x,col,zz);
  }
}

// ---------- chip city ----------
static inline float leaf(float x,float z,float &cx,float &cz){ float s=16; cx=floor(x/s);cz=floor(z/s); for(uniform int k=0;k<4;k++){ cx=floor(x/s); cz=floor(z/s); float h=h3i((int)cx,(int)cz,k+3); if(h<0.20f+0.13f*k) break; s*=0.5f; cx=floor(x/s); cz=floor(z/s);} return s; }
static inline float bldH(float cx,float cz,float s,float wx,uniform float grow){ float h=h3i((int)cx,(int)cz,(int)(s*8)+77); float dt=exp(-wx*wx*0.0012f); return (0.25f+gpow(h,2.2f)*(1.6f+s*1.15f))*(0.35f+2.1f*dt)*grow; }
export void city(uniform float acc[],const uniform Cam &c,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rd=norm(camRay(c,x+0.5f,y+0.5f)); if(abs(rd.x)<1e-5f) rd.x=1e-5f; if(abs(rd.z)<1e-5f) rd.z=1e-5f; if(abs(rd.y)<1e-5f) rd.y=-1e-5f; vec3 inv=1.0f/rd;
    uniform float top=48*O.b; float t=0.01f; if(ro.y>top) t=rd.y<0?(top-ro.y)*inv.y:1e9f; float th=1e9f; vec3 n=v3(0,1,0); float hcx=0,hcz=0,hs=1,hh=0; int kind=0; float glow=0;
    if(t<1e8f) for(uniform int k=0;k<130;k++){ vec3 p=ro+rd*(t+0.0008f); float cx,cz; float s=leaf(p.x,p.z,cx,cz); float x0=cx*s,z0=cz*s; float h=bldH(cx,cz,s,x0+s*0.5f,O.b); 
      float m=0.055f*s+0.07f; float mx0=(fract(x0/16)<0.001f)?1.0f:0.0f,mx1=(fract((x0+s)/16)<0.001f)?1.0f:0.0f; float ax=x0+m+mx0*0.75f,bx=x0+s-m-mx1*0.75f,az=z0+m,bz=z0+s-m; 
      float tx1=(ax-ro.x)*inv.x,tx2=(bx-ro.x)*inv.x,tz1=(az-ro.z)*inv.z,tz2=(bz-ro.z)*inv.z,ty2=(h-ro.y)*inv.y,ty1=(-1-ro.y)*inv.y; float nx=min(tx1,tx2),nz=min(tz1,tz2),ny=min(ty1,ty2); float ta=max(max(nx,nz),ny),tb=min(min(max(tx1,tx2),max(tz1,tz2)),max(ty1,ty2));
      if(ta<tb&&ta>t-0.01f&&bx>ax){ th=ta; hcx=cx;hcz=cz;hs=s;hh=h; kind=1; if(ta==ny) n=v3(0,1,0); else if(ta==nx) n=v3(rd.x>0?-1.0f:1.0f,0,0); else n=v3(0,0,rd.z>0?-1.0f:1.0f); break; }
      float ex=((rd.x>0?x0+s:x0)-ro.x)*inv.x,ez=((rd.z>0?z0+s:z0)-ro.z)*inv.z; float te=min(ex,ez); float tg=-ro.y*inv.y; if(tg>0&&tg<te){ th=tg; kind=2; n=v3(0,1,0); break; } t=max(te,t+0.001f); if(t>420) break; }
    vec3 fogc=v3(0.050f,0.022f,0.012f); vec3 sky=mixv(v3(0.085f,0.034f,0.015f),v3(0.003f,0.0028f,0.005f),ss(-0.02f,0.30f,rd.y)); vec3 col=sky; float z=300;
    if(kind>0){ vec3 p=ro+rd*th; z=th; uniform float px=2*c.ty/c.H; float ft=th*px; float id=h3i((int)hcx,(int)hcz,(int)(hs*4)); vec3 L=norm(v3(-0.75f,0.55f,-0.35f)); 
      vec3 base=mixv(v3(0.30f,0.135f,0.032f),v3(0.16f,0.085f,0.040f),id); if(id>0.86f) base=v3(0.105f,0.095f,0.105f);
      if(kind==1){ 
        if(n.y>0.5f){ float u=(id>0.5f?p.x:p.z)*7; float v=(id>0.5f?p.z:p.x)*1.3f; float aa=1-ss(0.02f,0.10f,ft); float ln=0.55f+0.45f*step(0.32f,fract(u+0.0f*v)); float ln2=step(0.06f,fract(v)); float pat=mixf(0.85f,ln*mixf(0.6f,1.0f,ln2),aa); col=base*(1.9f*max(L.y,0.0f)+0.25f)*pat; 
          float ex=min(min(p.x-hcx*hs,hcx*hs+hs-p.x),min(p.z-hcz*hs,hcz*hs+hs-p.z))-0.055f*hs-0.07f; col=col+v3(1.4f,0.62f,0.18f)*(exp(-ex*18)*0.22f); }
        else { float w=abs(n.x)>0.5f?p.z:p.x; float fu=w*8.0f,fv=p.y*7.0f; int iu=(int)floor(fu),iv=(int)floor(fv); float lit=h3i(iu,iv,(int)(hcx*7+hcz*13)); float win=step(0.22f,fract(fu))*step(0.34f,fract(fv)); float on=lit>0.60f?1.0f:0.0f; float tw=h3i(iu,iv,99); float aa=1-ss(0.05f,0.28f,ft); vec3 wc=tw>0.80f?v3(0.55f,0.75f,1.6f):v3(1.9f,1.02f,0.40f); 
          float sun=sat(dot(n,L)); col=base*(1.5f*sun+0.10f+0.30f*exp(-p.y*0.6f)); vec3 e=wc*mixf(0.10f,win*on*0.80f,aa)*(0.30f+0.8f*tw)*ss(0.25f,0.6f,hh)*(1-0.75f*ss(0.35f,0.95f,-rd.y)); col=col+e; col=col+v3(0.9f,0.38f,0.10f)*(exp(-p.y*1.6f)*0.32f); } }
      else { float a=min(fract(p.x*2.0f),fract(-p.x*2.0f)),b=min(fract(p.z*2.0f),fract(-p.z*2.0f)); float lw=0.045f+ft; float lx=1-ss(lw*0.5f,lw,a*0.5f),lz=1-ss(lw*0.5f,lw,b*0.5f); float px1=fract(p.z*0.06f-O.t*(0.9f+h2i((int)floor(p.x*2),5))+h2i((int)floor(p.x*2),9)),px2=fract(p.x*0.06f+O.t*0.8f+h2i((int)floor(p.z*2),7)); float dim=min(1.0f,0.05f/lw*1.2f);
        col=v3(0.022f,0.012f,0.008f)+v3(1.5f,0.66f,0.20f)*((lx+lz)*0.20f*dim); col=col+v3(1.6f,1.7f,2.9f)*((lx*gpow(1-px1,14)+lz*gpow(1-px2,14))*2.6f*dim); float av=abs(p.x/16-floor(p.x/16+0.5f))*16; col=col+v3(1.7f,0.95f,0.42f)*(exp(-av*3.0f)*0.16f); }
      col=mixv(col,fogc,1-exp(-th*O.cc)); }
    put(acc,np,y*c.W+x,col*O.d,z);
  }
}

// ---------- quartz lattice ----------
export void atoms(uniform float acc[],const uniform Cam &c,const uniform float at[],uniform int na,const uniform float bd[],uniform int nb,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rdz=camRay(c,x+0.5f,y+0.5f); float rl=len(rdz); vec3 rd=rdz/rl; float best=1e9f; int id=-1; vec3 n=v3(0,1,0); float halo=0,haloO=0;
    for(uniform int k=0;k<na;k++){ uniform vec3 q={at[4*k],at[4*k+1],at[4*k+2]}; vec3 oc=v3(ro.x-q.x,ro.y-q.y,ro.z-q.z); uniform float r=at[4*k+3]; float b=dot(oc,rd); float q2=dot(oc,oc)-b*b; float dd=r*r-q2; if(dd>0){ float t=-b-sqrt(dd); if(t>0&&t<best){ best=t; id=k; n=(oc+rd*t)/r; } } float g=exp(-q2*22)*0.05f; if(r>0.15f) halo+=g; else haloO+=g; }
    for(uniform int k=0;k<nb;k++){ uniform vec3 a={bd[6*k],bd[6*k+1],bd[6*k+2]}, e={bd[6*k+3],bd[6*k+4],bd[6*k+5]}; vec3 ba=v3(e.x-a.x,e.y-a.y,e.z-a.z), oa=v3(ro.x-a.x,ro.y-a.y,ro.z-a.z); float bb=dot(ba,ba),bdv=dot(ba,rd),bo=dot(ba,oa),rdo=dot(rd,oa),oo=dot(oa,oa); uniform float r=0.032f; float A=bb-bdv*bdv,B=bb*rdo-bo*bdv,C=bb*oo-bo*bo-r*r*bb; float h=B*B-A*C; if(h>0){ float t=(-B-sqrt(h))/A; float yy=bo+t*bdv; if(yy>0&&yy<bb&&t>0&&t<best){ best=t; id=1000; n=(oa+rd*t-ba*(yy/bb))/r; } } }
    vec3 col=v3(0.012f,0.0075f,0.005f)*(1.5f-abs((float)x/c.W-0.5f)*1.6f)+v3(1.0f,0.55f,0.2f)*halo*0.55f+v3(1.0f,0.25f,0.12f)*haloO*0.8f;
    if(id>=0){ vec3 alb=id==1000?v3(0.55f,0.50f,0.44f):v3(0.85f,0.20f,0.085f); if(id<1000){ 
        #pragma ignore warning(perf)
        float r=at[4*id+3]; if(r>0.15f) alb=v3(0.92f,0.60f,0.20f); }
      float d1=sat(dot(n,norm(v3(-0.6f,0.7f,0.5f)))),rim=gpow(1-max(-dot(n,rd),0.0f),3); vec3 r=reflectv(rd,n); col=alb*(v3(1.9f,1.6f,1.25f)*d1+v3(0.10f,0.09f,0.10f))+studio(r)*(0.05f+0.6f*rim)+alb*rim*0.7f; col=mixv(col,v3(0.02f,0.012f,0.008f),1-exp(-max(best-3.0f,0.0f)*0.11f)); }
    put(acc,np,y*c.W+x,col,best<1e8f?best/rl:14);
  }
}

// ---------- splash crown ----------
static inline float crown(vec3 p,uniform float t){ // t 0..1
  float q=sqrt(p.x*p.x+p.z*p.z),a=atan2(p.z,p.x); uniform float R=0.35f+0.72f*sqrt(t), Hc=1.05f*sin(min(t*1.25f,1.0f)*PI*0.80f+0.12f);
  float lob=0.5f+0.5f*cos(a*17+0.8f*sin(a*3)+1.0f); float spike=gpow(lob,3)*(0.7f+0.5f*sin(a*5+2)); float top=Hc*(0.52f+0.62f*spike*ss(0.05f,0.4f,t)); 
  float lean=R+0.30f*p.y*p.y*(0.6f+t)+0.10f*p.y; float th=0.020f+0.05f*exp(-p.y*6)+0.030f*ss(top-0.13f,top-0.02f,p.y); float wa=(abs(q-lean)-th)*0.55f, wb=(p.y-top)*0.15f; float wall=max(wa,wb)+0.25f*max(0.012f-abs(wa-wb),0.0f);
  float pool=p.y-0.035f*sin(q*13-t*20)*exp(-abs(q-R*1.25f)*2.2f)*ss(0.0f,0.3f,q); float k=0.13f; float h=max(k-abs(wall-pool),0.0f)/k; float d=min(wall,pool)-h*h*k*0.25f;
  for(uniform int i=0;i<13;i++){ uniform float an=(i+0.5f)/13*2*PI+0.25f*hu(i*3)-0.5f, sp=0.8f+0.6f*hu(i*5+1); uniform float hh=Hc*0.98f+0.55f*t*sp-0.55f*t*t, rr=R+0.42f+0.34f*t*sp; vec3 o=p-v3(cos(an)*rr,hh,sin(an)*rr); uniform float sr=(0.030f+0.035f*hu(i*7+2))*min(1.0f,t*4); d=min(d,len(o)-sr); }
  uniform float jy=0.15f+1.55f*max(t-0.45f,0.0f); if(t>0.45f){ d=min(d,len(p-v3(0,jy,0))-0.085f); }
  return d;
}
export void splash(uniform float acc[],const uniform Cam &c,const uniform Opt &O,uniform int y0,uniform int y1){
  uniform int np=c.W*c.H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... c.W){
    vec3 ro=v3u(c.pos), rd=norm(camRay(c,x+0.5f,y+0.5f)); float t=rd.y<-0.01f?max((1.6f-ro.y)/rd.y,0.0f):0.0f; vec3 col=v3(0.010f,0.0075f,0.0075f)+v3(0.045f,0.022f,0.014f)*exp(-abs((float)x/c.W-0.12f)*7); float z=30; bool hit=false; vec3 p; 
    for(uniform int k=0;k<320;k++){ p=ro+rd*t; float d=crown(p,O.a); if(d<0.0008f*t){ hit=true; break; } t+=d*0.66f; if(t>26) break; }
    if(hit){ z=t; float e=0.0025f*t*0.5f; vec3 n=norm(v3(crown(p+v3(e,0,0),O.a)-crown(p-v3(e,0,0),O.a),crown(p+v3(0,e,0),O.a)-crown(p-v3(0,e,0),O.a),crown(p+v3(0,0,e),O.a)-crown(p-v3(0,0,e),O.a)));
      vec3 L=norm(v3(-0.75f,0.75f,-0.45f)); float sh=1,s=0.03f; for(uniform int k=0;k<26;k++){ float d=crown(p+L*s,O.a); sh=min(sh,0.5f+7*d/s*0.5f); s+=clamp(d,0.02f,0.2f); if(all(sh<0.02f)) break; } sh=ss(0,1,sh); float ao=sat(crown(p+n*0.12f,O.a)/0.12f)*0.6f+0.4f; float thk=sat(crown(p-n*0.10f,O.a)*-9);
      float d1=sat(dot(n,L)*0.8f+0.2f); vec3 alb=v3(0.88f,0.84f,0.78f); col=alb*(v3(1.75f,1.56f,1.30f)*(d1*(0.24f+0.76f*sh))+v3(0.25f,0.215f,0.20f)*ao+v3(0.95f,0.74f,0.56f)*((1-thk)*(0.30f+0.45f*sat(-dot(n,L))))); vec3 r=reflectv(rd,n); float F=schl(max(-dot(rd,n),0.0f),1.35f); col=col+studio(r)*F*0.6f; float q=sqrt(p.x*p.x+p.z*p.z); col=mixv(col,v3(0.010f,0.0075f,0.0075f),ss(3.0f,8.5f,q)); }
    put(acc,np,y*c.W+x,col,z);
  }
}
