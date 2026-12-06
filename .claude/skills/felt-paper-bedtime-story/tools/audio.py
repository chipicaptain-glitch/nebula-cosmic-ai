# tools/audio.py : synth music-box lullaby (out/music.wav) + SFX bed (out/sfx.wav) timed from src/timing.json.
# The block between '# ---- sfx' and 'sfx=reverb' holds the EPISODE cues: retime/replace them per story (CUT[i] = start of shot i+1).
import numpy as np, json, wave, subprocess, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); os.makedirs('out',exist_ok=True)
SR=44100; END=json.load(open('src/timing.json'))['end']; N=int(SR*END); rs=np.random.RandomState(4)
TM=json.load(open('src/timing.json')); L=TM['lines']
CUT=[0]+[max(L[i]['t0']-.3,(L[i-1]['t1']+L[i]['t0'])/2-.15) for i in range(1,len(L))]+[END]
def put(buf,t,s,g=1.0):
    a=int(t*SR); 
    if a>=N or a<0: return
    s=s[:N-a]; buf[a:a+len(s)]+=s*g
def tone(f,d,dec=3.0,parts=((1,1),(2.01,.28),(3.02,.12),(5.4,.05))):
    t=np.arange(int(d*SR))/SR; s=sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*dec*(1+.6*(k-1))) for k,a in parts)
    s[:60]*=np.linspace(0,1,60); return s
def lp(x,k):  # one-pole lowpass
    y=np.zeros_like(x); a=0.0
    import numpy as _n
    from numpy.lib.stride_tricks import sliding_window_view
    w=max(1,int(k)); c=np.cumsum(np.insert(x,0,0)); y=(c[w:]-c[:-w])/w; return np.pad(y,(0,len(x)-len(y)))
def reverb(x,mix=.3):
    y=x.copy()
    for d,g in ((.031,.5),(.047,.42),(.071,.36),(.113,.3),(.173,.24),(.251,.18),(.37,.12)):
        k=int(d*SR); y[k:]+=x[:-k]*g*mix*2
    return y
note=lambda n:440*2**((n-69)/12)
# ---- music box lullaby, 3/4, original melody in C
beat=60/76; music=np.zeros(N)
mel=[(76,1),(79,1),(84,1),(83,2),(79,1),(81,1),(77,1),(81,1),(79,3),(76,1),(79,1),(84,1),(86,2),(84,1),(83,1),(81,1),(79,1),(84,3),
     (81,1),(84,1),(88,1),(86,2),(83,1),(84,1),(81,1),(77,1),(79,3),(76,1),(74,1),(76,1),(77,2),(74,1),(72,1),(76,1),(74,1),(72,3)]
bass=[48,43,41,43,48,43,41,48,41,43,45,43,48,41,43,48]  # one per bar
bars=sum(d for _,d in mel)//3; t=0.4; rep=0
while t<END-1:
    tt=t
    for n,d in mel:
        put(music,tt,tone(note(n),2.2,2.6),.5); tt+=d*beat
    for b in range(bars):
        bt=t+b*3*beat; r=bass[b%len(bass)]
        put(music,bt,tone(note(r+12),2.4,2.0),.28); put(music,bt+beat,tone(note(r+19),1.6,3),.16); put(music,bt+2*beat,tone(note(r+24),1.6,3),.16)
    t=tt
music=reverb(music,.35)
env=np.ones(N); tt=np.arange(N)/SR
duck=lambda a,b,g:np.clip(np.minimum((tt-a)/1.2,(b-tt)/2.0),0,1)*(1-g)
env-=duck(CUT[3]-.3,CUT[6]+1.0,.38)
env*=np.clip(tt/1.0,0,1)*np.clip((END-tt)/2.5,0,1); music*=env
# ---- generic SFX helpers (use them in the EPISODE cue block below; all times in seconds)
def _nb(d,k1,k2,dec): x=rs.randn(int(d*SR)); x=lp(x,k1)-lp(x,k2); return x*np.exp(-np.arange(len(x))/SR*dec)
def _env(a,b,fi=1.5,fo=2.5): return np.clip(np.minimum((tt-a)/fi,(b-tt)/fo),0,1)
def wind_bed(buf,a,b,g=.5): w=rs.randn(N); w=lp(w,60)-lp(w,400); lfo=.55+.3*np.sin(2*np.pi*.23*tt)+.15*np.sin(2*np.pi*.61*tt+1); buf+=w*lfo*9*_env(a,b)*g
def rain_bed(buf,a,b,g=.5): w=rs.randn(N); w=lp(w,3)-lp(w,30); d=np.zeros(N); idx=rs.randint(0,N,int((b-a)*90)); d[idx]=rs.rand(len(idx)); d=lp(d,8)*30; buf+=(w*2.2+d)*_env(a,b)*g
def waves_bed(buf,a,b,g=.5): w=rs.randn(N); w=lp(w,40)-lp(w,300); sw=(.5+.5*np.sin(2*np.pi*tt/5.5))**2; buf+=w*sw*7*_env(a,b,1,2)*g
def chime(buf,t,n=84,g=.12): put(buf,t,tone(note(n),1.4,3.5),g); put(buf,t,tone(note(n+12),1.0,4.5),g*.4)
def knock(buf,t,f=180,g=.5): t_=np.arange(int(.18*SR))/SR; put(buf,t,(np.sin(2*np.pi*f*t_)*np.exp(-t_*38)+.5*np.sin(2*np.pi*f*2.7*t_)*np.exp(-t_*60))+_nb(.18,4,40,90)*2,g)
def rustle(buf,t,g=1.0): put(buf,t,_nb(.45,2,14,7)*np.abs(np.sin(np.linspace(0,9,int(.45*SR)))),g)
def bell(buf,t,f=2100,g=.1): put(buf,t,tone(f,1.4,4.5,((1,1),(2.76,.5),(5.4,.25),(8.9,.1))),g)
def sparkle(buf,t,g=.09): [put(buf,t+k*.07,tone(note(n),1.0,5),g) for k,n in enumerate((88,91,96))]
def pop(buf,t,k=0,g=.5): knock(buf,t,210+k*30,g*.9); put(buf,t,tone(note(72+[0,2,4,7,12,14,16][k%7]),.7,6),g*.13)
def whoosh_soft(buf,t,g=1.2): put(buf,t,_nb(.35,3,30,9)*np.sin(np.linspace(0,np.pi,int(.35*SR)))**2,g)
def word_t(word,line=None): # time of the first word containing `word` (optionally inside script line `line`, 1-based)
    for i,l in enumerate(L):
        if line and i!=line-1: continue
        for w in l['words']:
            if word in w['w']: return w['t']
    for i,l in enumerate(L):  # word split across tokens: find it in the joined line text
        if line and i!=line-1: continue
        txt,pos='',[]
        for w in l['words']: pos.append(len(txt)); txt+=w['w']
        k=txt.find(word)
        if k>=0: return [w['t'] for w,p in zip(l['words'],pos) if p<=k][-1]
    raise KeyError(word)
# ---- sfx
sfx=np.zeros(N)
# wind storm
w=rs.randn(N); w=lp(w,60)-lp(w,400); lfo=.55+.3*np.sin(2*np.pi*.23*tt)+.15*np.sin(2*np.pi*.61*tt+1)
wenv=np.clip(np.minimum((tt-(CUT[3]-.6))/1.5,(CUT[7]-.5-tt)/5.0),0,1); wenv=np.where(tt>CUT[6],wenv*.6,wenv)
w2=rs.randn(N); w2=lp(w2,12)-lp(w2,60); sfx+=(w*lfo*9+w2*lfo*2.5)*wenv*.5
def nb(d,k1,k2,dec):  # noise burst band
    x=rs.randn(int(d*SR)); x=lp(x,k1)-lp(x,k2); return x*np.exp(-np.arange(len(x))/SR*dec)
def knock(f=180,g=1.0): 
    t_=np.arange(int(.18*SR))/SR; return (np.sin(2*np.pi*f*t_)*np.exp(-t_*38)+.5*np.sin(2*np.pi*f*2.7*t_)*np.exp(-t_*60))*g+nb(.18,4,40,90)*2
bell=lambda f:tone(f,1.4,4.5,((1,1),(2.76,.5),(5.4,.25),(8.9,.1)))
# bike bell in shot 1 + 3
for t0 in (2.2,2.42,CUT[2]+1.0,CUT[2]+1.22): put(sfx,t0,bell(2100),.10)
# letters fly
d3=CUT[3]-CUT[2]
for u in (.22,.5,.74): put(sfx,CUT[2]+u*d3,nb(.35,3,30,9)*np.sin(np.linspace(0,np.pi,int(.35*SR)))**2,1.4); put(sfx,CUT[2]+(u+.2)*d3,tone(note(84+int(u*10)),.8,6),.10)
# bridge break
d4=CUT[4]-CUT[3]; bt=CUT[3]+.5*d4
put(sfx,bt,nb(.5,8,200,7),3.0); put(sfx,bt,knock(90,1.2),.9)
for k in range(5): put(sfx,bt+.08+k*.11,knock(150+k*25),.5)
put(sfx,bt+.2,tone(70,1.2,3.5,((1,1),(1.5,.5))),.5)
# friends arrive: soft rising chimes
for t0,n in ((31.86,72),(33.09,76),(34.38,79)): put(sfx,t0-.15,tone(note(n),1.6,3),.16); put(sfx,t0-.15,tone(note(n+12),1.2,4),.07)
# hops (soft thuds) while they walk in
# planks pop in
d8=CUT[8]-CUT[7]
for k in range(5): put(sfx,CUT[7]+.78*(.12+.15*k)*d8+.05,knock(210+k*30),.55); put(sfx,CUT[7]+.78*(.12+.15*k)*d8+.05,tone(note(72+[0,2,4,7,12][k]),.7,6),.07)
# fox footsteps on bridge
for k in range(6): put(sfx,CUT[7]+(.72+.045*k)*d8,knock(120,.6),.3)
# letter handed / opened: paper rustle
for t0 in (CUT[8]+.55*(CUT[9]-CUT[8]),44.2,CUT[10]+.05): put(sfx,t0,nb(.45,2,14,7)*np.abs(np.sin(np.linspace(0,9,int(.45*SR)))),1.0)
# heart sparkle
ht=CUT[10]+.82*(CUT[11]-CUT[10]); 
for k,n in enumerate((88,91,96)): put(sfx,ht+k*.07,tone(note(n),1.0,5),.09)
# end letters drop
d12=CUT[12]-CUT[11]
for i,n in enumerate((79,84,88,91)): put(sfx,CUT[11]+d12-3.6+i*.16+.45,tone(note(n),2.0,2.5),.14)
sfx=reverb(sfx,.18)
def save(name,x,g):
    x=np.clip(x*g,-1,1); w_=wave.open(name,'wb'); w_.setnchannels(1); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((x*32767).astype('<i2').tobytes()); w_.close()
save('out/music.wav',music,.5/np.abs(music).max()); save('out/sfx.wav',sfx,.7/np.abs(sfx).max())
print('ok',[round(c,2) for c in CUT])
# build kyjxcw1gxs
