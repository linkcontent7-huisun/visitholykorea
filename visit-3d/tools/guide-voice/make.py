# collect.mjs --write 가 만든 목록에서 «파일이 없는 문구»를 3D 안내 목소리(Supertonic 3 «M1», 무료·이 맥에서 만듦)로 읽어 파일로 만든다.
# 쓰는 법: ~/.vhk-tts/venv/bin/python tools/guide-voice/make.py 문구목록.json [목소리=M1]
# 도슨트 오디오가이드와 같은 도구·같은 변환(afconvert, AAC 64kbps). 있는 파일은 건너뛴다. 소리는 «AI 음성» 이라고 화면에 밝힌다(OpenRAIL-M).
import json,os,subprocess,sys,time
from supertonic import TTS
lst=json.load(open(sys.argv[1])); voice=sys.argv[2] if len(sys.argv)>2 else 'M1'
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','audio','guide')
tts=TTS(auto_download=True); st=tts.get_voice_style(voice_name=voice)
for i,m in enumerate(lst['missing']):
    dst=os.path.join(out,m['hash']+'.m4a')
    if os.path.exists(dst): continue
    t=time.time(); tmp='/tmp/_gv.wav'
    wav,_=tts.synthesize(m['text'],voice_style=st,lang='ko'); tts.save_audio(wav,tmp)
    subprocess.run(['afconvert','-f','m4af','-d','aac','-b','64000',tmp,dst+'.part'],check=True); os.rename(dst+'.part',dst); os.remove(tmp)
    print(f"{i+1}/{len(lst['missing'])} {m['hash']} {len(m['text'])}자 {time.time()-t:.0f}초",flush=True)
