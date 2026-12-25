// Camera and film response: depth of field, bloom, tone curve, grain.
#include "common.isph"
export void scale_planes(uniform float a[],uniform int n,uniform float s){ foreach(i=0 ... n) a[i]*=s; }
export void down2(const uniform float s[],uniform int W,uniform int H,uniform float d[],uniform int y0,uniform int y1){
  uniform int w=W/2; for(uniform int y=y0;y<y1;y++) foreach(x=0 ... w){ float a=0;
    #pragma ignore warning(perf)
    for(uniform int j=-1;j<3;j++) for(uniform int i=-1;i<3;i++){ uniform float wt=((i==0||i==1)?3:1)*((j==0||j==1)?3:1)/64.0f; a+=wt*s[clamp(2*y+j,0,H-1)*W+clamp(2*x+i,0,W-1)]; } d[y*w+x]=a; }
}
export void up_add(const uniform float s[],uniform int w,uniform int h,uniform float d[],uniform int W,uniform int H,uniform float k,uniform float keep,uniform int y0,uniform int y1){
  for(uniform int y=y0;y<y1;y++){ uniform float fy=(y+0.5f)*h/H-0.5f; uniform int iy=(uniform int)floor(fy); uniform float ty=fy-iy; uniform int a=clamp(iy,0,h-1)*w,b=clamp(iy+1,0,h-1)*w;
    foreach(x=0 ... W){ float fx=(x+0.5f)*w/W-0.5f; int ix=(int)floor(fx); float t=fx-ix; int i0=clamp(ix,0,w-1),i1=clamp(ix+1,0,w-1);
      #pragma ignore warning(perf)
      float v=mixf(mixf(s[a+i0],s[a+i1],t),mixf(s[b+i0],s[b+i1],t),ty); d[y*W+x]=d[y*W+x]*keep+v*k; } }
}
// gather blur with circle of confusion from depth; in: 4 planes (rgb,z)
export void dof(const uniform float s[],uniform float d[],uniform int W,uniform int H,uniform float focus,uniform float ap,uniform float maxR,uniform int y0,uniform int y1){
  uniform int np=W*H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... W){
    int i=y*W+x; float z=s[3*np+i]; float cc=min(abs(1/focus-1/max(z,0.01f))*ap,maxR); float r=s[i],g=s[np+i],b=s[2*np+i],w=1; float rot=h2i(x,y)*6.2831f;
    // foreground blur spreads over sharp background: search up to a neighbourhood radius
    float R=max(cc,1.0f); int qx=clamp((int)(x+cos(rot)*maxR*0.5f),0,W-1),qy=clamp((int)(y+sin(rot)*maxR*0.5f),0,H-1);
    #pragma ignore warning(perf)
    float zq=s[3*np+qy*W+qx]; if(zq<z) R=max(R,min(abs(1/focus-1/max(zq,0.01f))*ap,maxR));
    if(R>1.05f) for(uniform int k=1;k<44;k++){ float rr=sqrt(k/44.0f)*R, an=rot+k*2.39996f; int sx=clamp((int)(x+cos(an)*rr+0.5f),0,W-1),sy=clamp((int)(y+sin(an)*rr+0.5f),0,H-1); int j=sy*W+sx;
      #pragma ignore warning(perf)
      float zz=s[3*np+j]; float c2=min(abs(1/focus-1/max(zz,0.01f))*ap,maxR); float lim=zz>z+0.02f*z? min(c2,cc):c2; float q=sat(lim-rr+1.0f);
      #pragma ignore warning(perf)
      { r+=s[j]*q; g+=s[np+j]*q; b+=s[2*np+j]*q; } w+=q; }
    d[i]=r/w; d[np+i]=g/w; d[2*np+i]=b/w; d[3*np+i]=z;
  }
}
static inline float curve(float x){ x=max(x,0.0f); return sat((x*(2.51f*x+0.03f))/(x*(2.43f*x+0.59f)+0.14f)); }
export void tonemap(const uniform float s[],const uniform float bl[],uniform int W,uniform int H,uniform unsigned int8 out[],uniform float expo,uniform float bloom,uniform float vig,uniform float grain,uniform int seed,uniform float fade,uniform float satu,uniform float flash,uniform int y0,uniform int y1){
  uniform int np=W*H;
  for(uniform int y=y0;y<y1;y++) foreach(x=0 ... W){
    int i=y*W+x; float dx=(x+0.5f)/W*2-1, dy=(y+0.5f)/H*2-1; float r2=dx*dx*0.72f+dy*dy*0.5f;
    float ca=r2*0.0011f; int xr=clamp((int)(x+dx*ca*W+0.5f),0,W-1), xb=clamp((int)(x-dx*ca*W+0.5f),0,W-1);
    #pragma ignore warning(perf)
    float r=s[y*W+xr],g=s[np+i],b=s[2*np+y*W+xb];
    r=mixf(r,bl[i],bloom); g=mixf(g,bl[np+i],bloom); b=mixf(b,bl[2*np+i],bloom);
    float v=expo*mixf(1.0f,1/(1+r2*r2*1.6f+r2*0.35f),vig); r*=v;g*=v;b*=v; r+=flash;g+=flash*0.93f;b+=flash*0.82f;
    float l=0.3f*r+0.59f*g+0.11f*b; r=mixf(l,r,satu);g=mixf(l,g,satu);b=mixf(l,b,satu);
    // slight channel crosstalk so bright oranges roll off softly
    float r3=0.92f*r+0.06f*g+0.02f*b,g3=0.04f*r+0.92f*g+0.04f*b,b3=0.02f*r+0.07f*g+0.91f*b;
    r=curve(r3*0.8f);g=curve(g3*0.8f);b=curve(b3*0.8f);
    r=pow(r,1/2.2f);g=pow(g,1/2.2f);b=pow(b,1/2.2f);
    float n=(h3i(x,y,seed)+h3i(x+17,y+5,seed+3)-1)*grain; float lum=0.3f*r+0.59f*g+0.11f*b; n*=0.35f+1.3f*sqrt(max(lum*(1-lum),0.0f));
    r=(r+n)*fade;g=(g+n)*fade;b=(b+n)*fade;
    int R=(int)(sat(r)*255+0.5f),G=(int)(sat(g)*255+0.5f),B=(int)(sat(b)*255+0.5f);
    #pragma ignore warning(perf)
    { out[3*i]=(unsigned int8)R; out[3*i+1]=(unsigned int8)G; out[3*i+2]=(unsigned int8)B; }
  }
}
