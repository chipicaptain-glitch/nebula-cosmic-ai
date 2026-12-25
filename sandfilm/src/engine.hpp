// Film engine: grain splatting, shadow map, terrain, smoke, post. CPU only.
#pragma once
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <algorithm>
#include <atomic>
#include <functional>
#include <string>
#include <vector>
#include <memory>
#include <omp.h>
#include "desert_ispc.h"
#include "post_ispc.h"
#include "optics_ispc.h"
using namespace ispc;
#define NLEV 4
typedef uint32_t u32; typedef uint64_t u64;
constexpr float kPi=3.14159265f;

struct V3{ float x=0,y=0,z=0; V3(){} V3(float a,float b,float c):x(a),y(b),z(c){} explicit V3(float a):x(a),y(a),z(a){} };
inline V3 operator+(V3 a,V3 b){return{a.x+b.x,a.y+b.y,a.z+b.z};} inline V3 operator-(V3 a,V3 b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
inline V3 operator*(V3 a,float s){return{a.x*s,a.y*s,a.z*s};} inline V3 operator*(float s,V3 a){return a*s;} inline V3 operator*(V3 a,V3 b){return{a.x*b.x,a.y*b.y,a.z*b.z};}
inline V3 operator/(V3 a,float s){return a*(1/s);} inline V3 operator-(V3 a){return{-a.x,-a.y,-a.z};} inline V3&operator+=(V3&a,V3 b){a=a+b;return a;}
inline float dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} inline float len(V3 a){return std::sqrt(dot(a,a));}
inline V3 norm(V3 a){return a*(1/std::sqrt(std::max(dot(a,a),1e-20f)));} inline V3 cross(V3 a,V3 b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;} inline float sat(float x){return clampf(x,0,1);}
inline float mix(float a,float b,float t){return a+(b-a)*t;} inline V3 mix(V3 a,V3 b,float t){return a+(b-a)*t;}
inline float ss(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
inline float easeIO(float t){t=sat(t);return t<.5f?4*t*t*t:1-std::pow(-2*t+2,3.f)/2;} inline float easeO(float t){t=sat(t);return 1-std::pow(1-t,3.f);} inline float easeO5(float t){t=sat(t);return 1-std::pow(1-t,5.f);} inline float easeI(float t){t=sat(t);return t*t*t;}
inline u32 hashu(u32 x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;} inline float h1(u32 x){return(hashu(x)&0xffffff)*(1.f/16777216.f);}
inline float h3i(int x,int y,int z){return h1((u32)x*73856093U^(u32)y*19349663U^(u32)z*83492791U);}
inline float noise3(V3 p){float fx=std::floor(p.x),fy=std::floor(p.y),fz=std::floor(p.z);int ix=fx,iy=fy,iz=fz;float x=p.x-fx,y=p.y-fy,z=p.z-fz;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
  float a=mix(mix(h3i(ix,iy,iz),h3i(ix+1,iy,iz),x),mix(h3i(ix,iy+1,iz),h3i(ix+1,iy+1,iz),x),y),b=mix(mix(h3i(ix,iy,iz+1),h3i(ix+1,iy,iz+1),x),mix(h3i(ix,iy+1,iz+1),h3i(ix+1,iy+1,iz+1),x),y);return mix(a,b,z)*2-1;}
inline V3 vnoise(V3 p){return{noise3(p),noise3(p+V3(31.4f,17.1f,5.2f)),noise3(p+V3(-11.7f,47.3f,23.9f))};}
inline V3 rotY(V3 p,float a){float c=std::cos(a),s=std::sin(a);return{p.x*c+p.z*s,p.y,-p.x*s+p.z*c};} inline V3 rotX(V3 p,float a){float c=std::cos(a),s=std::sin(a);return{p.x,p.y*c-p.z*s,p.y*s+p.z*c};} inline V3 rotZ(V3 p,float a){float c=std::cos(a),s=std::sin(a);return{p.x*c-p.y*s,p.x*s+p.y*c,p.z};}
inline u32 packN(V3 n,int emis=0){auto q=[](float v){return(u32)clampf(v*511.5f+511.5f+.5f,0,1023);};return q(n.x)|q(n.y)<<10|q(n.z)<<20|(u32)emis<<30;}
inline V3 unpackN(u32 n){return{(n&1023)/511.5f-1,((n>>10)&1023)/511.5f-1,((n>>20)&1023)/511.5f-1};}
inline u32 packC(V3 c,float ao){auto q=[](float v){return(u32)clampf(std::sqrt(std::max(v,0.f))*255+.5f,0,255);};return q(c.x)|q(c.y)<<8|q(c.z)<<16|(u32)clampf(ao*255+.5f,0,255)<<24;}
inline V3 unpackC(u32 c){float a=(c&255)/255.f,b=((c>>8)&255)/255.f,d=((c>>16)&255)/255.f;return{a*a,b*b,d*d};}
inline void set3(float*a,V3 v){a[0]=v.x;a[1]=v.y;a[2]=v.z;}
template<class F>void rows(int n,F f){const int B=16;
#pragma omp parallel for schedule(dynamic,1)
  for(int b=0;b<(n+B-1)/B;b++)f(b*B,std::min(n,b*B+B));}

struct Cloud{ std::vector<float>x,y,z;std::vector<u32>n,c; size_t size()const{return x.size();} void resize(size_t s){x.resize(s);y.resize(s);z.resize(s);n.resize(s);c.resize(s);} V3 p(size_t i)const{return{x[i],y[i],z[i]};} void set(size_t i,V3 q){x[i]=q.x;y[i]=q.y;z[i]=q.z;}
  void append(const Cloud&o){auto a=[](auto&d,auto&s){d.insert(d.end(),s.begin(),s.end());};a(x,o.x);a(y,o.y);a(z,o.z);a(n,o.n);a(c,o.c);} };
struct Puff{V3 p;float r,a;V3 col;};

struct Look{ Sky sky; V3 sand{.60f,.335f,.150f}; float rough=.55f,glint=.35f,bloom=.10f,vig=1,grain=.035f,satu=1.06f,focus=8,ap=0,maxR=14,fade=1,flash=0,aoR=.5f,aoStr=1; float soft=1.1f; int debug=0; };

struct CamPose{V3 pos,at;float fov=40;float roll=0;};
struct Engine{
  int W,H,K,np; std::vector<float>zt,z,acc,tmp,bl; std::unique_ptr<std::atomic<u64>[]>vis; std::vector<u32>gn,gc;std::vector<float>gx,gy,gr; size_t cap=0;
  std::vector<uint8_t>out; int S=3072;std::vector<float>sm; ShadowMap SM; std::vector<Puff>puffs; int frame=0; float dt=1/30.f, shutter=.55f/30.f;
  Engine(int w,int h,int k):W(w),H(h),K(k),np(w*h){zt.resize(np);z.resize(np);acc.resize(np*4);tmp.resize(np*4);bl.resize(np*4);vis.reset(new std::atomic<u64>[np]);out.resize(np*3);sm.resize(S*S);}
  void reserve(size_t n){if(n>cap){cap=n;gn.resize(n);gc.resize(n);gx.resize(n);gy.resize(n);gr.resize(n);}}
  Cam cam(const CamPose&p,float jx=0,float jy=0){Cam c;V3 f=norm(p.at-p.pos),r=norm(cross(f,V3(0,1,0)));V3 u=cross(r,f);if(p.roll!=0){float a=p.roll;V3 r2=r*std::cos(a)+u*std::sin(a);u=u*std::cos(a)-r*std::sin(a);r=r2;}set3(c.pos,p.pos);set3(c.r,r);set3(c.u,u);set3(c.f,f);c.ty=std::tan(p.fov*kPi/360);c.tx=c.ty*W/H;c.W=W;c.H=H;c.jx=jx;c.jy=jy;return c;}
  void clearAcc(){std::fill(acc.begin(),acc.end(),0.f);}
};
// Draw targets share one emit() signature so a scene describes its grains once.
struct CamSink{ Engine&e;Cam c;V3 pos,r,u,f;float foc;static constexpr bool shadow=false;
  CamSink(Engine&en,const Cam&cc):e(en),c(cc),pos(cc.pos[0],cc.pos[1],cc.pos[2]),r(cc.r[0],cc.r[1],cc.r[2]),u(cc.u[0],cc.u[1],cc.u[2]),f(cc.f[0],cc.f[1],cc.f[2]){foc=c.H/(2*c.ty);}
  inline void emit(u32 id,V3 p,u32 n,u32 col,float rad)const{ V3 d=p-pos;float zz=dot(d,f);if(zz<.03f)return;float iz=foc/zz;float X=dot(d,r)*iz+c.W*.5f,Y=c.H*.5f-dot(d,u)*iz;float pr=rad*iz;
    if(X<-pr-2||Y<-pr-2||X>c.W+pr+2||Y>c.H+pr+2)return; const float mn=.62f;if(pr<mn){float q=pr/mn;if(h1(id*7+13)>q*q)return;pr=mn;} if(pr>60)pr=60;
    float sx=X-c.jx-.5f,sy=Y-c.jy-.5f;int x0=std::max(0,(int)std::ceil(sx-pr)),x1=std::min(c.W-1,(int)std::floor(sx+pr)),y0=std::max(0,(int)std::ceil(sy-pr)),y1=std::min(c.H-1,(int)std::floor(sy+pr));
    if(x0>x1||y0>y1){ if(pr>.7f)return; x0=x1=(int)std::lround(sx);y0=y1=(int)std::lround(sy);if(x0<0||y0<0||x0>=c.W||y0>=c.H)return; }
    e.gn[id]=n;e.gc[id]=col;e.gx[id]=X;e.gy[id]=Y;e.gr[id]=pr; float ir2=1/(pr*pr);
// [on screen
  // every grain, every pixel it touches: nearest wins
  for (int y = y0; y <= y1; y++)
    for (int x = x0; x <= x1; x++) {
      float dx = x - sx, dy = y - sy;
      float q = (dx * dx + dy * dy) * ir2;
      if (q > 1.02f && pr > .7f) continue;
      float dome = std::sqrt(std::max(0.f, 1 - q));
      float dep = pr > 1.2f ? zz - rad * dome : zz;
      u32 db; std::memcpy(&db, &dep, 4);
      u64 v = (u64)db << 32 | id;
      auto &a = e.vis[(size_t)y * c.W + x];
      u64 o = a.load(std::memory_order_relaxed);
      while (v < o && !a.compare_exchange_weak(o, v)) {}
    }
// on screen]
  }
};
struct ShadowSink{ Engine&e;V3 r,u,l,c;float sc;int S;static constexpr bool shadow=true;
  ShadowSink(Engine&en):e(en){auto&m=e.SM;r={m.r[0],m.r[1],m.r[2]};u={m.u[0],m.u[1],m.u[2]};l={m.l[0],m.l[1],m.l[2]};c={m.c[0],m.c[1],m.c[2]};sc=m.scale;S=m.S;}
  inline void emit(u32 id,V3 p,u32,u32,float rad)const{V3 q=p-c;float X=dot(q,r)*sc+.5f*S,Y=dot(q,u)*sc+.5f*S,d=dot(q,l);float pr=rad*sc;if(pr<.5f){float k=pr*2;if(h1(id*5+3)>k*k)return;pr=.5f;}
    int x0=(int)std::floor(X-pr+.5f),x1=(int)std::floor(X+pr),y0=(int)std::floor(Y-pr+.5f),y1=(int)std::floor(Y+pr);if(x0<0||y0<0||x1>=S||y1>=S)return;if(x1<x0)x1=x0;if(y1<y0)y1=y0;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){auto&a=reinterpret_cast<std::atomic<float>&>(e.sm[(size_t)y*S+x]);float o=a.load(std::memory_order_relaxed);while(d>o&&!a.compare_exchange_weak(o,d,std::memory_order_relaxed));} }
};

struct Ground{ Terrain T;std::vector<float>h[NLEV],sh[NLEV],ao[NLEV],base0;DuneP d;bool flat=false;int N=2048;
  void bake(DuneP dp,const float ext[NLEV],const Sky&s,const Look&L,float cx=0,float cz=0){d=dp;d.ripR=ext[1];T.N=N;T.nlev=NLEV;T.cx=cx;T.cz=cz;for(int l=0;l<NLEV;l++){h[l].resize(N*N);sh[l].resize(N*N);ao[l].resize(N*N);T.h[l]=h[l].data();T.sh[l]=sh[l].data();T.ao[l]=ao[l].data();T.ext[l]=ext[l];
      rows(N,[&](int a,int b){bake_dunes(h[l].data(),N,ext[l],cx,cz,d,l<2,a,b);});}
    base0=h[0];limits();light(s);mat(L);}
  // sculpt every clipmap level with f(x,z,h), then relight
  template<class F>void sculpt(F f,const Sky&s){for(int l=0;l<NLEV;l++){float e=T.ext[l];
#pragma omp parallel for schedule(dynamic,16)
      for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=T.cx+((i+.5f)/N*2-1)*e,z=T.cz+((j+.5f)/N*2-1)*e;h[l][j*N+i]=f(x,z,h[l][j*N+i]);}}
    base0=h[0];limits();light(s);}
  void limits(){T.ymin=1e9;T.ymax=-1e9;for(int l=0;l<NLEV;l++)for(float v:h[l]){T.ymin=std::min(T.ymin,v);T.ymax=std::max(T.ymax,v);}T.ymax+=.01f;}
  void light(const Sky&s,int only=-1){for(int l=0;l<NLEV;l++)if(only<0||l==only)rows(N,[&](int a,int b){bake_light(T,l,s.sunDir,a,b);});}
  void mat(const Look&L){set3(T.alb,L.sand);T.rough=L.rough;T.glint=L.glint;T.rippleN=0;}
  float at(float x,float z){return terrain_h(T,x,z);}
  template<class F>void imprint(F f){float e=T.ext[0];
#pragma omp parallel for schedule(dynamic,16)
    for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=T.cx+((i+.5f)/N*2-1)*e,z=T.cz+((j+.5f)/N*2-1)*e;h[0][j*N+i]=f(x,z,base0[j*N+i]);}}
};

inline void initShadow(Engine&e,const Sky&s,V3 c,float half,float soft){auto&m=e.SM;m.S=e.S;m.d=e.sm.data();V3 l(s.sunDir[0],s.sunDir[1],s.sunDir[2]);V3 r=norm(cross(l,V3(0,1,.001f))),u=cross(r,l);set3(m.r,r);set3(m.u,u);set3(m.l,l);set3(m.c,c);m.scale=e.S/(2*half);m.soft=soft;std::fill(e.sm.begin(),e.sm.end(),-1e9f);}

// Soft dust: camera facing gaussians at quarter resolution, sorted far to near.
inline void drawPuffs(Engine&e,const Cam&c){ if(e.puffs.empty())return;int w=e.W/4,h=e.H/4;std::vector<float>b(w*h*4,0.f);CamSink s(e,c);
  struct Q{float z,x,y,r,a;V3 c;};std::vector<Q>q;q.reserve(e.puffs.size());for(auto&p:e.puffs){V3 d=p.p-s.pos;float zz=dot(d,s.f);if(zz<.2f)continue;float iz=s.foc/zz/4;float a=p.a*ss(.2f,1.2f,zz/std::max(p.r,.1f));q.push_back({zz,dot(d,s.r)*iz+w*.5f,h*.5f-dot(d,s.u)*iz,p.r*iz,a,p.col});}
  std::sort(q.begin(),q.end(),[](const Q&a,const Q&b){return a.z>b.z;});
#pragma omp parallel for schedule(dynamic,1)
  for(int band=0;band<h;band+=15)for(auto&p:q){float R=p.r*1.0f;int y0=std::max(band,(int)(p.y-R)),y1=std::min(std::min(h,band+15)-1,(int)(p.y+R)),x0=std::max(0,(int)(p.x-R)),x1=std::min(w-1,(int)(p.x+R));float ir=1/std::max(R,.5f);
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float dx=(x+.5f-p.x)*ir,dy=(y+.5f-p.y)*ir,r2=dx*dx+dy*dy;if(r2>=1)continue;float zb=e.acc[3*(size_t)e.np+(size_t)(y*4+2)*e.W+x*4+2];float a=p.a*(1-r2)*(1-r2)*sat((zb-p.z)/(p.r*4/s.foc*p.z*.6f+.01f)+.15f);if(a<=.0005f)continue;float*o=&b[(y*w+x)*4];o[0]=o[0]*(1-a)+p.c.x*a;o[1]=o[1]*(1-a)+p.c.y*a;o[2]=o[2]*(1-a)+p.c.z*a;o[3]=o[3]*(1-a)+a;}}
#pragma omp parallel for
  for(int y=0;y<e.H;y++)for(int x=0;x<e.W;x++){float fx=clampf((x+.5f)/4-.5f,0,w-1.001f),fy=clampf((y+.5f)/4-.5f,0,h-1.001f);int ix=fx,iy=fy;float tx=fx-ix,ty=fy-iy;float v[4];for(int k=0;k<4;k++)v[k]=mix(mix(b[(iy*w+ix)*4+k],b[(iy*w+ix+1)*4+k],tx),mix(b[((iy+1)*w+ix)*4+k],b[((iy+1)*w+ix+1)*4+k],tx),ty);size_t i=(size_t)y*e.W+x;for(int k=0;k<3;k++)e.acc[k*(size_t)e.np+i]=e.acc[k*(size_t)e.np+i]*(1-v[3])+v[k];}
}
inline void finish(Engine&e,const Look&L,bool useDof){ int W=e.W,H=e.H;size_t np=e.np;float*src=e.acc.data();
  if(useDof&&L.ap>0){rows(H,[&](int a,int b){dof(e.acc.data(),e.tmp.data(),W,H,L.focus,L.ap*W/1920.f,L.maxR*W/1920.f,a,b);});src=e.tmp.data();}
  // bloom pyramid
  const int LV=7;static std::vector<std::vector<float>>py(LV+1);int w[LV+1],h[LV+1];w[0]=W;h[0]=H;for(int l=1;l<=LV;l++){w[l]=std::max(2,w[l-1]/2);h[l]=std::max(2,h[l-1]/2);py[l].resize((size_t)w[l]*h[l]*3);}
  for(int l=1;l<=LV;l++)for(int k=0;k<3;k++){const float*s=l==1?src+k*np:py[l-1].data()+(size_t)k*w[l-1]*h[l-1];float*d=py[l].data()+(size_t)k*w[l]*h[l];rows(h[l],[&](int a,int b){down2(s,w[l-1],h[l-1],d,a,b);});}
  for(int l=LV;l>=1;l--)for(int k=0;k<3;k++){float*d=l==1?e.bl.data()+k*np:py[l-1].data()+(size_t)k*w[l-1]*h[l-1];rows(h[l-1],[&](int a,int b){up_add(py[l].data()+(size_t)k*w[l]*h[l],w[l],h[l],d,w[l-1],h[l-1],l==1?1.f:.58f,l==1?0.f:.42f,a,b);});}
  rows(H,[&](int a,int b){tonemap(src,e.bl.data(),W,H,e.out.data(),L.sky.expo,L.bloom,L.vig,L.grain,e.frame*7+1,L.fade,L.satu,L.flash,a,b);});
}
inline const float kJ[8][2]={{-.25f,-.25f},{.25f,.25f},{.25f,-.25f},{-.25f,.25f},{0,0},{.4f,0},{0,.4f},{-.4f,.1f}};
// sub-pixel offset of time sample k: the table up to 8 samples, a low-discrepancy sequence beyond that
inline V3 jit(int k,int K){if(K<=8)return V3(kJ[k][0],kJ[k][1],0);float a=(k+.5f)*.7548777f,b=(k+.5f)*.5698403f;return V3(.7f*(a-std::floor(a)-.5f),.7f*(b-std::floor(b)-.5f),0);}
// One desert frame. cam(t) gives the pose, draw(sink,t,k) emits grains.
template<class C,class D>void desertFrame(Engine&e,Ground&g,const Look&L,float t,C camf,D draw,V3 sc,float sh,size_t maxId,bool doPost=true){
  e.reserve(maxId+16);initShadow(e,L.sky,sc,sh,L.soft);{ShadowSink s(e);draw(s,t+e.shutter*.5f,0);}
  e.clearAcc();int K=e.K;Cam c0;
  for(int k=0;k<K;k++){float tk=t+e.shutter*(k+.5f)/K;V3 j=jit(k,K);Cam c=e.cam(camf(tk),j.x,j.y);if(k==0)c0=c;
#pragma omp parallel for
    for(int i=0;i<e.np;i++)e.vis[i].store(0x7f7fffffffffffffull,std::memory_order_relaxed);
    {CamSink s(e,c);draw(s,tk,k);}
    rows(e.H,[&](int a,int b){trace_terrain(g.T,c,e.zt.data(),a,b);});
    Frame F{};F.zt=e.zt.data();F.vis=(u64*)e.vis.get();F.z=e.z.data();F.accum=e.acc.data();F.gn=e.gn.data();F.gc=e.gc.data();F.gx=e.gx.data();F.gy=e.gy.data();F.gr=e.gr.data();F.seed=e.frame*16+k;F.aoR=L.aoR;F.aoStr=L.aoStr;F.debug=L.debug;F.subsurf=1;
    rows(e.H,[&](int a,int b){compose_z(F,c,a,b);});rows(e.H,[&](int a,int b){shade(F,c,L.sky,g.T,e.SM,a,b);});}
  scale_planes(e.acc.data(),e.np*4,1.f/K);drawPuffs(e,c0);if(doPost)finish(e,L,true);
}
