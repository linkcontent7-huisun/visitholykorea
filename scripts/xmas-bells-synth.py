# «고요한 밤»(프란츠 그루버 1818, 저작권 만료) 멜로디를 직접 소리로 합성한다 — 녹음 파일을 쓰지 않으므로 권리 문제가 없다.
# 판(版): 인자 2 = slow(처음 판) · bright(밝은 종소리 반주, 지금 쓰는 판) · box(오르골). 쓰는 법: python3 scripts/xmas-bells-synth.py out.wav bright
# 멜로디 음 출처: 악보에서 옮긴 공개 음 목록(piano.org, 그루버 원곡 C장조 6/8). 쓰는 법: python3 scripts/xmas-bells-synth.py out.wav
import math,struct,wave,sys
SR=22050
SEMI={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n): # 예: G4
    return 440.0*2**((SEMI[n[0]]-9+12*(int(n[1])-4))/12)
VAR=sys.argv[2] if len(sys.argv)>2 else 'slow'
E8={'slow':0.40,'bright':0.22,'box':0.19}[VAR]  # 여덟분음표 하나의 길이(초)
OCT={'slow':1.0,'bright':1.0,'box':2.0}[VAR]
# (음, 여덟분음표 수)
bars=[
 [('G4',3),('A4',1),('G4',2)],[('E4',6)],
 [('G4',3),('A4',1),('G4',2)],[('E4',6)],
 [('D5',3),('D5',3)],[('B4',6)],
 [('C5',3),('C5',3)],[('G4',6)],
 [('A4',3),('A4',3)],[('C5',3),('B4',1),('A4',2)],
 [('G4',3),('A4',1),('G4',2)],[('E4',6)],
 [('A4',3),('A4',3)],[('C5',3),('B4',1),('A4',2)],
 [('G4',3),('A4',1),('G4',2)],[('E4',6)],
 [('D5',3),('D5',3)],[('F5',3),('D5',1),('B4',2)],
 [('C5',6)],[('E5',6)],
 [('C5',3),('G4',1),('E4',2)],[('G4',3),('F4',1),('D4',2)],
 [('C4',6)],
]
root=['C4','C4','C4','C4','G3','G3','C4','C4','F3','F3','C4','C4','F3','F3','C4','C4','G3','G3','C4','C4','C4','G3','C4']
total=sum(d for b in bars for _,d in b)*E8+4
buf=[0.0]*int(total*SR)
def tone(f,t0,dur,amp,decay):
    s=int(t0*SR); L=int((dur+2.0)*SR)
    for i in range(L):
        t=i/SR
        env=math.exp(-t*decay)*min(1,i/250)
        if VAR=='box':   # 오르골: 맑은 높은 소리, 짧게 울림
            v=(math.sin(2*math.pi*f*t)+0.5*math.sin(2*math.pi*f*2.76*t)*math.exp(-t*12)+0.25*math.sin(2*math.pi*f*5.4*t)*math.exp(-t*25))
            if s+i<len(buf): buf[s+i]+=amp*env*v
            continue
        v=(math.sin(2*math.pi*f*t)+0.40*math.sin(2*math.pi*f*2*t)*math.exp(-t*5)+0.15*math.sin(2*math.pi*f*3.01*t)*math.exp(-t*9)+0.06*math.sin(2*math.pi*f*5.4*t)*math.exp(-t*15))
        if s+i<len(buf): buf[s+i]+=amp*env*v
TRI={'C':('C4','E4','G4'),'G':('G3','B3','D4'),'F':('F3','A3','C4')}
t=0.0
for bi,b in enumerate(bars):
    tone(hz(root[bi]),t,6*E8,0.16,0.9 if VAR=='slow' else 1.6)   # 한 마디에 한 번 낮은 밑소리
    if VAR!='slow':   # 가벼운 반주: 셋째·다섯째 여덟분음표에 화음(6/8의 흔들리는 박자)
        tri=TRI[root[bi][0]]
        for k in (2,4):
            for c in tri[1:]: tone(hz(c),t+k*E8,E8,0.07 if VAR=='bright' else 0.05,5 if VAR=='bright' else 9)
    for nm,d in b:
        tone(hz(nm)*OCT,t,d*E8,0.30,(2.4 if d<6 else 1.5) if VAR=='slow' else (3.2 if VAR=='bright' else 5.5)); t+=d*E8
m=max(abs(x) for x in buf); g=0.8/m
fade=int(1.8*SR)
for i in range(fade): buf[-1-i]*=i/fade
w=wave.open(sys.argv[1],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
w.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,x*g))*32767)) for x in buf)); w.close()
print(len(buf)/SR,'초')
