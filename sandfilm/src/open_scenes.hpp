// Ray traced shots (opening, close-ups, ending).
#pragma once
#include "engine.hpp"
struct Studio{ std::vector<float>pl; std::vector<float>at,bd;
  Studio(){ // one irregular quartz grain, reused in three shots
    int n=21;for(int i=0;i<n;i++){float y=1-2*(i+.5f)/n,a=i*2.39996f+h1(i*9+4)*.7f,q=std::sqrt(1-y*y);V3 d=norm(V3(q*std::cos(a),y,q*std::sin(a))+V3(h1(i*3)-.5f,h1(i*3+1)-.5f,h1(i*3+2)-.5f)*.55f);float r=.80f+.20f*h1(i*5+11);if(std::fabs(d.y)>.8f)r*=1.08f;pl.insert(pl.end(),{d.x,d.y,d.z,r});}
    // beta-cristobalite SiO2 fragment
    std::vector<V3>si;const float a=1.9f;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)for(int z=-2;z<=2;z++){const float b[8][3]={{0,0,0},{0,.5,.5},{.5,0,.5},{.5,.5,0},{.25,.25,.25},{.25,.75,.75},{.75,.25,.75},{.75,.75,.25}};for(auto&q:b){V3 p((x+q[0])*a,(y+q[1])*a,(z+q[2])*a);if(len(p)<2.7f)si.push_back(p);}}
    for(auto&p:si)at.insert(at.end(),{p.x,p.y,p.z,.20f});for(size_t i=0;i<si.size();i++)for(size_t j=i+1;j<si.size();j++){float d=len(si[i]-si[j]);if(d<a*.45f){V3 m=(si[i]+si[j])*.5f+vnoise(si[i]*3.f+si[j])*.10f;at.insert(at.end(),{m.x,m.y,m.z,.115f});bd.insert(bd.end(),{si[i].x,si[i].y,si[i].z,m.x,m.y,m.z,m.x,m.y,m.z,si[j].x,si[j].y,si[j].z});}}
  }
  static Gem gem(V3 c,float r,V3 rot){Gem g;set3(g.c,c);g.rad=r;V3 X=rotX(rotY(rotZ(V3(1,0,0),rot.z),rot.y),rot.x),Y=rotX(rotY(rotZ(V3(0,1,0),rot.z),rot.y),rot.x),Z=rotX(rotY(rotZ(V3(0,0,1),rot.z),rot.y),rot.x);float m[9]={X.x,X.y,X.z,Y.x,Y.y,Y.z,Z.x,Z.y,Z.z};memcpy(g.m,m,36);return g;}
};
template<class C,class R>void studioFrame(Engine&e,const Look&L,float t,C camf,R r){e.puffs.clear();e.clearAcc();for(int k=0;k<e.K;k++){float tk=t+e.shutter*(k+.5f)/e.K;V3 j=jit(k,e.K);Cam c=e.cam(camf(tk),j.x,j.y);r(c,tk,k);}scale_planes(e.acc.data(),e.np*4,1.f/e.K);finish(e,L,true);}
inline Look studioLook(){Look L;L.sky.expo=1.15f;L.bloom=.13f;L.vig=.9f;L.grain=.030f;L.satu=1.08f;L.ap=0;return L;}

inline void sGrain(Engine&e,Studio&S,float t,float T,int mode){ // mode 0 opening, 1 cluster, 2 falling, 3 ending
  Look L=studioLook();float u=t/T;L.fade=1; Opt O{};O.t=t;O.a=1;O.b=30;
  if(mode==0){L.fade=ss(0,.55f,t);} if(mode==3){L.fade=ss(0,.35f,t)*(1-ss(T-.75f,T-.12f,t));}
  if(mode==1){L.ap=900;L.focus=mix(4.0f,3.3f,u);L.maxR=26;}
  std::vector<Gem>g; if(mode==1)for(int i=0;i<9;i++){float a=i*2.4f+t*.25f,r=1.7f+1.1f*h1(i*3);g.push_back(Studio::gem(V3(r*std::cos(a)*1.25f,r*std::sin(a)*.72f,-2.4f+3.8f*h1(i*7+2)),.17f+.2f*h1(i+50),V3(t*1.7f+i,t+i*2,i)));}
  auto cam=[&](float tt){CamPose p;float v=tt/T;p.fov=30;p.pos=V3(0,0,mode==0?mix(5.7f,4.9f,ss(0,1,v)):mode==1?mix(4.9f,4.2f,v):mode==2?6.2f:mix(5.6f,7.4f,v));p.at=V3(0,mode==0?-.16f:mode==3?-.42f:0,0);return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){auto gg=g;V3 pos(0,0,0);float rr=1,sp=mode==2?2.6f:mode==1?1.1f:.42f;if(mode==2){float q=sat((tk-T*.45f)/(T*.55f));pos.y=-3.2f*q*q;rr=.72f;}float o=mode==3?2.4f:mode==1?5.1f:mode==2?1.2f:.35f;gg.push_back(Studio::gem(pos,rr,V3(.35f+.1f*std::sin(tk+o),o+tk*sp,.2f+tk*sp*.3f)));rows(e.H,[&](int a,int b){crystal(e.acc.data(),c,gg.data(),gg.size(),S.pl.data(),S.pl.size()/4,O,a,b);});});
}
inline void sHourglass(Engine&e,float t,float T){ Look L=studioLook();L.sky.expo=1.25f;Opt O{};O.a=1;L.ap=0;
  auto cam=[&](float tt){CamPose p;float q=easeIO((tt-1.55f)/1.35f);float d=std::exp(mix(std::log(.62f),std::log(7.6f),q));p.fov=30;float a=.10f+.10f*tt;p.pos=V3(std::sin(a)*d,mix(.03f,.55f,q)+.02f*tt*(1-q),std::cos(a)*d);p.at=V3(0,mix(-.022f,-.05f,q),0);return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){HG H{};H.neck=.052f;H.topLvl=.98f;H.botLvl=-1.02f;H.gs=.0165f;H.macroG=1;H.t=tk;H.stream=.0075f*ss(1.5f,2.1f,tk);H.nfall=12;for(int i=0;i<12;i++){float per=1.9f,ph=std::fmod(tk+i*per/12+.09f*h1(i),per)-.25f;H.fall[i]=ph<0?-.012f:-.012f-.42f*ph*ph-.05f*ph;}rows(e.H,[&](int a,int b){hourglass(e.acc.data(),c,H,O,a,b);});});
}
inline void sMelt(Engine&e,float t,float T){ Look L=studioLook();L.sky.expo=1.0f;L.bloom=.20f;L.ap=160;L.focus=5;L.maxR=12;Opt O{};O.a=1;
  auto cam=[&](float tt){CamPose p;p.fov=52;p.pos=V3(.4f*tt,mix(1.05f,.86f,tt/T),-1.1f*tt);p.at=p.pos+V3(.05f,-.17f,-1);p.roll=.03f*std::sin(tt);return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){O.t=tk;rows(e.H,[&](int a,int b){melt(e.acc.data(),c,O,a,b);});});}
inline void sWafer(Engine&e,float t,float T,int mode){ Look L=studioLook();L.sky.expo=1.35f;L.bloom=.12f;Opt O{};L.ap=0;
  auto cam=[&](float tt){CamPose p;float v=tt/T;float a=mode?1.9f+.35f*v:.25f+.4f*v;float d=mode?mix(1.35f,1.05f,v):mix(3.1f,2.35f,easeIO(v));p.fov=34;p.pos=V3(std::sin(a)*d,mode?.62f:mix(1.05f,1.35f,v),std::cos(a)*d);p.at=V3(0,mode?-.05f:.02f,0);p.roll=mode?-.12f:0;return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){O.t=tk;O.a=mode?3:mix(0,2.0f,ss(.15f,1.45f,tk));O.b=.35f;rows(e.H,[&](int a,int b){wafer(e.acc.data(),c,O,a,b);});});}
inline void sCity(Engine&e,float t,float T,int mode){ Look L=studioLook();L.sky.expo=1.25f;L.bloom=.20f;Opt O{};O.b=1;O.d=1;
  auto cam=[&](float tt){CamPose p;p.fov=54;if(mode==0){float q=sat(tt/T);float k=easeIO(sat((q-.22f)/.78f));float y=std::exp(mix(std::log(92.f),std::log(4.2f),k))-2.2f*ss(0,.2f,q)*0;float z=-10-30*tt*mix(.12f,.8f,k);p.pos=V3(mix(6.f,0.f,ss(0,.7f,k)),y,z);float dn=mix(-60.f,-.06f,ss(.0f,.92f,k));p.at=p.pos+norm(V3(0,dn,-1));p.roll=.25f*(1-ss(0,.8f,k));}else{p.pos=V3(0,2.4f+.5f*tt,-130-46*tt);p.at=p.pos+V3(.10f*std::sin(tt*5),.10f,-1);p.roll=.10f*std::sin(tt*7);}return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){O.t=tk*1.4f;O.cc=.0026f+.010f*ss(60,4,c.pos[1]);rows(e.H,[&](int a,int b){city(e.acc.data(),c,O,a,b);});});}
inline void sAtoms(Engine&e,Studio&S,float t,float T){ Look L=studioLook();L.sky.expo=1.2f;L.bloom=.16f;L.ap=700;L.focus=4.4f;L.maxR=20;Opt O{};
  auto cam=[&](float tt){CamPose p;float a=.4f+.55f*tt,d=mix(3.6f,7.2f,easeO(tt/T));p.fov=38;p.pos=V3(std::sin(a)*d,1.1f+.4f*tt,std::cos(a)*d);p.at=V3(0,0,0);return p;};L.focus=mix(3.0f,5.9f,easeO(t/T));
  studioFrame(e,L,t,cam,[&](const Cam&c,float,int){rows(e.H,[&](int a,int b){atoms(e.acc.data(),c,S.at.data(),S.at.size()/4,S.bd.data(),S.bd.size()/6,O,a,b);});});}
inline void sSplash(Engine&e,float t,float T){ Look L=studioLook();L.sky.expo=1.1f;L.bloom=.08f;L.satu=1.0f;L.ap=420;L.focus=4.6f;L.maxR=16;Opt O{};
  auto cam=[&](float tt){CamPose p;float a=.3f+.16f*tt;p.fov=33;p.pos=V3(std::sin(a)*5,1.75f-.1f*tt,std::cos(a)*5);p.at=V3(0,.42f,0);return p;};
  studioFrame(e,L,t,cam,[&](const Cam&c,float tk,int){O.a=.06f+.80f*sat(tk/T);rows(e.H,[&](int a,int b){splash(e.acc.data(),c,O,a,b);});});}
