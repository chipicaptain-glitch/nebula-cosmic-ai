import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;T=32.0;N=int(SR*(T+.0));rg=np.random.default_rng(7)
mix={k:np.zeros((N,2)) for k in['drum','bass','pad','arp','lead','fx']}
f=lambda m:440*2**((m-69)/12)
def put(bus,t,x,g=1.,pan=0.):
    x=np.atleast_2d(x.T).T
    if x.shape[1]==1:x=np.hstack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)])*1.2
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),N-i)
    if n>0:mix[bus][i:i+n]+=x[:n]*g
tt=lambda d:np.arange(int(d*SR))/SR
def flt(x,fc,kind='low',o=2):return sosfilt(butter(o,np.clip(np.array(fc)/(SR/2),1e-4,.99),kind,output='sos'),x,axis=0)
def adsr(d,a,r,dec=0,s=1):
    t=tt(d);e=np.minimum(1,t/max(a,1e-4))
    if dec:e*=s+(1-s)*np.exp(-t/dec)
    return e*np.minimum(1,np.maximum(0,(d-t)/r))
def saw(fr,d,ph=0):
    t=tt(d);o=np.zeros_like(t);K=min(36,int(11000/fr))
    for k in range(1,K+1):o+=np.sin(2*np.pi*fr*k*t+ph*k)/k
    return o*.6
def pad(notes,d,fc,a=.25,r=.6,g=.1):
    L=np.zeros(int(d*SR));R=L.copy()
    for m in notes:
        for dt,p in((-.09,-.8),(-.04,.5),(.03,-.3),(.08,.9)):
            w=saw(f(m+dt),d,rg.uniform(0,6));L+=w*(1-p)/2;R+=w*(1+p)/2
    x=np.stack([L,R],1)*adsr(d,a,r)[:,None]*g
    return flt(x,fc)
def pluck(m,d=.5,br=1.):
    t=tt(d);fr=f(m);x=sum(np.sin(2*np.pi*fr*k*t)*np.exp(-t*(5+k*3.2/br))/k**1.1 for k in range(1,9));return x*np.minimum(1,t/.003)*.5
def bell(m,d=2.2):
    t=tt(d);fr=f(m);return(np.sin(2*np.pi*fr*t+1.6*np.exp(-t*5)*np.sin(2*np.pi*fr*3.01*t))*np.exp(-t*2.1)+.25*np.sin(2*np.pi*fr*2*t)*np.exp(-t*4))*np.minimum(1,t/.004)*.5
def kick(g=1):
    t=tt(.42);return np.sin(2*np.pi*(46*t+ (150/28)*(1-np.exp(-28*t))))*np.exp(-t*7.5)*g+rg.normal(0,1,len(t))*np.exp(-t*400)*.18
def clap():
    t=tt(.32);n=flt(rg.normal(0,1,(len(t),2)),[900,7500],'band');e=sum(np.where(t>=o,np.exp(-(t-o)*(90 if o<.02 else 17)),0) for o in(0,.011,.022));return n*e[:,None]*.5
def hat(o=0):
    t=tt(.22 if o else .06);return flt(rg.normal(0,1,len(t)),7500,'high')*np.exp(-t*(17 if o else 70))*.3
def noise(d,f0,f1,shape='rise',q=.7):  # กวาดความถี่ด้วยตัวกรองหลายช่วงซ้อนกัน
    n=int(d*SR);x=rg.normal(0,1,(n,2));t=np.linspace(0,1,n);out=np.zeros((n,2));B=np.geomspace(min(f0,f1),max(f0,f1),7);pos=(t if f1>f0 else 1-t)*6
    for i,fc in enumerate(B):out+=flt(x,[fc*.7,min(fc*1.4,22000)],'band')*np.exp(-((pos-i)**2)/q)[:,None]
    e={'rise':t**2.2,'fall':(1-t)**2.2*np.minimum(1,t*60),'pass':np.sin(np.pi*t**.8)**2}[shape];return out*e[:,None]
def boom(g=1,d=2.6):
    t=tt(d);x=np.sin(2*np.pi*(34*t+(90/9)*(1-np.exp(-9*t))))*np.exp(-t*1.9);return np.tanh(x*1.8)*g
def crash(d=2.4):
    t=tt(d);return flt(rg.normal(0,1,(len(t),2)),3800,'high')*np.exp(-t*2.3)[:,None]*.3
# คอร์ด 1 ห้องละ 2 วินาที (120 bpm)
CH={'F':[53,60,64,69,72],'G':[55,59,62,67,74],'Am':[57,60,64,67,71],'Em':[52,59,62,67,71],'CE':[52,60,64,67,74],'Dm':[50,60,65,69,76],'Gs':[55,60,62,67,72],'C':[48,55,64,67,74,79]}
prog=[(4,'F'),(6,'G'),(8,'Am'),(10,'Em'),(12,'F'),(14,'CE'),(16,'G'),(18,'Am'),(20,'F'),(22,'CE'),(24,'Dm'),(26,'Gs')]
root={'F':41,'G':43,'Am':45,'Em':40,'CE':40,'Dm':38,'Gs':43,'C':36}
# เปิดเรื่อง
put('pad',0,pad([45,52,57,64],4.05,520,1.6,.12,.11));put('pad',1.9,pad([69,76,79],2.1,1500,1.7,.08,.05))
for i in range(8):put('fx',i*.5+.02,pluck(88 if i%2 else 93,.12,.4),.05+.012*i,(-.4,.4)[i%2])
put('fx',.05,noise(1.9,300,5200,'pass'),.10);put('fx',2.05,noise(1.9,400,7000,'pass'),.08)
put('fx',2.0,noise(1.93,500,12000,'rise'),.20)
t=tt(1.9);put('fx',2.03,np.sin(2*np.pi*np.cumsum(110*2**(t/1.9*2))/SR)*(t/1.9)**2.5,.16)
# ตกจังหวะ
for a,g in((4,1),(28,1.1)):
    put('drum',a,boom(.62));put('drum',a,crash(),.55)
put('lead',4.0,bell(76),.22,-.3);put('lead',4.0,bell(81),.2,.3);put('lead',4.02,bell(88,3),.12)
# กลอง
for b in range(8,52):
    a=b*.5
    if 8<=b<38 and not(24<=b<27):put('drum',a,kick(.85))
    if b%2==1 and (12<=b<24 or 28<=b<36):put('drum',a,clap(),.42)
    if 8<=b<38:
        put('drum',a+.25,hat(1),.32,.25)
        if b>=12:put('drum',a+.125,hat(),.2,-.3);put('drum',a+.375,hat(),.24,.35)
for a in(11.75,11.875,17.75,17.875):put('drum',a,clap(),.3)
# เบส แพด อาร์เพจจิโอ
for a,c in prog:
    if a<20:
        for i in range(8):
            d=.23;t=tt(d);fr=f(root[c]);x=np.tanh(2.2*flt(saw(fr,d)+.7*np.sin(2*np.pi*fr*t),620+500*(i%2)))*adsr(d,.004,.05,.12,.5);put('bass',a+i*.25,x,.30 if i%4 else .36)
        put('pad',a,pad(CH[c],2.12,2300 if a>=8 else 1700,.03,.2,.052))
        pat=[0,2,4,3,1,3,4,2]
        for i in range(16):
            m=CH[c][pat[i%8]]+(24 if i%8 in(2,6) else 12);put('arp',a+i*.125,pluck(m,.4,1.2),.13 if i%4 else .18,.55*np.sin(i*1.9+a))
    else:
        L=2.5 if a<26 else 2.05;put('pad',a-.05,pad(CH[c]+[CH[c][-1]+12],L,1500+(a-20)*220,.5 if a<26 else .05,.55 if a<26 else .06,.052));t=tt(L);put('bass',a,np.sin(2*np.pi*f(root[c]-0)*t)*adsr(L,.25,.4)+.35*np.sin(4*np.pi*f(root[c])*t)*adsr(L,.25,.4),.085)
# ท่อนดาว
mel=[(20.0,76),(20.5,79),(21.0,84),(21.75,83),(22.0,79),(22.75,76),(23.0,84),(23.25,86),(23.5,88),(24.0,93),(24.5,91),(25.0,88),(25.5,86)]
for a,m in mel:put('lead',a,bell(m,2.6),.24,.5*np.sin(a*3))
for i in range(60):a=21+rg.uniform(0,4.6);put('lead',a,bell(int(rg.choice([84,88,91,93,96,98,100])),1.2),.022*rg.uniform(.5,1.4),rg.uniform(-.9,.9))
put('fx',22.05,noise(2.2,300,6500,'pass'),.17);put('fx',24.3,noise(1.68,500,11000,'rise'),.14)
# ห้าท้องฟ้า: ห้าครั้ง ห่างกันสามในสี่จังหวะ
for i in range(5):
    a=26+i*.375;put('drum',a,kick(.95));put('drum',a,clap(),.36);put('lead',a,bell([79,81,84,86,91][i],1.2),.26,(-.5,-.25,0,.25,.5)[i]);put('arp',a,pad([x+12 for x in CH['Gs'][1:]],.3,4200,.004,.12,.10));put('fx',a-.13,noise(.3,900,5200,'pass'),.17)
for i in range(16):put('drum',27.0+i*.0625,flt(rg.normal(0,1,int(.06*SR)),1800,'high')*np.exp(-tt(.06)*60)*.3,.10+.03*i)
put('fx',26.9,noise(1.08,700,13000,'rise'),.17)
# ปิดท้าย
put('pad',28,pad(CH['C'],3.95,3000,.01,2.9,.075));put('bass',28,np.sin(2*np.pi*f(36)*tt(3.4))*np.exp(-tt(3.4)*1.1)+.4*np.sin(2*np.pi*f(48)*tt(3.4))*np.exp(-tt(3.4)*1.5),.42)
for a,m,g in((28.2,79,.3),(28.45,84,.32),(28.7,88,.34),(29.2,91,.30)):put('lead',a,bell(m,2.6),g,.3*np.sin(a*9))
# เสียงตามภาพ
def tick(g=1,fr=2600):t=tt(.03);return np.sin(2*np.pi*fr*t)*np.exp(-t*240)*g+rg.normal(0,1,len(t))*np.exp(-t*900)*.3*g
put('fx',5.98,noise(.5,500,6000,'pass'),.26);put('fx',6.33,tick(1,1500),.3)
for a in(8,9,10,11):put('fx',a-.09,noise(.3,700,7000,'pass'),.2);put('fx',a+.09,tick(1,2100),.22)
put('fx',11.95,noise(1.0,400,5500,'pass'),.24)
for i in range(14):put('lead',12.05+i*.028,pluck(72+[0,2,4,7,9,12,14,16,19,21,24,26,28,31][i],.35,2),.13,-.8+i*.12)
for i in range(14):put('fx',14.13+i*.055,tick(1,2300+rg.uniform(-250,250)),.2,.15)
put('fx',15.13,noise(.22,1200,5200,'pass'),.2)
for a,m in((15.45,84),(15.57,91)):put('lead',a,bell(m,1.2),.3)
put('fx',15.93,noise(.45,500,6000,'pass'),.22)
put('fx',18.08,noise(.4,5000,600,'fall'),.10)
for i in range(18):put('fx',18.87+.9*(i/17),tick(1,2400-i*70),.13)
put('fx',21.0,noise(1.6,1500,9000,'pass'),.06)
# ดึงเสียงลงตามคิก + หรี่ตามแถบสว่าง
tm=np.arange(N)/SR;duck=np.ones(N)
for a in[b*.5 for b in range(8,38) if not 24<=b<27]+[26+i*.375 for i in range(5)]:
    i=int(a*SR);n=int(.3*SR);e=1-.62*np.exp(-np.arange(n)/SR*11);duck[i:i+n]=np.minimum(duck[i:i+n],e[:max(0,N-i)])
for k in('pad','bass','arp'):mix[k]*=duck[:,None]
hs=lambda x,fc,g:x+flt(x,fc,'high',1)*g
mix['bass']=flt(mix['bass'],55,'high',1)*.62;mix['pad']=hs(flt(mix['pad'],150,'high'),1800,.9)*1.75;mix['arp']=hs(mix['arp'],2500,.8)*1.75;mix['lead']*=1.25;mix['drum']=hs(mix['drum'],3500,1.5)*.72;mix['fx']=hs(mix['fx'],3000,.6)*1.05
def rev(x,d,fc=6000,pre=.015):
    n=int(d*SR);ir=rg.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*6.9/d)[:,None];ir=flt(flt(ir,fc),250,'high');ir/=np.sqrt((ir**2).sum(0));p=int(pre*SR);o=np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1);return np.vstack([np.zeros((p,2)),o])[:N]
def echo(x,d=.375,fb=.38,n=5):
    o=np.zeros_like(x);i=int(d*SR)
    for k in range(1,n+1):
        s=k*i
        if s<N:o[s:]+=(x if k%2==0 else x[:,::-1])[:N-s]*fb**k
    return o
A=mix['arp']+echo(mix['arp']);Ld=mix['lead']+echo(mix['lead'],.375,.34,5)
wet=rev(A*.5+Ld*.85+mix['pad']*.35+mix['fx']*.25+mix['drum']*.05,2.8)
mus=mix['pad']+A+mix['bass']+wet*.55
low=flt(mus,420);k=np.clip((tm-18.85)/.9,0,1);k=k*k*(3-2*k);b=np.clip((tm-19.92)/.35,0,1);dk=(k*(1-b))[:,None];mus=mus*(1-dk)+low*dk*.9
dr=mix['drum'].copy();dl=flt(dr,300);dr=dr*(1-dk)+dl*dk*.7
o=mus+dr*.95+Ld*.95+mix['fx']*.9
o*=np.interp(tm,[0,3.0,3.93,3.95],[.5,.6,.85,1])[:,None]
# เงียบครึ่งจังหวะก่อนตกจังหวะ
for a in(3.94,27.95):
    i=int(a*SR);n=int(.055*SR);o[i:i+n]*=np.linspace(1,.05,n)[:,None]**2
o=flt(o,28,'high');o=np.tanh(hs(o,5000,.45)*1.1)*.86;o*=np.minimum(1,(T-tm)/.45)[:,None];o*=np.minimum(1,tm/.02)[:,None]
pk=np.abs(o).max();o*=.89/pk;wavfile.write('music.wav',SR,(o*32767).astype(np.int16));print('peak',pk,'len',len(o)/SR)
