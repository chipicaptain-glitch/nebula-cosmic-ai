// Shots that happen in the desert. Each registers with a start and end time in seconds.
#pragma once
#include "shapes.hpp"
struct Shot;
const size_t N4M=4194304;
enum Pal{DUSK,DAY,VIOLET,NAVY,HAZE};
inline Look look(Pal p,V3 sun=V3(0,0,0)){Look L;Sky&s=L.sky;auto S=[&](V3 z,V3 h,V3 g,V3 d,V3 c,V3 a,V3 b){set3(s.zen,z);set3(s.hor,h);set3(s.glow,g);if(len(sun)>.1f)d=sun;set3(s.sunDir,norm(d));set3(s.sunCol,c);set3(s.amb,a);set3(s.bounce,b);};s.expo=1.0f;s.skyPow=.85f;s.glowPow=5;s.fog=.0032f;s.fogH=.02f;s.disc=.022f;s.discInt=0;s.stars=0;
  if(p==DUSK){S({.105f,.070f,.125f},{.60f,.315f,.20f},{.85f,.42f,.20f},{-.42f,.30f,-.86f},{3.1f,1.62f,.72f},{.17f,.115f,.155f},{.15f,.07f,.035f});s.discInt=5;s.fog=.0060f;}
  if(p==DAY){S({.012f,.042f,.175f},{.37f,.265f,.215f},{.35f,.22f,.13f},{.78f,.42f,.46f},{3.30f,1.98f,1.08f},{.105f,.125f,.225f},{.17f,.085f,.038f});s.skyPow=.62f;s.fog=.0022f;}
  if(p==VIOLET){S({.030f,.014f,.075f},{.62f,.235f,.125f},{.55f,.22f,.10f},{-.75f,.32f,.52f},{3.4f,1.70f,.72f},{.135f,.08f,.155f},{.17f,.07f,.032f});s.skyPow=.75f;s.fog=.0036f;s.stars=.25f;}
  if(p==NAVY){S({.0035f,.0055f,.024f},{.030f,.026f,.062f},{.08f,.05f,.05f},{.80f,.40f,.35f},{3.4f,2.05f,1.02f},{.055f,.06f,.13f},{.14f,.07f,.03f});s.stars=1.3f;s.fog=.0014f;}
  if(p==HAZE){S({.135f,.078f,.075f},{.46f,.225f,.115f},{1.0f,.46f,.19f},{-.38f,.24f,-.88f},{3.0f,1.50f,.62f},{.165f,.10f,.085f},{.13f,.058f,.026f});s.discInt=4;s.fog=.018f;s.fogH=.03f;}
  return L;}
inline DuneP dunes(float seed,float amp=7,float lam=46,float flatR=10,float flatW=70){DuneP d;d.seed=seed;d.amp=amp;d.lam=lam;d.ang=.5f;d.flatR=flatR;d.flatW=flatW;d.base=0;d.ripA=.017f;d.ripW=.19f;d.ripAng=.35f;d.nearAmp=1;return d;}
const float EXT[4]={9,40,220,1800}, EXTs[4]={5.5f,30,200,1800};

struct Xf{V3 t{0,0,0};float ry=0,s=1;V3 p(V3 q)const{return rotY(q*s,ry)+t;}V3 n(V3 q)const{return rotY(q,ry);}};
// draw a shape with a per grain animation: a(i,p,n,r) -> visible
template<class S,class A>void draw(S&s,const Shape&sh,u32 base,size_t cnt,const Xf&x,float rs,A a){const Cloud&c=sh.c;cnt=std::min(cnt,c.size());
#pragma omp parallel for schedule(static)
  for(size_t i=0;i<cnt;i++){V3 p=x.p(c.p(i)),n=x.n(unpackN(c.n[i]));float r=sh.r*x.s*rs;u32 col=c.c[i];if(!a(i,p,n,r,col))continue;s.emit(base+i,p,packN(n),col,r);}}
template<class S>void drawStatic(S&s,const Shape&sh,u32 base,size_t cnt,const Xf&x,float rs=1){draw(s,sh,base,cnt,x,rs,[](size_t,V3&,V3&,float&,u32&){return true;});}
// grains rise out of the ground and lock into place
inline bool assemble(size_t i,V3&p,V3&n,float&r,float prog,float spread=1.3f,float hmax=3){if(prog>=1)return true;float d=h1(i*11+3)*.45f+.35f*sat(p.y/hmax);float t=sat((prog*1.8f-d));if(t<=0)return false;if(t>=1)return true;float e=easeO(t);V3 a(p.x+(h1(i*3)-.5f)*2*spread,.02f+.3f*h1(i*7)*h1(i*9),p.z+(h1(i*5+1)-.5f)*2*spread);V3 q=mix(a,p,e);float w=std::sin(kPi*e)*.5f;q+=vnoise(p*1.3f+V3(0,t*2,0))*w*spread*.55f;q.y=std::max(q.y,.0f);p=q;n=norm(n+V3(h1(i)-.5f,h1(i+9)-.5f,h1(i+5)-.5f)*(2*(1-e)));return true;}
// wind takes the shape apart from the lee side: t seconds after the front reaches a grain
inline void blow(size_t i,V3&p,V3&n,float&r,float tau,V3 w,float turb=1){if(tau<=0)return;float g=.55f+.9f*h1(i*13+1);float q=tau*tau/(tau+.35f);V3 o=p;p+=w*(q*g*1.9f);V3 nn=vnoise(o*.9f+V3(tau*.8f,0,0))+vnoise(o*2.7f+V3(tau*1.7f,3,0))*.45f;p+=nn*(turb*q*.95f);p.y+=q*(.35f+.5f*h1(i*17))*turb*.6f;n=norm(n+V3(h1(i)-.5f,h1(i+9)-.5f,h1(i+5)-.5f)*std::min(tau*5,3.f));r*=1-.35f*sat(tau);if(p.y<.01f)p.y=.01f+.02f*h1(i);}
template<class S>void ambient(S&s,u32 base,size_t n,float t,V3 c,V3 half,V3 vel,V3 col,float rad,u32 seed=5){u32 pc=packC(col,1);
#pragma omp parallel for
  for(size_t i=0;i<n;i++){float a=h1(i*3+seed),b=h1(i*3+1+seed),d=h1(i*3+2+seed);float sp=.6f+.8f*h1(i*5+seed);auto wr=[](float u){return u-std::floor(u);};V3 p(c.x+(wr(a+vel.x*sp*t/(2*half.x))*2-1)*half.x,c.y+(wr(b+vel.y*sp*t/(2*half.y))*2-1)*half.y,c.z+(wr(d+vel.z*sp*t/(2*half.z))*2-1)*half.z);p+=vnoise(p*.5f+V3(0,t*.4f,0))*.25f;s.emit(base+i,p,packN(norm(V3(h1(i)-.5f,h1(i+3)-.1f,h1(i+7)-.5f))),pc,rad*(.6f+.8f*h1(i*9)));}}

struct DesertCtx{Engine&e;Ground g;Studio*st=nullptr;std::vector<Shape>s;std::vector<Tex>tx;Pic pic;std::vector<std::vector<float>>buf;
  Shape cas[6];std::vector<Xf>field;std::vector<int>fk;std::vector<float>innerImg;
  void bg(int n,float r0,float r1,u32 seed,float zmax=-3){field.clear();fk.clear();for(int i=0,tr=0;i<n&&tr<9000;tr++){float a=h1(seed+tr*3)*2*kPi,r=std::sqrt(mix(r0*r0,r1*r1,h1(seed+tr*3+1)));Xf x;x.t=V3(r*std::cos(a),0,r*std::sin(a));if(x.t.z>zmax)continue;x.s=.8f+.7f*h1(seed+tr*7);x.ry=h1(seed+tr*9)*6.28f;bool ok=true;for(auto&f:field)if(len(f.t-x.t)<(f.s+x.s)*1.15f)ok=false;if(!ok)continue;x.t.y=g.at(x.t.x,x.t.z)-.03f;field.push_back(x);fk.push_back(hashu(seed+tr)%6);i++;}}
  void castles(size_t N){for(int k=0;k<6;k++)if(cas[k].c.size()!=N)cas[k]=castleShape(makeCastle(k==0?2:k==1?3:4,40+k*7),N,96,k+9);}
  // instanced castles, grain count follows projected size
  template<class S>u32 drawField(S&s,u32 base,V3 eye,float dens,size_t mx){for(size_t k=0;k<field.size();k++){const Xf&x=field[k];float d=len(x.t-eye);size_t n=std::min<size_t>(mx,(size_t)(dens*x.s*x.s/(d*d)));const Shape&sh=cas[fk[k]];n=std::min(n,sh.c.size());Shape const&r=sh;float rs=std::sqrt(sh.c.size()/(float)std::max<size_t>(n,1));drawStatic(s,r,base,n,x,rs);base+=n;}return base;}
  size_t fieldCount(V3 eye,float dens,size_t mx){size_t t=0;for(auto&x:field){float d=len(x.t-eye);t+=std::min<size_t>(mx,(size_t)(dens*x.s*x.s/(d*d)));}return t;}
};
inline void puffRow(Engine&e,int n,float t,V3 c,V3 half,V3 vel,float r,float a,V3 col,u32 seed){for(int i=0;i<n;i++){auto w=[](float u){return u-std::floor(u);};float sp=.6f+.8f*h1(seed+i*5);float u=w(h1(seed+i*3)+vel.x*sp*t/(2*half.x));Puff p;p.p=V3(c.x+(u*2-1)*half.x,c.y+(h1(seed+i*3+1)*2-1)*half.y+.3f*std::sin(t+i),c.z+(w(h1(seed+i*3+2)+vel.z*t/(2*half.z))*2-1)*half.z);p.r=r*(.6f+.9f*h1(seed+i*7));p.a=a*ss(0,.15f,u)*ss(1,.85f,u)*(.5f+h1(seed+i*9));p.col=col*(.85f+.3f*h1(seed+i*11));e.puffs.push_back(p);}}

template<class V>void addDesert(Engine&e,V&shots){
  auto D=std::make_shared<DesertCtx>(DesertCtx{e});auto add=[&](float a,float b,const char*n,std::function<void()>i,std::function<void(float,float)>d){shots.push_back({a,b,n,i,d});};auto none=[]{};
  // ---------- words pressed into the sand ----------
  static Look Lw;static Tex hello,s101;
  auto wordsInit=[D](float seed){Lw=look(DUSK,V3(-.80f,.36f,-.50f));Lw.sand=V3(.66f,.325f,.155f);Lw.sky.discInt=0;Lw.sky.expo=1.02f;Lw.ap=60;Lw.focus=6.2f;Lw.maxR=9;Lw.glint=.6f;D->g.bake(dunes(seed,5,40,14,60),EXTs,Lw.sky,Lw);};
  // text relief: raised plate, dug edge, disturbed band of sand around it
  static auto press=[](const Tex&t,float s,float ang,float x,float z,float base,float k){V3 q=rotY(V3(x,0,z),-ang);float d=t.at(q.x/s,-q.z/s)*s;float nn=noise3(V3(x*7,0,z*7))*.011f+noise3(V3(x*23,5,z*23))*.005f;float hw=t.W()*s*.5f,hh=t.H()*s*.5f;float band=ss(1.18f,.55f,std::max(std::fabs(q.x)/hw,.0f)*.9f+.35f*(q.z*q.z)/(hh*hh)+.12f*noise3(V3(x*2,1,z*2)));float grit=((h3i(x*210,1,z*210)-.5f)*.0085f+noise3(V3(x*34,9,z*34))*.007f)*band;float dd=d+nn;float plate=.070f*ss(-.022f,.030f,dd);float trench=-.085f*std::exp(-(dd+.052f)*(dd+.052f)/(.046f*.046f))+.028f*std::exp(-(dd+.15f)*(dd+.15f)/(.05f*.05f));float flat=band*.55f;return mix(base,base*(1-flat)+.035f*flat+grit+(plate+trench)*band,k);};
  add(17.5f,21,"hello",[=]{hello=loadTex("hello");wordsInit(3);},[D,&e](float t,float T){auto&g=D->g;float k=ss(.10f,.35f,t);
    g.imprint([&](float x,float z,float b){float q=std::hypot(x,z*1.6f);float kk=k*ss(.0f,.9f,(t-.18f)*2.6f-q*.33f+.25f*noise3(V3(x*3,2,z*3))+.2f);float cr=.22f*std::exp(-q*q*1.4f)*(1-ss(.15f,.8f,t));return press(hello,1.12f,.045f,x,z,b,kk)-cr;});g.light(Lw.sky,0);
    auto cam=[&](float s){CamPose p;float v=s/T;p.fov=40;p.pos=V3(mix(.35f,-.25f,v),mix(3.9f,3.45f,easeO(v)),mix(5.0f,4.5f,easeO(v)));p.at=V3(0,0,-.05f);float sh=.05f*std::exp(-s*7);p.pos.y+=sh*std::sin(s*70);p.roll=.02f;return p;};
    size_t n=1600000;Look L=Lw;L.flash=.0f;desertFrame(e,g,L,t,cam,[&](auto&s,float tk,int){
#pragma omp parallel for schedule(static)
      for(size_t i=0;i<n;i++){float a=h1(i*3)*2*kPi,u=h1(i*3+1),w=h1(i*3+2);float vh=(.3f+6.8f*std::pow(u,1.5f)),vy=1.2f+5.6f*w*(1-.55f*u);float tt=tk+.02f+(h1(i*5)-.5f)*.01f;if(tt<=0)continue;float land=2*vy/9.8f;float drag=(1-std::exp(-1.5f*std::min(tt,land)))/1.5f;V3 p(std::cos(a)*vh*drag*1.25f,0,std::sin(a)*vh*drag*.75f);p+=vnoise(p*1.5f)*(.35f*std::min(tt,land));float y=vy*tt-4.9f*tt*tt;bool gnd=tt>=land;if(gnd&&h1(i*7+2)>.10f*ss(3.f,.0f,tt-land))continue;p.y=gnd?.010f+.0f:y+.01f;p.y+=std::max(0.f,g.base0[0]*0);float r=.0042f+.006f*std::pow(h1(i*9),4.f);s.emit(i,p,packN(norm(V3(h1(i)-.5f,h1(i+1),h1(i+2)-.5f))),packC(Lw.sand*(.75f+.5f*h1(i*4)),1),r);}
      (void)0;},V3(0,.6f,0),7,n);(void)L;});
  add(21,24,"dunes",[=]{Lw=look(DUSK,V3(-.20f,.215f,-.95f));Lw.sand=V3(.64f,.345f,.155f);Lw.sky.expo=1.18f;Lw.glint=.2f;DuneP d=dunes(17.3f,9.5f,58,0,6);d.nearAmp=2;d.ang=.95f;D->g.bake(d,EXT,Lw.sky,Lw);
      // two hero dunes: a long windward ramp, a knife edge crest that snakes away, a slip face at the angle of repose
      auto dune=[](float x,float z,float z0,float z1,float a,float k,float ph,float off,float H,float lw){float w=ss(z1,z1+26,z)*ss(z0,z0-16,z);float xc=off+a*std::sin(z*k+ph)+.9f*std::sin(z*k*3.1f+ph*2),hh=H*w*(.82f+.18f*std::sin(z*k*1.7f+1)),u=x-xc;float q=u<0?std::max(0.f,1+u/lw):std::max(0.f,1-u*.64f/std::max(hh,.01f));return u<0?hh*q*q*(1.6f-.6f*q):hh*q;};
      D->g.sculpt([&](float x,float z,float h){float a=dune(x,z,34,-74,11,.062f,.6f,3,8.6f,30),b=dune(x,z,-34,-190,20,.036f,2.1f,-34,12,44),c=dune(x,z,-20,-170,17,.040f,.2f,58,11,40);float m=std::max(a,std::max(b,c));float d2=h*.55f;return std::max(d2,m)+.35f*std::exp(-std::fabs(d2-m)*2.2f)*sat(m*2);},Lw.sky);},[D,&e](float t,float T){auto&g=D->g;float gy=g.at(2,16);
    auto cam=[&](float s){CamPose p;float v=s/T;p.fov=44;p.pos=V3(1.5f-1.8f*v,12.4f+.5f*v,26-2.8f*v);p.at=p.pos+V3(.03f-.02f*v,-.115f,-1);return p;};size_t n=700000;
    desertFrame(e,g,Lw,t,cam,[&](auto&s,float tk,int){
#pragma omp parallel for
      for(size_t i=0;i<n;i++){float x=-70+140*h1(i*3),z=12-110*std::pow(h1(i*3+1),1.4f);float u=h1(i*3+2)+tk*(.5f+.5f*h1(i));u-=std::floor(u);x+=u*7;float gust=noise3(V3(x*.05f-tk*.6f,0,z*.09f));if(gust<.12f)continue;float h=g.at(x-u*2,z);s.emit(i,V3(x,h+.05f+1.3f*u*h1(i*7)*h1(i*11),z),packN(V3(0,1,0)),packC(V3(.75f,.45f,.24f),1),.010f);}
    },V3(0,0,0),40,n);});
  add(24,27,"s101",[=]{s101=loadTex("s101");wordsInit(9);Lw.sky.sunDir[0]=.80f;Lw.sky.sunDir[2]=-.45f;V3 q=norm(V3(.80f,.36f,-.45f));set3(Lw.sky.sunDir,q);D->g.light(Lw.sky);},[D,&e](float t,float T){auto&g=D->g;
    g.imprint([&](float x,float z,float b){float kk=ss(0,.55f,(t-.05f)*3.6f-(x+3.6f)*.30f+.35f*noise3(V3(x*2,2,z*4)));return press(s101,.575f,.10f,x,z,b,kk);});g.light(Lw.sky,0);
    auto cam=[&](float s){CamPose p;float v=s/T;p.fov=42;p.pos=V3(mix(-.8f,.3f,v),mix(3.3f,3.1f,v),mix(5.2f,5.0f,v));p.at=V3(0,0,-.35f);p.roll=-.05f;return p;};size_t n=1500000;
    desertFrame(e,g,Lw,t,cam,[&](auto&s,float tk,int){
#pragma omp parallel for schedule(static)
      for(size_t i=0;i<n;i++){float x=-4.6f+9.2f*h1(i*3),z=(h1(i*3+1)+h1(i*3+4)-1)*1.5f-.0f*x;float fr=.05f+(x+3.9f)*.085f+.25f*h1(i*5);float tt=tk-fr;if(tt<-.5f)continue;float q=sat(1-(tt+.5f)/.62f);if(q<=0&&h1(i*7)>.05f)continue;V3 p(x-2.4f*q*q-1.2f*q,.012f+q*(.25f+1.3f*h1(i*9)*h1(i*13)),z+.6f*q*noise3(V3(x,z*2,tk)));s.emit(i,p,packN(norm(V3(h1(i)-.5f,h1(i+1),h1(i+2)-.5f))),packC(Lw.sand*(.75f+.5f*h1(i*4)),1),.0050f+.004f*h1(i*21)*h1(i*21));}
    },V3(0,.5f,0),7,n);});
  add(27,30,"forget",none,[D,&e](float t,float T){auto&g=D->g;
    g.imprint([&](float x,float z,float b){float kk=1-ss(0,.7f,t*2.3f-(x+3.2f)*.34f+.45f*noise3(V3(x*1.5f,2,z*3)));return press(s101,.575f,.10f,x,z,b,kk);});g.light(Lw.sky,0);
    auto cam=[&](float s){CamPose p;float v=s/T;p.fov=42;p.pos=V3(mix(.3f,.6f,v),mix(3.1f,2.7f,v),mix(5.0f,4.7f,v));p.at=V3(0,0,-.35f);p.roll=-.05f+.02f*v;return p;};size_t n=3400000;float I=ss(0,.9f,t);
    puffRow(e,130,t,V3(0,.32f,-.7f),V3(8,.35f,4),V3(8.5f,0,0),1.15f,.24f*I,V3(.92f,.43f,.165f),7);
    desertFrame(e,g,Lw,t,cam,[&](auto&s,float tk,int){
#pragma omp parallel for schedule(static)
      for(size_t i=0;i<n;i++){float tt=tk+(h1(i*19)-.5f)*.012f;float z=-5.5f+9.5f*h1(i*3+1);float sp=5+6*h1(i*5);float u=h1(i*3)*18+sp*tt;u-=18*std::floor(u/18);float x=u-9;float gst=noise3(V3(x*.22f-tt*2.2f,0,z*.75f+x*.10f))+.45f*noise3(V3(x*.5f-tt*4,3,z*2.4f));float den=ss(.42f-.62f*I,.62f,gst+.1f);if(h1(i*7)>den)continue;float h=h1(i*11);h=h*h*h;V3 p(x,.012f+h*(.35f+.9f*den),z+.10f*std::sin(x*2+tt*3+z));s.emit(i,p,packN(norm(V3(h1(i)-.5f,h1(i+1)*1.4f,h1(i+2)-.5f))),packC(Lw.sand*(.8f+.45f*h1(i*4)),1),.0052f);}
    },V3(0,.4f,0),7,n);});
  // ---------- the ones before ----------
  static Look Lc;auto stage=[D](Pal p,V3 sun,float seed){Lc=look(p,sun);Lc.sand=V3(.66f,.345f,.170f);Lc.aoR=.35f;DuneP d=dunes(seed,6,44,26,70);d.ripA=.034f;d.ripW=.42f;d.nearAmp=1.1f;D->g.bake(d,EXT,Lc.sky,Lc);};
  struct Hist{float a,b;const char*n;float dist,ay,az0,az1,cy;};
  static const Hist H[]={{30,32.5f,"eliza",5.2f,.62f,.20f,.42f,1.55f},{32.5f,34,"deepblue",6.9f,1.12f,-.50f,-.30f,2.5f},{34,35.25f,"alexnet",6.9f,.95f,-.52f,-.36f,1.8f},{35.25f,36.5f,"alphago",5.6f,.12f,.62f,.80f,3.0f},{36.5f,37.5f,"gpt3",7.4f,1.45f,.2f,.34f,1.7f},{37.5f,38.5f,"chatgpt",6.7f,1.0f,-.30f,-.16f,1.7f},{38.5f,39.5f,"opus5",6.2f,.88f,.25f,.40f,1.9f},{39.5f,40.25f,"gpt63",6.9f,1.05f,-.42f,-.30f,2.0f},{40.25f,41,"gemini4",7.6f,1.18f,.28f,.38f,2.1f}};
  for(int k=0;k<9;k++)add(H[k].a,H[k].b,H[k].n,[=]{if(k==0||D->field.empty()||Lc.sand.x!=.66f){stage(DAY,V3(.80f,.40f,.30f),21);D->castles(700000);D->bg(64,8,60,501,-5);}size_t N=2600000;D->s.resize(1);D->s[0]=k==0?castleShape(makeCastle(0,1),N,150):k==1?chessShape(N):k==2?alexShape(N):k==3?goShape(N):k==4?gptShape(N):k==5?bubbleShape(N):castleShape(makeCastle(k-5,1),N,170);},
    [=,&e](float t,float T){auto&g=D->g;const Hist&h=H[k];auto cam=[&](float s){CamPose p;float v=s/T;float a=mix(h.az0,h.az1,v),d=h.dist*(1.06f-.07f*v);p.fov=33;p.pos=V3(std::sin(a)*d,h.cy,std::cos(a)*d);p.at=V3(0,h.ay,0);return p;};Look L=Lc;L.ap=150;L.focus=h.dist*.98f;L.maxR=9;V3 eye=cam(0).pos;size_t fn=D->fieldCount(eye,3e7f,300000);float pr=k==0?.35f+t/.55f:.30f+t/.42f;Xf x;x.t.y=g.at(0,0)-.05f;
      desertFrame(e,g,L,t,cam,[&](auto&s,float tk,int){float q=pr+(tk-t);draw(s,D->s[0],0,2600000,x,1.f,[&](size_t i,V3&p,V3&n,float&r,u32&){return assemble(i,p,n,r,q,1.0f,2.4f);});D->drawField(s,2600000,eye,3e7f,300000);ambient(s,2600000+fn,7000,tk,V3(0,.5f,-1.5f),V3(5,.55f,3),V3(1.2f,.02f,.3f),cPale,.0035f);},V3(0,1,-4),13.f,2600000+fn+60000);});
  add(41,44,"field",[=]{stage(DAY,V3(.62f,.34f,.55f),21);Lc.sky.fog=.0085f;Lc.sky.expo=1.08f;set3(Lc.sky.hor,V3(.40f,.30f,.30f));D->castles(700000);D->field.clear();D->fk.clear();auto&g=D->g;const float st=3.3f;for(int j=0;j<62;j++)for(int i=-44;i<=44;i++){u32 h=hashu(i*7919+j*104729);Xf x;x.t=V3(i*st+(h1(h)-.5f)*1.5f+(j&1)*st*.5f,0,5-j*st+(h1(h+1)-.5f)*1.4f);x.s=.72f+.62f*h1(h+2);x.ry=h1(h+3)*6.28f;x.t.y=g.at(x.t.x,x.t.z)-.03f;D->field.push_back(x);D->fk.push_back(hashu(h+4)%6);}},
    [=,&e](float t,float T){auto&g=D->g;auto cam=[&](float s){CamPose p;float v=easeIO(.12f+.80f*s/T);p.fov=40;p.pos=V3(mix(-1,2.5f,v),mix(4.6f,24,v),mix(12.5f,20,v));p.at=p.pos+V3(.03f,mix(-.16f,-.50f,v),-1);return p;};V3 eye=cam(t).pos;float dens=3.6e7f;size_t fn=D->fieldCount(eye,dens,700000);desertFrame(e,g,Lc,t,cam,[&](auto&s,float,int){D->drawField(s,0,eye,dens,700000);},V3(0,1,-26),44,fn);});
  // ---------- blown away, then the vortex ----------
  add(44,47,"blown",[=]{stage(HAZE,V3(-.50f,.27f,-.82f),33);Lc.sky.expo=1.15f;Lc.sky.fog=.0085f;D->s.resize(2);D->s[0]=castleShape(makeCastle(3,1),N4M-900000,200);D->s[1]=castleShape(makeCastle(2,1),900000,150,4);D->field.clear();},
    [=,&e](float t,float T){auto&g=D->g;auto cam=[&](float s){CamPose p;float v=s/T;p.fov=36;p.pos=V3(mix(-.6f,.2f,v),1.0f,mix(13.6f,12.6f,v));p.at=V3(1.3f,2.0f,0);return p;};Xf a,b;a.t=V3(.2f,g.at(.2f,0)-.05f,0);a.s=1.85f;a.ry=.2f;b.t=V3(7.6f,g.at(7.6f,-6)-.05f,-6);b.s=1.7f;b.ry=-.4f;V3 w(5.2f,.9f,.4f);
      float bl=ss(.7f,1.6f,t);for(int i=0;i<150;i++){float ph=h1(i*3+1)*2.6f;float tt=t-.75f-ph*.62f;if(tt<=0)continue;Puff p;float q=tt*tt/(tt+.4f);p.p=V3(-1.5f+3.5f*h1(i*5)+w.x*q*1.7f,.4f+3.6f*h1(i*7)+q*1.5f,-2+3*h1(i*9));p.r=.7f+1.5f*tt;p.a=.30f*sat(tt*3)*bl;p.col=V3(.40f,.195f,.085f)*(.8f+.4f*h1(i));e.puffs.push_back(p);}
      desertFrame(e,g,Lc,t,cam,[&](auto&s,float tk,int){auto an=[&](float off){return [&,off](size_t i,V3&p,V3&n,float&r,u32&){float f=off+(4.2f-p.x)*.20f+.055f*(5-p.y)+.30f*noise3(p*.8f)+.24f*h1(i*3);float tau=tk+(h1(i*19)-.5f)*.010f-.55f-f;blow(i,p,n,r,tau,w,1.15f);return true;};};draw(s,D->s[0],0,N4M,a,1.f,an(0));draw(s,D->s[1],N4M-900000,N4M,b,1.f,an(1.2f));},V3(2,1.5f,0),10,N4M);});
  add(47,52,"vortex",[=]{stage(HAZE,V3(-.50f,.25f,-.82f),33);Lc.sky.expo=1.15f;Lc.sky.fog=.0085f;D->s.clear();},
    [=,&e](float t,float T){auto&g=D->g;Look L=Lc;float bk=1-ss(T-.30f,T-.05f,t);L.fade=bk;L.sky.discInt=4*(1-ss(3.2f,4.6f,t));L.sky.expo=1.15f*(1-.22f*ss(2,5,t));auto cam=[&](float s){CamPose p;float v=s/T;p.fov=mix(46,54,v);p.pos=V3(mix(-.8f,.6f,v),mix(1.1f,.8f,v),mix(15.5f,10.5f,easeIO(v)));p.at=V3(.4f,mix(3.0f,5.2f,ss(.1f,1,v)),0);p.roll=.05f*std::sin(s*1.3f);float sh=.02f*ss(1,4,s);p.pos.x+=sh*std::sin(s*37);p.pos.y+=sh*std::sin(s*43);return p;};
      float form=ss(0,2.0f,t),red=ss(1.0f,4.4f,t);auto rad=[&](float h,float f){return mix(3.4f+.05f*h,.42f+.030f*h*h+.15f*h,f);};
      for(int i=0;i<420;i++){float h=13*std::pow(h1(i*3),.8f);float om=2.6f/(.5f+rad(h,form)*.45f);float a=h1(i*3+1)*2*kPi+om*t+h*.35f;float r=rad(h,form)*(.65f+.5f*h1(i*5));Puff p;p.p=V3(std::cos(a)*r+.4f*std::sin(h*.5f+t),h+.1f,std::sin(a)*r);p.r=.55f+.35f*r;p.a=.13f*(.4f+.6f*form);V3 c=mix(V3(.34f,.155f,.065f),V3(.52f,.105f,.045f),red*h1(i*9));float lit=.65f+.55f*(-std::cos(a)*.5f+.5f*-std::sin(a));p.col=c*(.22f+.62f*lit);e.puffs.push_back(p);}
      for(int i=0;i<90;i++){float a=h1(i*3+7)*2*kPi+t*1.1f,r=.6f+3.8f*h1(i*3+8);Puff p;p.p=V3(std::cos(a)*r,.25f+.4f*h1(i),std::sin(a)*r);p.r=.9f+.6f*h1(i*5);p.a=.16f;p.col=V3(.42f,.20f,.085f);e.puffs.push_back(p);}
      u32 cs=packC(cSand*.8f,1),cr=packC(cCoral*.95f,1),cd=packC(cDark*4.f,1);desertFrame(e,g,L,t,cam,[&](auto&s,float tk,int){
#pragma omp parallel for schedule(static)
        for(size_t i=0;i<N4M;i++){float u=h1(i*3),h=13.5f*std::pow(u,1.15f)+.15f*h1(i*23);float tt=tk+(h1(i*19)-.5f)*.012f;float hh=h+(.5f+h1(i*7))*tt*.9f;hh=std::fmod(hh,13.6f);float ff=ss(0,1,(tt+.4f)/(1.6f+.8f*h1(i*29)));float R=rad(hh,ff);float g1=h1(i*5);float sh=.55f+.45f*std::sqrt(g1);if(h1(i*31)<.16f)sh=1.0f+1.1f*h1(i*37)*h1(i*37);float r=R*sh;float om=3.1f/(.45f+r*.42f);float a=h1(i*3+1)*2*kPi;{float bd=a*2-hh*1.1f;a+=.42f*std::sin(bd);}a+=om*tt+hh*.32f;r*=1+.13f*noise3(V3(hh*1.1f,a*1.2f,2));V3 p(std::cos(a)*r+.45f*std::sin(hh*.45f+tt)*ss(0,4,hh),hh,std::sin(a)*r);p+=vnoise(p*.8f+V3(0,-tt,0))*(.14f+.05f*r);if(p.y<.02f)p.y=.02f;V3 n=norm(V3(std::cos(a),.2f,std::sin(a))+V3(h1(i)-.5f,h1(i+9)-.5f,h1(i+5)-.5f)*.9f);u32 c=h1(i*41)<.12f+red*.66f?cr:(h1(i*43)<.12f?cd:cs);s.emit(i,p,packN(n),c,.0095f+.012f*std::pow(h1(i*47),6.f));}
      },V3(0,5,0),10,N4M);});
#include "desert_scenes2.hpp"
}
