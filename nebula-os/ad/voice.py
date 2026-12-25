# วางเสียงพากย์ตามภาพ หรี่เพลงตามเสียงพูด แล้วรวมเป็นไฟล์เดียว: python3 voice.py voice music.wav mix.wav
# เสียงใน voice/ เป็นเสียงสังเคราะห์จาก VoxCPM2 (Apache-2.0) ออกแบบจากคำบรรยาย ไม่ได้โคลนเสียงคนจริง
import sys,os,tempfile,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly,fftconvolve
TMP=os.path.join(tempfile.mkdtemp(),'s.wav');SR=48000;V,M,OUT=sys.argv[1:4];T=32;N=SR*T
def rd(f,af='anull'):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
# ไฟล์, ช่วงในไฟล์, วางที่วินาที, ความเร็ว
P=[('a_1',.04,1.57,1.3,1),('b_3',.04,.68,3.25,1),('b_3',.94,2.57,4.15,1),('c_2',.05,1.19,6.3,1),
('d_1',.01,.46,7.98,1.12),('d_1',.76,1.46,8.42,1.15),('d_3',1.36,2.43,9.06,1.14),('d_3',2.84,3.73,10.03,1),('d_3',3.97,4.92,11.03,1.05),
('e_2',.03,.78,12.02,1),('e_2',1.17,2.67,12.9,1.12),('f_3',.06,.77,14.3,1),('f_3',1.18,2.34,15.22,1),
('l_1',.06,2.44,17.9,1),('l_1',2.70,3.93,20.45,1),('h_3',.03,1.49,22.6,1),('h_3',1.81,3.52,24.2,1),('i_1',.04,1.33,26.25,1),
('j_2',.03,1.10,28.4,1),('j_2',1.55,2.52,29.6,1),('j_2',2.81,3.63,30.68,1)]
def bp(x,fc,t,n=2):return sosfiltfilt(butter(n,fc,t,fs=SR,output='sos'),x,axis=0)
vo=np.zeros(N);act=np.zeros(N);C={}
for f,a,b,at,sp in P:
    y=C.setdefault(f,rd(f'{V}/{f}.flac'));i,j=max(0,int((a-.05)*SR)),min(len(y),int((b+.11)*SR));s=y[i:j].copy()
    k=min(i and int(.006*SR) or 48,len(s));s[:k]*=np.linspace(0,1,k);k=int(.05*SR);s[-k:]*=np.linspace(1,0,k)**1.5
    if sp!=1:
        wavfile.write(TMP,SR,s.astype(np.float32));s=rd(TMP,f'rubberband=tempo={sp}:formant=preserved:pitchq=quality')
    e=np.abs(s);g=e>e.max()*.05;s*=.12/np.sqrt((s[g]**2).mean())
    p=int((at-(a*SR-i)/SR/sp)*SR);n=min(len(s),N-p);vo[p:p+n]+=s[:n];act[p:p+n]=1;print(f,'%.2f-%.2f'%(at,at+(b-a)/sp))
vo=bp(vo,85,'high');vo+=.35*bp(vo,3200,'high',1)
env=np.sqrt(np.maximum(bp(vo**2,18,'low',1),1e-9));th=.13;vo*=np.where(env>th,(env/th)**(-.55),1)
sib=np.sqrt(np.maximum(bp(bp(vo,6000,'high')**2,40,'low',1),1e-9));hi=bp(vo,6000,'high');vo-=hi*(1-np.minimum(1,.035/np.maximum(sib,1e-6)))
rg=np.random.default_rng(4);n=int(.7*SR);ir=rg.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*11)[:,None];ir=bp(bp(ir,5200,'low'),350,'high');ir/=np.sqrt((ir**2).sum(0))
st=np.stack([vo,vo],1)+np.stack([fftconvolve(vo,ir[:,c])[:N] for c in(0,1)],1)*.09
_,m=wavfile.read(M);m=m[:N].astype(float)/32768
# หรี่เพลงก่อนพูดเล็กน้อยและคืนช้าๆ
d=np.zeros(N);h=480;A=np.array([act[i:i+h].max() for i in range(0,N,h)]);A=np.array([A[max(0,i-45):i+12].max() for i in range(len(A))]);s=0;D=[]
for v in A:s+=(v-s)*(.16 if v>s else .045);D.append(s)
d=np.interp(np.arange(N),np.arange(len(D))*h+h/2,D)[:,None]
DB=float(sys.argv[4]) if len(sys.argv)>4 else 12
low=bp(m,260,'low',1);mu=low*10**(-.75*DB*d/20)+(m-low)*10**(-1.6*DB*d/20)
o=mu*.66+st*1.6
wavfile.write(OUT,SR,(o/max(1,np.abs(o).max()/.98)).astype(np.float32));print('peak',np.abs(o).max())
