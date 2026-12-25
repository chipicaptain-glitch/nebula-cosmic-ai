// world mars|bay -w W -h H -k samples (-r t0 t1 | -t a,b) [-s step] : raw rgb frames on stdout, one JSON line of camera data per frame on stderr
#include "world_ispc.h"
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <cstring>
#include <algorithm>
#include <omp.h>
using namespace ispc;
struct P{float x,y,z;};static P operator+(P a,P b){return{a.x+b.x,a.y+b.y,a.z+b.z};}static P operator-(P a,P b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static P operator*(P a,float s){return{a.x*s,a.y*s,a.z*s};}
static P crs(P a,P b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static P nrm(P a){float l=std::sqrt(a.x*a.x+a.y*a.y+a.z*a.z);return a*(1/l);}static void put(float*d,P p){d[0]=p.x;d[1]=p.y;d[2]=p.z;}
static float mix(float a,float b,float t){return a+(b-a)*t;}static P mix(P a,P b,float t){return a+(b-a)*t;}static float ss(float a,float b,float x){x=std::min(1.f,std::max(0.f,(x-a)/(b-a)));return x*x*(3-2*x);}static float smo(float x){x=std::min(1.f,std::max(0.f,x));return x*x*x*(x*(x*6-15)+10);}
static float h1(unsigned x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return (x&0xffffff)/16777216.f;}
static View look(P pos,P at,float fovx,float roll,int W,int H){View v{};P f=nrm(at-pos),r=nrm(crs(f,{0,1,0})),u=crs(r,f);P r2=r*std::cos(roll)+u*std::sin(roll);u=u*std::cos(roll)-r*std::sin(roll);put(v.pos,pos);put(v.r,r2);put(v.u,u);put(v.f,f);v.tx=std::tan(fovx*.5f*3.14159265f/180)*(W>H?.80f*W/H:1.f);v.ty=v.tx*H/W;v.W=W;v.H=H;return v;}
int main(int c,char**a){int W=1080,H=1080,K=4,step=1;float t0=0,t1=0;std::string scene=a[1],list;const float FPS=60;for(int i=2;i<c;i++){std::string s=a[i];if(s=="-w")W=atoi(a[++i]);if(s=="-h")H=atoi(a[++i]);if(s=="-k")K=atoi(a[++i]);if(s=="-s")step=atoi(a[++i]);if(s=="-t")list=a[++i];if(s=="-r"){t0=atof(a[++i]);t1=atof(a[++i]);}}
  std::vector<float>acc(W*H*3);std::vector<unsigned char>o(W*H*3);
  // rocks: many small, few large, none on the path
  Mars m{};const int N=128;std::vector<float>rx(N*N),rz(N*N),rs(N*N);m.n=N;m.cell=3.6f;for(int j=0;j<N;j++)for(int i=0;i<N;i++){int k=j*N+i;float x=(i-N/2+.5f+(h1(k*7+1)-.5f)*.7f)*m.cell,z=(j-N/2+.5f+(h1(k*7+2)-.5f)*.7f)*m.cell;float s=.14f+.95f*std::pow(h1(k*7+3),4.5f);float d=std::fabs(x-path_x(z));bool on=h1(k*7+4)<.62f&&d>1.9f+s*1.3f;rx[k]=x;rz[k]=z;rs[k]=on?s:0;}m.rx=rx.data();m.rz=rz.data();m.rs=rs.data();put(m.sun,nrm({-.62f,.46f,.36f}));
  // arc length along the path, 400 m of it
  std::vector<float>S,Z;{float s=0,z=-176;P q{path_x(z),0,z};while(s<=401){S.push_back(s);Z.push_back(z);z+=.05f;P n{path_x(z),0,z};s+=std::sqrt((n.x-q.x)*(n.x-q.x)+(n.z-q.z)*(n.z-q.z));q=n;}}auto zAt=[&](float s){size_t i=std::lower_bound(S.begin(),S.end(),s)-S.begin();return Z[std::min(i,Z.size()-1)];};auto G=[&](float x,float z){return ground_at(m,x,z);};
  if(scene=="mars"){m.done=-1e9f;fprintf(stderr,"{\"way\":[");for(int i=0;i<=40;i++){float z=zAt(i*10.f),x=path_x(z);fprintf(stderr,"%s[%.3f,%.3f,%.3f]",i?",":"",x,G(x,z)+.05f,z);}fprintf(stderr,"]}\n");}
  auto roverS=[&](float t){return 96+7.5f*t+9*ss(1.2f,2.7f,t);};
  auto mars=[&](float t,float jx,float jy){float s=roverS(t),z=zAt(s),x=path_x(z);float zf=zAt(s+1.1f),zb=zAt(s-1.1f);P f{path_x(zf),0,zf},b{path_x(zb),0,zb};float gl=0,gr=0;P d=nrm(f-b),r{-d.z,0,d.x};f.y=G(f.x,f.z);b.y=G(b.x,b.z);gl=G(x-r.x*1.1f,z-r.z*1.1f);gr=G(x+r.x*1.1f,z+r.z*1.1f);P fw=nrm(f-b),rt=nrm(P{r.x*2.2f,gr-gl,r.z*2.2f}),up=nrm(crs(fw,rt));if(up.y<0)up=up*-1;rt=nrm(crs(up,fw))*1;put(m.rover,{x,(f.y+b.y)*.5f+.01f,z});put(m.fwd,fw);put(m.up,up);put(m.right,rt);m.spin=s/.265f;m.done=z-1.0f;
    float k=smo((t-1.0f)/1.15f);float D=std::exp(mix(std::log(430.f),std::log(7.6f),k))*(1-.05f*t/2.7f),pitch=mix(1.50f,.235f,std::pow(k,1.6f)),yaw=mix(.10f,2.55f,smo((t-1.1f)/1.3f))+.10f*t;P c0{4,0,20},c1{x+fw.x*.2f,m.rover[1]+1.05f,z+fw.z*.2f};float q=1-std::pow(1-smo((t-.75f)/1.1f),3.f);P at=mix(c0,c1,q);float hd=std::atan2(fw.x,fw.z)*k;P dir{std::sin(yaw+hd)*std::cos(pitch),std::sin(pitch),std::cos(yaw+hd)*std::cos(pitch)};P pos=at+dir*D;pos.y=std::max(pos.y,G(pos.x,pos.z)+.5f);View v=look(pos,at,46,0,W,H);v.jx=jx;v.jy=jy;return v;};
  Bay b{};auto bay=[&](float t,float jx,float jy){ // dawn, noon, sunset, night
    struct Key{float t;P zen,hor,sunc,amb,fogc;float el,az,night,fog,cloud;};static const Key Q[]={
      {0,{.050f,.075f,.17f},{.62f,.30f,.22f},{1.5f,.62f,.28f},{.17f,.17f,.25f},{.52f,.36f,.36f},.03f,.62f,.35f,1.0f,.10f},{.38f,{.13f,.24f,.47f},{.86f,.62f,.45f},{2.6f,1.75f,1.05f},{.34f,.37f,.46f},{.92f,.76f,.66f},.20f,.85f,0,.9f,.08f},{.80f,{.10f,.27f,.62f},{.55f,.70f,.84f},{3.0f,2.75f,2.35f},{.45f,.55f,.70f},{.95f,.97f,1.0f},.95f,1.9f,0,.35f,.0f},
      {1.12f,{.10f,.13f,.34f},{1.0f,.46f,.20f},{3.0f,1.20f,.42f},{.34f,.27f,.32f},{.90f,.52f,.36f},.055f,2.42f,.1f,.45f,.14f},{1.36f,{.030f,.035f,.10f},{.30f,.13f,.15f},{.55f,.18f,.10f},{.10f,.09f,.15f},{.22f,.15f,.20f},-.02f,2.55f,.85f,.55f,.10f},{1.72f,{.006f,.009f,.026f},{.045f,.042f,.075f},{.05f,.06f,.09f},{.035f,.042f,.07f},{.075f,.07f,.10f},.5f,2.2f,1,.6f,.0f}};
    int i=0;while(i<4&&t>Q[i+1].t)i++;const Key&A=Q[i],&B=Q[i+1];float k=std::min(1.f,std::max(0.f,(t-A.t)/(B.t-A.t)));k=k*k*(3-2*k)*.5f+k*.5f;put(b.zen,mix(A.zen,B.zen,k));put(b.hor,mix(A.hor,B.hor,k));put(b.sunc,mix(A.sunc,B.sunc,k));put(b.amb,mix(A.amb,B.amb,k));put(b.fogc,mix(A.fogc,B.fogc,k));b.night=mix(A.night,B.night,k);b.fog=mix(A.fog,B.fog,k);b.cloud=mix(A.cloud,B.cloud,k);float el=mix(A.el,B.el,k),az=mix(A.az,B.az,k);put(b.sun,{std::sin(az)*std::cos(el),std::sin(el),std::cos(az)*std::cos(el)});b.time=t*3;
    float q=t/1.72f;P pos=mix({-1085,150,-262},{-1010,128,-300},q),at=mix({-330,104,40},{-300,106,30},q);View v=look(pos,at,52,0,W,H);v.jx=jx;v.jy=jy;return v;};
  const int K0=K;auto frame=[&](float t){K=scene=="mars"&&t>.95f&&t<2.25f?K0*5/2:K0;std::fill(acc.begin(),acc.end(),0.f);View v0{};for(int k=0;k<K;k++){float jx=std::fmod(.5f+k*.7548777f,1.f)-.5f,jy=std::fmod(.5f+k*.5698403f,1.f)-.5f,tk=t+.6f/FPS*(k+.5f)/K;View v=scene=="mars"?mars(tk,jx,jy):bay(tk,jx,jy);if(!k)v0=v;
#pragma omp parallel for schedule(dynamic,1)
      for(int y=0;y<H;y+=8){int e=std::min(H,y+8);if(scene=="mars")mars_rows(v,m,acc.data(),y,e);else bay_rows(v,b,acc.data(),y,e);}}
    float ex=(scene=="mars"?.92f:1.12f)/K;
#pragma omp parallel for
    for(int i=0;i<W*H*3;i++){float x=acc[i]*ex;x=x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f);x=std::pow(std::min(1.f,std::max(0.f,x)),1/2.2f);o[i]=(unsigned char)(x*255+.49f*(h1(i*3+7)));}
    fwrite(o.data(),1,o.size(),stdout);fprintf(stderr,"{\"t\":%.4f,\"pos\":[%.4f,%.4f,%.4f],\"r\":[%.6f,%.6f,%.6f],\"u\":[%.6f,%.6f,%.6f],\"f\":[%.6f,%.6f,%.6f],\"tx\":%.6f,\"s\":%.3f,\"night\":%.3f}\n",t,v0.pos[0],v0.pos[1],v0.pos[2],v0.r[0],v0.r[1],v0.r[2],v0.u[0],v0.u[1],v0.u[2],v0.f[0],v0.f[1],v0.f[2],v0.tx,roverS(t),b.night);};
  if(!list.empty()){char*p=strtok(&list[0],",");while(p){frame(atof(p));p=strtok(nullptr,",");}}else for(int f=(int)std::lround(t0*FPS);f<(int)std::lround(t1*FPS);f+=step)frame(f/FPS);}
