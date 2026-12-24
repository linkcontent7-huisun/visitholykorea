# 징글벨(1857, 저작권 만료) 후렴 멜로디를 직접 소리로 합성한다 — 녹음 파일을 쓰지 않으므로 권리 문제가 없다
import math,struct,wave,sys
SR=22050
N={'C':261.63,'D':293.66,'E':329.63,'F':349.23,'G':392.0,'A':440.0}
def n(name): return N[name]
BPM=132; B=60/BPM
A=[('E',1),('E',1),('E',2),('E',1),('E',1),('E',2),('E',1),('G',1),('C',1.5),('D',.5),('E',4),
   ('F',1),('F',1),('F',1.5),('F',.5),('F',1),('E',1),('E',.5),('E',.5),('E',1),('D',1),('D',1),('E',1),('D',2),('G',2)]
Bn=[('F',1),('F',1),('F',1),('F',1),('F',1),('E',1),('E',1),('E',.5),('E',.5),('G',1),('G',1),('F',1),('D',1),('C',4)]
song=A+A[:11]+Bn
bass={0:'C',8:'C',16:'F',24:'F',32:'C',36:'G'}
total=sum(d for _,d in song)
buf=[0.0]*int((total+3)*B*SR)
def tone(f,t0,dur,amp,oct=1.0):
    s=int(t0*B*SR); L=int((dur*B+1.8)*SR)
    for i in range(L):
        t=i/SR
        env=math.exp(-t*3.2)*min(1,i/200)
        v=(math.sin(2*math.pi*f*oct*t)+0.45*math.sin(2*math.pi*f*oct*2*t)*math.exp(-t*5)+0.18*math.sin(2*math.pi*f*oct*3.01*t)*math.exp(-t*8)+0.08*math.sin(2*math.pi*f*oct*5.4*t)*math.exp(-t*14))
        if s+i<len(buf): buf[s+i]+=amp*env*v
t=0
for nm,d in song:
    tone(n(nm),t,d,0.30,2.0); t+=d
# 낮은 반주: 박자 첫머리에 은은히
for k in range(int(total)):
    if k%2==0:
        cur='C'
        for b0,nm in sorted(bass.items()):
            if k>=b0: cur=nm
        tone(n(cur),k,1,0.13,0.5)
# 맨 끝은 서서히 사라져 이어 붙일 때 틈이 거슬리지 않게
m=max(abs(x) for x in buf); g=0.8/m
fade=int(1.2*SR)
for i in range(fade): buf[-1-i]*=i/fade
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,x*g))*32767)) for x in buf)); w.close()
print(len(buf)/SR,'초')
