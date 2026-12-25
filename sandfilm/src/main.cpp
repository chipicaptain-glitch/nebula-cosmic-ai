#include "open_scenes.hpp"
#include "sdf.hpp"
std::string gAssets="assets";
#if __has_include("desert_scenes.hpp")
#include "desert_scenes.hpp"
#define HAVE_DESERT
#endif
struct Shot{float a,b;const char*name;std::function<void()>init;std::function<void(float t,float T)>draw;};
int main(int argc,char**argv){
  int W=1920,H=1080,K=4;float fps=30;std::string out="out",frames;bool pipe=false;double from=0,to=101;
  for(int i=1;i<argc;i++){std::string a=argv[i];auto nx=[&]{return std::string(argv[++i]);};if(a=="-w"){W=atoi(nx().c_str());H=W*9/16;}else if(a=="-k")K=atoi(nx().c_str());else if(a=="-o")out=nx();else if(a=="-A")gAssets=nx();else if(a=="-t")frames=nx();else if(a=="-r"){from=atof(nx().c_str());to=atof(nx().c_str());pipe=true;}}
  Engine e(W,H,K);Studio S;std::vector<Shot>shots;auto none=[]{};
  shots.push_back({0,3,"grain",none,[&](float t,float T){sGrain(e,S,t,T,0);}});
  shots.push_back({3,6,"hourglass",none,[&](float t,float T){sHourglass(e,t,T);}});
  shots.push_back({6,8.5f,"melt",none,[&](float t,float T){sMelt(e,t,T);}});
  shots.push_back({8.5f,10.5f,"wafer",none,[&](float t,float T){sWafer(e,t,T,0);}});
  shots.push_back({10.5f,14,"chipcity",none,[&](float t,float T){sCity(e,t,T,0);}});
  shots.push_back({14,14.5f,"street",none,[&](float t,float T){sCity(e,t,T,1);}});
  shots.push_back({14.5f,15.5f,"cluster",none,[&](float t,float T){sGrain(e,S,t,T,1);}});
  shots.push_back({15.5f,16.5f,"wafer2",none,[&](float t,float T){sWafer(e,t,T,1);}});
  shots.push_back({16.5f,17.5f,"fall",none,[&](float t,float T){sGrain(e,S,t,T,2);}});
  shots.push_back({58.5f,60,"atoms",none,[&](float t,float T){sAtoms(e,S,t,T);}});
  shots.push_back({60,61.5f,"splash",none,[&](float t,float T){sSplash(e,t,T);}});
  shots.push_back({98.5f,101,"end",none,[&](float t,float T){sGrain(e,S,t,T,3);}});
#ifdef HAVE_DESERT
  addDesert(e,shots);
#endif
  // fast moves take more time samples, otherwise the motion blur breaks up into separate ghosts
  static const struct{float a,b;int mul;}fast[]={{4.8f,5.8f,4},{11.2f,14.5f,4},{55.4f,57.1f,2},{70.1f,73.3f,4},{80,80.5f,2},{90.5f,92.5f,3}};
  int cur=-1;auto render=[&](int f){float t=(f+.001f)/fps;int s=-1;for(size_t i=0;i<shots.size();i++)if(t>=shots[i].a&&t<shots[i].b)s=i;e.frame=f;if(s<0){std::fill(e.out.begin(),e.out.end(),0);return;}if(s!=cur){shots[s].init();cur=s;}e.K=K;for(auto&q:fast)if(t>=q.a&&t<q.b)e.K=K*q.mul;double t0=omp_get_wtime();e.puffs.clear();shots[s].draw(t-shots[s].a,shots[s].b-shots[s].a);fprintf(stderr,"f%d %s %.2fs\n",f,shots[s].name,omp_get_wtime()-t0);};
  if(!frames.empty()){size_t p=0;while(p<frames.size()){size_t q=frames.find(',',p);if(q==std::string::npos)q=frames.size();float t=atof(frames.substr(p,q-p).c_str());p=q+1;render((int)std::lround(t*fps));char fn[512];snprintf(fn,512,"%s_%06.2f.ppm",out.c_str(),t);FILE*o=fopen(fn,"wb");fprintf(o,"P6\n%d %d\n255\n",W,H);fwrite(e.out.data(),1,e.out.size(),o);fclose(o);}}
  else if(pipe){int f0=std::lround(from*fps),f1=std::lround(to*fps);for(int f=f0;f<f1;f++){render(f);if(fwrite(e.out.data(),1,e.out.size(),stdout)!=e.out.size())return 4;}fflush(stdout);}
}
