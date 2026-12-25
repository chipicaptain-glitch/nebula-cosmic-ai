// Signed distance shapes and grain sampling.
#pragma once
#include "engine.hpp"
inline float smin(float a,float b,float k){float h=std::max(k-std::fabs(a-b),0.f)/k;return std::min(a,b)-h*h*k*.25f;}
inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
inline float sdBox(V3 p,V3 b,float r=0){V3 q(std::fabs(p.x)-b.x+r,std::fabs(p.y)-b.y+r,std::fabs(p.z)-b.z+r);V3 m(std::max(q.x,0.f),std::max(q.y,0.f),std::max(q.z,0.f));return len(m)+std::min(std::max(q.x,std::max(q.y,q.z)),0.f)-r;}
inline float sdCyl(V3 p,float r,float h,float rd=0){float dx=std::hypot(p.x,p.z)-r+rd,dy=std::fabs(p.y)-h+rd;return std::min(std::max(dx,dy),0.f)+std::hypot(std::max(dx,0.f),std::max(dy,0.f))-rd;}
inline float sdCap(V3 p,V3 a,V3 b,float r){V3 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return len(pa-ba*h)-r;}
inline float sdCap2(V3 p,V3 a,V3 b,float r1,float r2){V3 pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return len(pa-ba*h)-mix(r1,r2,h);}
// cone: base radius r1 at y=0, top radius r2 at y=h
inline float sdCone(V3 p,float r1,float r2,float h){float q=std::hypot(p.x,p.z);float ny=(r1-r2),nx=h,l=std::hypot(nx,ny);float d=((q-r1)*nx+p.y*ny)/l;return std::max(d,std::max(-p.y,p.y-h));}
inline float sdEll(V3 p,V3 r){V3 a(p.x/r.x,p.y/r.y,p.z/r.z),b(p.x/(r.x*r.x),p.y/(r.y*r.y),p.z/(r.z*r.z));float k0=len(a),k1=len(b);return k1<1e-6f?-std::min(r.x,std::min(r.y,r.z)):k0*(k0-1)/k1;}
inline float sdTorus(V3 p,float R,float r){float q=std::hypot(p.x,p.y)-R;return std::hypot(q,p.z)-r;}

struct Tex{int w=0,h=0;float u=1;std::vector<float>d; // sdf in world units, positive inside; u = units per texel
  float at(float x,float y)const{float fx=x/u+w*.5f-.5f,fy=h*.5f-y/u-.5f;if(fx<0||fy<0||fx>=w-1||fy>=h-1)return -1;int ix=fx,iy=fy;float a=fx-ix,b=fy-iy;const float*p=&d[(size_t)iy*w+ix];return mix(mix(p[0],p[1],a),mix(p[w],p[w+1],a),b);}
  float W()const{return w*u;}float H()const{return h*u;}};
struct Pic{int w=0,h=0;std::vector<uint8_t>d;V3 at(float u,float v)const{int x=clampf(u*w,0,w-1),y=clampf(v*h,0,h-1);const uint8_t*p=&d[((size_t)y*w+x)*3];auto f=[](int c){return std::pow(c/255.f,2.2f);};return{f(p[0]),f(p[1]),f(p[2])};}};
extern std::string gAssets;
inline Tex loadTex(const std::string&n){Tex t;FILE*f=fopen((gAssets+"/"+n+".sdf").c_str(),"rb");if(!f){fprintf(stderr,"missing asset %s\n",n.c_str());exit(2);}fread(&t.w,4,1,f);fread(&t.h,4,1,f);fread(&t.u,4,1,f);t.d.resize((size_t)t.w*t.h);fread(t.d.data(),4,t.d.size(),f);fclose(f);return t;}
inline Pic loadPic(const std::string&n){Pic t;FILE*f=fopen((gAssets+"/"+n+".rgb").c_str(),"rb");if(!f){fprintf(stderr,"missing asset %s\n",n.c_str());exit(2);}fread(&t.w,4,1,f);fread(&t.h,4,1,f);t.d.resize((size_t)t.w*t.h*3);fread(t.d.data(),1,t.d.size(),f);fclose(f);return t;}

// Fill the zero set of f with N grains. mat(p,n) returns albedo. Order is random, so any prefix is a valid LOD.
template<class F,class M>Cloud sampleSDF(F f,V3 lo,V3 hi,size_t N,M mat,int res=110,float aoScale=.25f,u32 seed=1){
  V3 sz=hi-lo;float cs=std::max(sz.x,std::max(sz.y,sz.z))/res;int nx=std::ceil(sz.x/cs),ny=std::ceil(sz.y/cs),nz=std::ceil(sz.z/cs);std::vector<int>cells;
#pragma omp parallel
  {std::vector<int>l;
#pragma omp for schedule(dynamic,4) nowait
    for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){float d=f(lo+V3(i+.5f,j+.5f,k+.5f)*cs);if(std::fabs(d)<cs*.9f)l.push_back((k*ny+j)*nx+i);}
#pragma omp critical
    cells.insert(cells.end(),l.begin(),l.end());}
  std::sort(cells.begin(),cells.end());Cloud c;c.resize(N);if(cells.empty()){fprintf(stderr,"empty sdf\n");exit(3);}
#pragma omp parallel for schedule(dynamic,4096)
  for(size_t i=0;i<N;i++){u32 h=hashu((u32)i*2654435761u+seed*977);V3 p,n;for(int tr=0;tr<8;tr++){h=hashu(h+tr*131+7);int cc=cells[(size_t)(h1(h)*cells.size())%cells.size()];int x=cc%nx,y=(cc/nx)%ny,z=cc/nx/ny;p=lo+V3(x+h1(h+1),y+h1(h+2),z+h1(h+3))*cs;float d=0;const float e=cs*.12f;
      for(int it=0;it<4;it++){d=f(p);n=V3(f(p+V3(e,0,0))-f(p-V3(e,0,0)),f(p+V3(0,e,0))-f(p-V3(0,e,0)),f(p+V3(0,0,e))-f(p-V3(0,0,e)));float g=len(n)/(2*e);n=norm(n);p=p-n*(d/std::max(g,.35f));}
      if(std::fabs(f(p))<cs*.06f)break;}
    float ao=0;for(int s=1;s<=5;s++){float r=aoScale*s*.2f;ao+=sat(f(p+n*r)/r);}ao=.12f+.88f*ao/5;c.set(i,p);c.n[i]=packN(n);c.c[i]=packC(mat(p,n),ao);}
  return c;}
