# colour atlas per person: body | head over hair-and-lash cards, with alpha
import sys,os,glob
from multiprocessing import Pool
from PIL import Image
import numpy as np
RB,OUT=sys.argv[1:3]; P=dict(m1='Adults/Male_Adult_09',m2='Adults/Male_Adult_01',m3='Adults/Male_Adult_08',m4='Adults/Male_Adult_10',m5='Professions/Business_Male_06',f1='Adults/Female_Adult_02',f2='Adults/Female_Adult_08',f3='Adults/Female_Adult_03',f4='Adults/Female_Adult_05',f5='Professions/Medical_Female_01')
def go(e):
    k,d=e; o=Image.new("RGBA",(1536,1024))
    for n,b in (("body",(0,0,1024,1024)),("head",(1024,0,1536,512)),("opacity",(1024,512,1536,1024))):
        f=glob.glob(f"{RB}/Assets/Avatars/{d}/Textures/*_{n}_color.tga")
        if not f: continue
        a=Image.open(f[0]); a=a.convert("RGBA"); s=a.size
        if n!="opacity": a.putalpha(255)
        o.paste(a.resize((b[2]-b[0],b[3]-b[1]),Image.LANCZOS),b[:2])
    # warmer, darker skin and black hair for people of central Thailand; alpha on the body marks skin (255) against cloth (190)
    a=np.asarray(o).astype(np.float32); c=a[...,:3]/255; mx=c.max(2); mn=c.min(2); d=np.maximum(mx-mn,1e-4); R,G,B=c[...,0],c[...,1],c[...,2]
    hue=np.where(mx==R,(G-B)/d%6,np.where(mx==G,(B-R)/d+2,(R-G)/d+4))*60; sat=d/np.maximum(mx,1e-3); ss=lambda x,p,q:np.clip((x-p)/(q-p),0,1)**2*(3-2*np.clip((x-p)/(q-p),0,1))
    skin=ss(hue,2,9)*(1-ss(hue,36,44))*ss(sat,.22,.32)*ss(mx,.30,.48)
    x=np.linspace(0,1,1536)[None,:]; y=np.linspace(0,1,1024)[:,None]; head=(x>2/3)&(y<.5); card=(x>2/3)&(y>=.5)
    if k in ("m2","f4"): skin=np.where((x<2/3)&(y<({"m2":.27,"f4":0}[k])),0,skin)
    if k=="f4": skin=np.where((x<2/3)&(y>.27),0,skin)
    from PIL import ImageFilter; sm=np.asarray(Image.fromarray((skin*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255
    tone={"m1":(.90,.80,.70),"m2":(.84,.76,.66),"m3":(.80,.71,.60),"m4":(.86,.80,.80),"m5":(.86,.78,.68),"f1":(.92,.85,.76),"f2":(.93,.86,.78),"f3":(.90,.83,.75),"f4":(.94,.87,.80),"f5":(.92,.90,.86)}[k]
    c=c*(1-sm[...,None])+c*np.array(tone)*sm[...,None]
    g=c@np.array([.3,.59,.11]); dark=np.maximum((1-ss(g,.22,.40))*(1-sm),ss(hue,37,42)*ss(sat,.35,.5)*(y<.12)); hair=np.where(head|card,np.where(card,1,dark),0)[...,None]; c=c*(1-hair)+np.stack([g*.42+.008,g*.39+.007,g*.38+.007],-1)*hair
    if k=="f1":                                                    # a Thai university uniform: white blouse, black skirt
        body=x<2/3; den=np.where(body&(y>.5)&(((x<.21)|(x>.45)))&(y<.78)|body&(y>.88)&(x>.18)&(x<.48),1.,0.)[...,None]; c=c*(1-den)+(g*.22+.012)[...,None]*den
        bl=np.where(body&(sat<.2)&(g>.45),1.,0.)[...,None]; c=c*(1-bl)+np.clip(g*1.12+.05,0,.96)[...,None]*bl
    a[...,:3]=np.clip(c,0,1)*255; a[...,3]=np.where(x<2/3,190+65*sm,a[...,3]); o=Image.fromarray(a.astype(np.uint8),"RGBA")
    o.save(f"{OUT}/{k}.webp",quality=84,alpha_quality=80,method=5); return k,s,os.path.getsize(f"{OUT}/{k}.webp")
if __name__=="__main__":
    with Pool(3) as p: print(*p.map(go,P.items()),sep="\n")
