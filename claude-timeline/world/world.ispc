// Two ray-marched places: a rock field on Mars with a rover, and the Golden Gate at any time of day.
struct V{float x,y,z;};
#define VF inline
VF V v3(float a,float b,float c){V r;r.x=a;r.y=b;r.z=c;return r;}
VF V operator+(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} VF V operator-(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
VF V operator*(V a,float s){return v3(a.x*s,a.y*s,a.z*s);} VF V operator*(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
VF float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} VF float len(V a){return sqrt(dot(a,a));} VF V norm(V a){return a*rcp(sqrt(dot(a,a)+1e-12f));}
VF V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} VF V mixv(V a,V b,float t){return a+(b-a)*t;}
VF float sat(float x){return clamp(x,0.f,1.f);} VF float ss(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);} VF float mixf(float a,float b,float t){return a+(b-a)*t;}
VF V load(const uniform float a[3]){return v3(a[0],a[1],a[2]);} VF V expv(V a){return v3(exp(a.x),exp(a.y),exp(a.z));}
VF unsigned int hs(unsigned int x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
VF float h2(int x,int y){return (float)(int)(hs((unsigned int)x*73856093U^(unsigned int)y*19349663U)&0xffffff)*(1.f/16777216.f);}
VF float vn(float x,float y){float fx=floor(x),fy=floor(y);int ix=(int)fx,iy=(int)fy;x-=fx;y-=fy;x=x*x*x*(x*(x*6-15)+10);y=y*y*y*(y*(y*6-15)+10);return mixf(mixf(h2(ix,iy),h2(ix+1,iy),x),mixf(h2(ix,iy+1),h2(ix+1,iy+1),x),y)*2-1;}
VF float fbm(float x,float y,uniform int o){float a=.5f,s=0;for(uniform int i=0;i<o;i++){s+=a*vn(x,y);float t=x*1.6f+y*1.2f+7.3f;y=y*1.6f-x*1.2f+3.1f;x=t;a*=.5f;}return s;}
VF float box(V p,V b){V q=v3(abs(p.x)-b.x,abs(p.y)-b.y,abs(p.z)-b.z);return len(v3(max(q.x,0.f),max(q.y,0.f),max(q.z,0.f)))+min(max(q.x,max(q.y,q.z)),0.f);}
VF float cap(V p,V a,V b,float r){V pa=p-a,ba=b-a;float h=sat(dot(pa,ba)/dot(ba,ba));return len(pa-ba*h)-r;}
struct View{float pos[3],r[3],u[3],f[3];float tx,ty;int W,H;float jx,jy;};
VF V ray(const uniform View&c,int x,int y){return norm(load(c.f)+load(c.r)*(((x+.5f+c.jx)/c.W*2-1)*c.tx)+load(c.u)*((1-(y+.5f+c.jy)/c.H*2)*c.ty));}

// ---- Mars --------------------------------------------------------------------------------------------------------
VF float step_(float x){return ss(.2f,.5f,x);}
struct Mars{float rover[3],fwd[3],up[3],right[3];float sun[3];float spin,done;int n;float cell;const float*rx;const float*rz;const float*rs;};
export uniform float path_x(uniform float z){return 34*sin(z*.0165f)+11*sin(z*.047f+1.1f);}
VF float px(float z){return 34*sin(z*.0165f)+11*sin(z*.047f+1.1f);}
VF float dpx(float z){return 34*.0165f*cos(z*.0165f)+11*.047f*cos(z*.047f+1.1f);}
static const uniform float CR[10][3]={{-95,70,34},{88,-20,26},{-70,-110,22},{60,120,40},{130,60,18},{-140,-30,28},{20,-170,30},{-30,190,26},{110,-130,20},{-60,20,9}};
VF float ground(const uniform Mars&m,float x,float z,float px_,bool rocks){
  float h=7*vn(x*.0075f,z*.0075f)+2.6f*vn(x*.021f+9,z*.021f)+.7f*vn(x*.07f,z*.07f+4);
  for(uniform int i=0;i<10;i++){float d=sqrt((x-CR[i][0])*(x-CR[i][0])+(z-CR[i][1])*(z-CR[i][1]))/CR[i][2];cif(d<1.9f){float b=d<1?-.13f*(1-d*d):0;b+=.045f*exp(-(d-1)*(d-1)*18);h+=b*CR[i][2];}}
  if(px_<2.f){float k=ss(-.05f,.35f,vn(x*.018f+31,z*.018f));float w=(x*.35f+z*.94f)*1.9f+2.2f*vn(x*.09f,z*.09f);float s=sin(w);h+=k*.15f*(1-abs(s))*(1-ss(.8f,2.f,px_));}
  if(px_<.5f)h+=.055f*vn(x*1.1f,z*1.1f)+.022f*vn(x*3.7f,z*3.7f);
  if(px_<.06f)h+=.007f*vn(x*13,z*13);
  if(rocks){int cx=(int)floor(x/m.cell)+m.n/2,cz=(int)floor(z/m.cell)+m.n/2;float fx=x/m.cell-floor(x/m.cell),fz=z/m.cell-floor(z/m.cell);int ox=fx<.5f?-1:0,oz=fz<.5f?-1:0;
    for(uniform int j=0;j<2;j++)for(uniform int i=0;i<2;i++){int a=cx+ox+i,b=cz+oz+j;cif(a>=0&&b>=0&&a<m.n&&b<m.n){int k=b*m.n+a;
#pragma ignore warning(perf)
      float s=m.rs[k];cif(s>0){
#pragma ignore warning(perf)
        float dx=(x-m.rx[k])/s,dz=(z-m.rz[k])/s;float q=k*1.7f;float t=dx*cos(q)+dz*sin(q);dz=(dz*cos(q)-dx*sin(q))*1.35f;dx=t;float r2=dx*dx+dz*dz+.22f*vn(dx*1.7f+q,dz*1.7f)+.07f*vn(dx*5+q,dz*5);cif(r2<1)h=max(h,h-.25f*s+s*(.55f+.4f*h2(k,3))*1.25f*sqrt(sqrt(1-max(r2,0.f)))*(1+.10f*vn(dx*4,dz*4+q)));}}}}
  float d=abs(x-px(z))*rsqrt(1+dpx(z)*dpx(z));if(z<m.done){float w=abs(d-1.2f);if(w<.24f)h-=.028f*(1-ss(.14f,.24f,w))*(.75f+.25f*sin(z*42));}
  return h;}
export uniform float ground_at(const uniform Mars&m,uniform float x,uniform float z){return extract(ground(m,x,z,.02f,false),0);}
VF float rover(const uniform Mars&m,V w,float&id){V q=w-load(m.rover);V p=v3(dot(q,load(m.right)),dot(q,load(m.up)),dot(q,load(m.fwd)));
  float d=box(p-v3(0,.98f,-.1f),v3(.72f,.21f,1.05f))-.05f;id=0;float e;
  #define U(D,I) e=D;if(e<d){d=e;id=I;}
  U(box(p-v3(0,1.27f,-.12f),v3(.78f,.022f,1.12f)),1) V a=v3(abs(p.x),p.y,p.z);
  for(uniform int i=0;i<3;i++){V c=a-v3(1.14f,.27f,(i-1)*1.12f);float r=sqrt(c.y*c.y+c.z*c.z),an=atan2(c.z,c.y)+m.spin;float cy=max(r-.265f-.008f*sin(an*24),abs(c.x)-.18f);cy=max(cy,-max(r-.215f,.06f-c.x-.1f));U(cy,2) U(max(r-.07f,abs(c.x)-.15f),3)}
  U(cap(a,v3(.98f,.62f,1.12f),v3(.92f,.86f,.35f),.05f),3) U(cap(a,v3(.92f,.86f,.35f),v3(.98f,.60f,-.5f),.05f),3) U(cap(a,v3(.98f,.60f,-.5f),v3(1.0f,.52f,-1.12f),.045f),3) U(cap(a,v3(.98f,.60f,-.5f),v3(1.0f,.5f,0),.045f),3) U(cap(a,v3(1.0f,.27f,1.12f),v3(.98f,.62f,1.12f),.045f),3) U(cap(a,v3(1.0f,.27f,-1.12f),v3(1.0f,.52f,-1.12f),.045f),3) U(cap(a,v3(1.0f,.27f,0),v3(1.0f,.5f,0),.045f),3)
  U(cap(p,v3(.46f,1.25f,.78f),v3(.46f,2.0f,.78f),.055f),0) U(box(p-v3(.46f,2.13f,.80f),v3(.25f,.10f,.13f))-.03f,0) U(len(p-v3(.46f,2.13f,.95f))-.075f,2) U(len(p-v3(.30f,2.13f,.95f))-.035f,2) U(len(p-v3(.62f,2.13f,.95f))-.035f,2)
  V g=p-v3(0,1.08f,-1.42f);float ga=-.45f;V gg=v3(g.x,g.y*cos(ga)-g.z*sin(ga),g.y*sin(ga)+g.z*cos(ga));float gr=sqrt(gg.x*gg.x+gg.y*gg.y);U(max(gr-.17f-.07f*step_(cos(atan2(gg.y,gg.x)*8)),abs(gg.z)-.32f),4)
  U(cap(p,v3(-.45f,.95f,1.05f),v3(-.5f,1.02f,1.75f),.055f),0) U(cap(p,v3(-.5f,1.02f,1.75f),v3(.18f,.92f,1.62f),.05f),0) U(cap(p,v3(.18f,.92f,1.62f),v3(.2f,.70f,1.66f),.14f),3)
  V ha=p-v3(-.42f,1.42f,-.45f);U(max(max(abs(ha.x)*.866f+abs(ha.z)*.5f,abs(ha.z))-.22f,abs(ha.y)-.018f),1) U(cap(p,v3(-.42f,1.27f,-.45f),v3(-.42f,1.42f,-.45f),.035f),3)
  return d;}

VF V rgb(float a,float b,float c){return v3(a,b,c);}
VF V marsSky(V d,V sun){float y=max(d.y,0.f);V c=mixv(rgb(.58f,.35f,.235f),rgb(.27f,.165f,.125f),1-exp(-y*3.2f));float s=max(dot(d,sun),0.f);return c+rgb(.75f,.72f,.70f)*(.35f*pow(s,24)+6*pow(s,2500));}
export void mars_rows(const uniform View&c,const uniform Mars&m,uniform float acc[],uniform int y0,uniform int y1){V sun=load(m.sun),ro=load(c.pos);uniform float pix=2*c.ty/c.H;
  foreach(y=y0...y1,x=0...c.W){V rd=ray(c,x,y);float t=max(.05f,(ro.y-26)*rcp(max(-rd.y,.02f)));bool hit=false;float pt=t,ph=1e9f;
    if(rd.y<.12f)for(uniform int i=0;i<150;i++){V p=ro+rd*t;float h=p.y-ground(m,p.x,p.z,t*pix,t*pix<1.2f);if(h<.0012f*t){hit=true;break;}if(t>900)break;pt=t;ph=h;t+=max(h*.55f,(t>60?.004f:.0016f)*t);}if(!hit&&t<900&&ph<.03f*t){hit=true;}
    if(hit){float a=pt,b=t;for(uniform int i=0;i<5;i++){float q=.5f*(a+b);V p=ro+rd*q;if(p.y<ground(m,p.x,p.z,t*pix,t*pix<1.2f))b=q;else a=q;}t=b;}
    // rover
    V rc=load(m.rover)+v3(0,1.1f,0);V oc=ro-rc;float bq=dot(oc,rd),cq=dot(oc,oc)-2.6f*2.6f;float dq=bq*bq-cq;float id=-1;if(dq>0){float s=max(-bq-sqrt(dq),.05f),e=-bq+sqrt(dq);for(uniform int i=0;i<70;i++){float q;float d=rover(m,ro+rd*s,q);if(d<.0008f*s+.0006f){if(s<t||!hit){t=s;hit=true;id=q;}break;}s+=d*.85f;if(s>e||s>t)break;}}
    V col=marsSky(rd,sun);
    if(hit){V p=ro+rd*t,n;V al;float sh=1,spec=0;float ao=1;
      if(id>=0){float q;const uniform float e=.004f;n=norm(v3(rover(m,p+v3(e,0,0),q)-rover(m,p-v3(e,0,0),q),rover(m,p+v3(0,e,0),q)-rover(m,p-v3(0,e,0),q),rover(m,p+v3(0,0,e),q)-rover(m,p-v3(0,0,e),q)));
        al=id<.5f?rgb(.74f,.71f,.66f):id<1.5f?rgb(.50f,.47f,.43f):id<2.5f?rgb(.05f,.05f,.055f):id<3.5f?rgb(.22f,.21f,.20f):rgb(.62f,.60f,.58f);al=mixv(al,rgb(.45f,.25f,.13f),.22f*sat(n.y)+.12f);spec=.25f;ao=.45f+.55f*sat((p.y-load(m.rover).y)*.9f);}
      else{float e=max(.012f,.7f*t*pix);bool rk=t*pix<1.2f;float h0=ground(m,p.x,p.z,t*pix,rk);n=norm(v3(ground(m,p.x-e,p.z,t*pix,rk)-ground(m,p.x+e,p.z,t*pix,rk),2*e,ground(m,p.x,p.z-e,t*pix,rk)-ground(m,p.x,p.z+e,t*pix,rk)));
        float bare=ground(m,p.x,p.z,t*pix,false);float rock=ss(.015f,.06f,h0-bare);float v=vn(p.x*.03f,p.z*.03f),g=vn(p.x*7,p.z*7)*(1-ss(.02f,.2f,t*pix));al=mixv(rgb(.41f,.175f,.088f),rgb(.27f,.105f,.055f),sat(.5f+.8f*v))*(1+.13f*g);al=mixv(al,rgb(.20f,.125f,.095f)*(1+.25f*g),rock);
        float d=abs(p.x-px(p.z))*rsqrt(1+dpx(p.z)*dpx(p.z));if(p.z<m.done&&abs(d-1.2f)<.24f)al=al*.72f;V rd2=p-load(m.rover);float rr=sqrt(rd2.x*rd2.x+rd2.z*rd2.z);ao=.35f+.65f*ss(.3f,2.2f,rr);ao*=.55f+.45f*sat(n.y*n.y);}
      float nl=dot(n,sun);if(nl>0){float s=max(.03f,t*pix*1.5f);for(uniform int i=0;i<34;i++){V q=p+n*(.01f+t*pix)+sun*s;float h=q.y-ground(m,q.x,q.z,max(t*pix,.06f),t*pix<1.2f);sh=min(sh,16*h/s);if(sh<.01f||q.y>32)break;s+=clamp(h,.03f+t*pix,6.f);}
        V o2=p-rc;float b2=dot(o2,sun),c2=dot(o2,o2)-6.8f;if(b2*b2-c2>0&&(b2<0||c2<0)){float s2=max(.03f,-b2-sqrt(max(b2*b2-c2,0.f)));for(uniform int i=0;i<30;i++){float q;float d=rover(m,p+n*.012f+sun*s2,q);sh=min(sh,22*d/s2);if(sh<.01f)break;s2+=max(d*.9f,.02f);if(s2>-b2+3)break;}}sh=sat(sh);}
      V L=rgb(1.38f,1.16f,.98f)*(max(nl,0.f)*sh*2.1f)+rgb(.62f,.44f,.32f)*((.5f+.5f*n.y)*.62f*ao)+rgb(.42f,.22f,.12f)*((.5f-.5f*n.y)*.4f*ao);col=al*L;V hv=norm(sun-rd);col=col+rgb(1,.9f,.8f)*(spec*sh*pow(max(dot(n,hv),0.f),40)*2);
      float f=1-exp(-pow(t*.0024f,1.4f));f*=ss(.35f,-.25f,-abs(rd.y)*1.f+.0f)*0+1-ss(.25f,.75f,-rd.y);col=mixv(col,rgb(.56f,.335f,.225f),f*.92f);}
    uniform float*uniform A=acc;int k=(y*c.W+x)*3;
#pragma ignore warning(perf)
    A[k]+=col.x;
#pragma ignore warning(perf)
    A[k+1]+=col.y;
#pragma ignore warning(perf)
    A[k+2]+=col.z;}}

// ---- Golden Gate, in metres: x along the bridge, towers at +-640, water at y = 0 ------------------------------------
struct Bay{float sun[3],sunc[3],zen[3],hor[3],amb[3],fogc[3];float night,fog,time,cloud;};
VF float cableY(float ax){return ax<640?75+147*(ax/640)*(ax/640):222-152*sat((ax-640)/343)-26*sat((ax-640)/343)*(1-sat((ax-640)/343));}
VF float bridge(V p,float px_,float&id){float ax=abs(p.x),az=abs(p.z);float d=1e9f,e;id=0;
  // towers: legs step in above the deck, struts between them, crossed bracing below
  V t=v3(ax-640,p.y,az-13.7f);float s=p.y<67?1.25f:p.y<108?1.f:p.y<146?.88f:p.y<184?.76f:.66f;U(box(t-v3(0,113,0),v3(5.4f*s,114,3.7f*s)),0)
  V c=v3(ax-640,p.y,p.z);for(uniform int i=0;i<5;i++){uniform float ys[5]={222,184,146,108,64};uniform float hh[5]={4.5f,3.6f,3.8f,4.2f,4.5f};U(box(c-v3(0,ys[i]-2,0),v3(3.6f-.25f*(4-i)*.8f,hh[i],12)),0)}
  float yb=p.y-33;U(max(max(abs(abs(p.z)*1.0f-abs(yb)*.42f)*.92f-1.3f,abs(yb)-28),abs(ax-640)-2.6f),0)
  U(box(c-v3(0,2,0),v3(17,9,30))-3,2)
  U(box(v3(ax<983?0.f:ax-983,p.y-63.5f,p.z),v3(1e-3f,3.6f,13.4f)),1)
  float cy=cableY(ax);float sl=ax<640?147*2*ax/(640*640):.5f;e=(sqrt((p.y-cy)*(p.y-cy)*rcp(1+sl*sl)+(az-13.7f)*(az-13.7f))-max(.75f,px_*.45f));if(ax<983)U(e,0)
  if(ax<975&&p.y<cy+2){float q=(ax*(1/15.24f));q=(q-floor(q)-.5f)*15.24f;float r=sqrt(q*q+(az-13.7f)*(az-13.7f))-max(.13f,px_*.20f);U(max(max(r,p.y-cy),66-p.y),3)}
  return d*.92f;}
VF float hills(float x,float z){float a=ss(-930,-1500,x)*(120+150*vn(x*.0011f+3,z*.0011f)+60*vn(x*.004f,z*.004f)+14*vn(x*.017f,z*.017f));float b=ss(1050,1800,x)*(26+34*vn(x*.0014f,z*.0014f+5));float far=ss(3800,6500,sqrt(x*x+z*z))*ss(-3000,2500,z)*(80+190*(vn(x*.0004f,z*.0004f)+.35f*vn(x*.0015f,z*.0015f)));return max(max(a,b),far)-9;}
VF V baySky(const uniform Bay&b,V d,bool disc){V sun=load(b.sun);float y=max(d.y,0.f);V c=mixv(load(b.hor),load(b.zen),1-exp(-y*4.2f));float s=max(dot(d,sun),0.f);c=c+load(b.sunc)*(.10f*pow(s,6)+.35f*pow(s,60));if(disc)c=c+load(b.sunc)*(40*ss(.99985f,.99993f,s));
  if(d.y>.012f){float k=1/(d.y+.06f);float n=fbm(d.x*k*.9f+b.time*.10f,d.z*k*.9f+3,5);float m=ss(.02f,.42f,n+b.cloud)*ss(.012f,.12f,d.y);V cc=load(b.hor)*.75f+load(b.sunc)*(.10f+.55f*pow(s,3)*(1-m*.6f));c=mixv(c,cc,m*.72f);}
  return c;}
VF V shadeBridge(const uniform Bay&b,V p,V n,V rd,float id,float px_){V sun=load(b.sun);V al=id<.5f?v3(.60f,.105f,.045f):id<1.5f?v3(.44f,.085f,.04f):id<2.5f?v3(.36f,.34f,.31f):v3(.50f,.10f,.05f);
  if(id>.5f&&id<1.5f&&abs(n.y)<.5f){float u=p.x/7.6f;u=abs(u-floor(u)-.5f)*2;float v=(p.y-59.9f)/7.2f;float k=min(abs(v-u)*3.2f,min(v,1-v)*7);al=al*mixf(.28f,1.f,1-ss(.35f,.8f,k*rcp(1+px_*.5f)));} if(id>.5f&&id<1.5f&&n.y>.7f)al=v3(.10f,.10f,.105f);
  float sh=1,q;if(dot(n,sun)>0&&b.night<.95f){float s=3;for(uniform int i=0;i<18;i++){float d=bridge(p+n*.6f+sun*s,.5f,q);sh=min(sh,9*d/s);if(sh<.02f||s>260)break;s+=max(d,3.f);}}else sh=0;sh=sat(sh);
  V c=al*(load(b.sunc)*(max(dot(n,sun),0.f)*sh*1.25f)+load(b.amb)*(.62f+.38f*n.y));float up=p.y>67?exp(-(p.y-67)*.010f):.35f;c=c+al*v3(1.9f,1.05f,.50f)*(b.night*(.55f*up+(id>.5f&&id<1.5f?1.1f:0)));return c;}
VF bool trace(V ro,V rd,uniform int N,float tm,uniform float pix,float&t,float&id){
  // slab around the bridge first
  float a=(-45-ro.z)/rd.z,b=(45-ro.z)/rd.z;float n=min(a,b),f=max(a,b);a=(-20-ro.y)/rd.y;b=(232-ro.y)/rd.y;n=max(n,min(a,b));f=min(f,max(a,b));t=max(n,.5f);f=min(f,tm);if(n>f)return false;for(uniform int i=0;i<N;i++){float d=bridge(ro+rd*t,t*pix,id);if(d<.0007f*t*.5f+.02f)return true;t+=max(d,.03f);if(t>f)return false;}return false;}
export void bay_rows(const uniform View&c,const uniform Bay&b,uniform float acc[],uniform int y0,uniform int y1){V ro=load(c.pos),sun=load(b.sun);uniform float pix=2*c.ty/c.H;
  foreach(y=y0...y1,x=0...c.W){V rd=ray(c,x,y);float t=12000,id=0;V col;uniform int kind=0;float tw=rd.y<-.0005f?-ro.y/rd.y:1e9f;float th=1e9f;
    {float s=30;for(uniform int i=0;i<70;i++){V p=ro+rd*s;float h=p.y-hills(p.x,p.z);if(h<.002f*s){th=s;break;}s+=max(h*.7f,.004f*s);if(s>11000||(rd.y>0&&p.y>420))break;}}
    float tb,ib;bool hb=trace(ro,rd,120,min(tw,th),pix,tb,ib);
    if(hb){t=tb;V p=ro+rd*t;float q;float e=.06f+t*pix*.35f;V n=norm(v3(bridge(p+v3(e,0,0),t*pix,q)-bridge(p-v3(e,0,0),t*pix,q),bridge(p+v3(0,e,0),t*pix,q)-bridge(p-v3(0,e,0),t*pix,q),bridge(p+v3(0,0,e),t*pix,q)-bridge(p-v3(0,0,e),t*pix,q)));col=shadeBridge(b,p,n,rd,ib,t*pix);}
    else if(th<tw){t=th;V p=ro+rd*t;float e=max(2.f,t*pix);V n=norm(v3(hills(p.x-e,p.z)-hills(p.x+e,p.z),2*e,hills(p.x,p.z-e)-hills(p.x,p.z+e)));float g=vn(p.x*.03f,p.z*.03f)*.5f+vn(p.x*.11f,p.z*.11f)*.3f;V al=mixv(v3(.115f,.105f,.05f),v3(.055f,.070f,.032f),sat(.5f+g));col=al*(load(b.sunc)*max(dot(n,sun),0.f)*1.1f+load(b.amb)*(.6f+.4f*n.y));}
    else if(tw<11500){t=tw;V p=ro+rd*t;float a=1/(1+t*.0011f);float w1=fbm(p.x*.035f+b.time*.8f,p.z*.05f,3),w2=fbm(p.x*.035f+9,p.z*.05f+b.time*.7f,3);float w3=vn(p.x*.22f+b.time*2,p.z*.3f),w4=vn(p.x*.25f,p.z*.28f+b.time*2);float k=.16f*a;V n=norm(v3(k*w1+k*.35f*w3*a,1,k*w2+k*.35f*w4*a));V r=rd-n*(2*dot(rd,n));r.y=abs(r.y)+.002f;r=norm(r);float fr=.03f+.97f*pow(1-sat(-dot(rd,n)),5);V rc=baySky(b,r,false);float tr,ir;if(t<4000&&trace(p+v3(0,.4f,0),r,46,3000,pix*2,tr,ir)){V q=p+r*tr;rc=mixv(shadeBridge(b,q,v3(0,.2f,rd.z>0?-1.f:1.f),rd,ir,2.f),rc,.12f);}float sp=pow(max(dot(r,sun),0.f),180);col=mixv(v3(.012f,.040f,.045f)*(load(b.amb)+load(b.sunc)*.25f)*1.6f,rc,fr*.95f)+load(b.sunc)*(sp*2.2f);}
    else col=baySky(b,rd,true);
    // haze with distance, and a low bank of fog that drifts under the deck
    float hz=1-exp(-min(t,9000.f)*.00010f*(1+b.fog));if(t<11500||rd.y<.02f)col=mixv(col,load(b.hor)*.92f+load(b.sunc)*(.06f*pow(max(dot(rd,sun),0.f),4)),hz);
    float T=1;V F=v3(0,0,0);float tm=min(t,5200.f);if(b.fog>.02f){float s=40+60*h2(x*7+(int)(b.time*977),y*3);for(uniform int i=0;i<30;i++){if(s>tm)break;V p=ro+rd*s;float ds=s*.115f+20;float top=46+26*vn(p.x*.0024f-b.time*.30f,p.z*.0024f)+13*vn(p.x*.008f-b.time*.6f,p.z*.008f);float de=ss(top+14,top-26,p.y)*b.fog*(.35f+.65f*ss(-900,500,p.x));cif(de>.001f){float al=1-exp(-de*ds*.0042f);float lit=ss(top-34,top+8,p.y);F=F+(load(b.fogc)*(.62f+.5f*lit)+load(b.sunc)*(.16f*lit*pow(max(dot(rd,sun),0.f),3)))*(T*al);T*=1-al;}s+=ds;}}
    col=col*T+F;int k=(y*c.W+x)*3;
#pragma ignore warning(perf)
    acc[k]+=col.x;
#pragma ignore warning(perf)
    acc[k+1]+=col.y;
#pragma ignore warning(perf)
    acc[k+2]+=col.z;}}
