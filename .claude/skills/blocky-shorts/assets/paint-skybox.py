import numpy as np
from PIL import Image, ImageFilter
Wd,Ht=2048,1152; HZ=0.80
def fbm(w,h,octs,base,seed,aniso=1.0):
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); amp=1; tot=0
    for o in range(octs):
        gw=max(2,int(base*2**o)); gh=max(2,int(base*2**o/aniso))
        n=r.random((gh,gw)).astype(np.float32)
        im=Image.fromarray((n*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)
        out+=np.asarray(im,dtype=np.float32)/255*amp; tot+=amp; amp*=0.5
    out/=tot; return (out-out.min())/(out.max()-out.min())
y=np.linspace(0,1,Ht)[:,None]; x=np.linspace(0,1,Wd)[None,:]
el=np.clip((HZ-y)/HZ,0,1); t=el
stops=[(0,(255,222,150)),(0.06,(255,196,138)),(0.26,(150,190,230)),(0.6,(60,125,205)),(1,(22,78,178))]
base=np.zeros((Ht,Wd,3),np.float32)
for ch in range(3): base[...,ch]=np.interp(t,[s[0] for s in stops],[s[1][ch] for s in stops])
sx,sy=0.5,HZ-0.01
d=np.sqrt(((x-sx)*1.6)**2+((y-sy)*1.0)**2)
glow=np.exp(-d*6)[...,None]*np.array([255,215,140.])*0.55+np.exp(-d*22)[...,None]*np.array([255,240,200.])*0.5
base=np.clip(base+glow,0,255)
ang=np.arctan2((x-sx)*1.6,(sy-y)+1e-6)
rayn=np.sin(ang*22+fbm(Wd,Ht,2,4,5)*5)*0.5+0.5
base=np.clip(base+(np.exp(-d*3.2)*rayn*(el>0))[...,None]*np.array([255,235,180.])*0.09,0,255)
persp=np.clip(1/(0.25+el*1.1),1.0,1.7)
n1=fbm(Wd,Ht,8,9,3,2.2)
cm=np.zeros_like(n1)
for r_ in range(Ht):
    cm[r_]=n1[r_]
thr=np.percentile(cm,64)
def sm(e0,e1,v): z=np.clip((v-e0)/(e1-e0),0,1); return z*z*(3-2*z)
fade=np.clip(el*14,0,1)**1.5*np.clip((0.88-el)*4,0,1)
dens=sm(thr,thr+0.16,cm)*fade
blur=lambda a,r: np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)/255
toX=(sx-x); toY=(sy-y); nr=np.sqrt(toX**2+toY**2)+1e-6
# occlusion toward sun: sample density shifted toward the sun
occ=np.zeros_like(dens)
for step,wt in ((14,.5),(32,.35),(60,.25)):
    sh=np.zeros_like(dens)
    dx=(toX/nr*step).mean(); dy=-step*0.25
    sh=np.roll(np.roll(dens,int(dx),axis=1),int(dy),axis=0)
    occ+=sh*wt
occ=blur(np.clip(occ,0,1),4)
bright=np.clip(1-occ*0.85,0,1)[...,None]
warm=np.array([255,240,212.]); cool=np.array([128,140,190.]); hg=np.exp(-el*3.0)[...,None]
under=cool+(np.array([255,172,132.])-cool)*hg*0.85
rim=np.clip(1-blur(dens,5)*1.1,0,1)[...,None]   # thin clouds/edges glow gold
cloud=under*(1-bright)+warm*bright
cloud=cloud+ (np.array([255,214,150.])-cloud)*rim*0.35*hg
a=dens[...,None]*0.95
img=base*(1-a)+cloud*a
ci=fbm(Wd,Ht,6,3,21,0.18)
cir=np.clip((ci-0.6)*3.2,0,1)*np.clip((el-0.12)*3,0,1)*np.clip((0.85-el)*3,0,1)*0.45
img=img*(1-cir[...,None])+np.array([255,240,225.])*cir[...,None]
img=np.clip(img+np.exp(-el*18)[...,None]*np.array([255,214,160.])*0.25,0,255)
img[y[:,0]>HZ]=np.array([205,165,125.])
Image.fromarray(img.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)).save('skybox.jpg',quality=94)
Image.open('skybox.jpg').resize((1024,576)).save('skybox_small.jpg')
