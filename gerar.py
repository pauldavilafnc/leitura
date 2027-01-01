import json,os,sys,time,re,unicodedata,difflib,traceback
import numpy as np, soundfile as sf, torch
torch.set_num_threads(4); F=json.load(open('falas.json')); os.makedirs('saida',exist_ok=True); log=[]
def diz(*a):
    s=' '.join(map(str,a)); print(s,flush=True); log.append(s); open('saida/relatorio.txt','w').write('\n'.join(log))
from faster_whisper import WhisperModel
W=WhisperModel('small',device='cpu',compute_type='int8')
n=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower())).split()
def ouvir(p):
    try:
        import scipy.signal as SS; a,r=sf.read(p,dtype='float32'); a=a if a.ndim==1 else a.mean(1); a=SS.resample_poly(a,16000,r).astype('float32'); g,i=W.transcribe(np.r_[np.zeros(4000,'float32'),a,np.zeros(8000,'float32')],language='pt',beam_size=5); return ' '.join(x.text.strip() for x in g)
    except Exception as e: return 'ERRO '+str(e)
nota=lambda a,b:difflib.SequenceMatcher(None,n(a),n(b)).ratio()
REF='Olá. Vamos respirar juntos por um instante, antes de abrir o livro. Não tenha pressa. Fique à vontade, no seu ritmo, e deixe o dia do lado de fora.'
V={
 'f1':'Voz feminina brasileira, mulher de uns trinta e cinco anos, sotaque brasileiro neutro de São Paulo. Timbre quente, aveludado e natural, tom baixo e íntimo. Fala devagar, serena, com pausas, como quem guia uma respiração tranquila. Brazilian Portuguese native speaker.',
 'f2':'Brazilian Portuguese female narrator, native Brazilian accent, soft warm mature voice, calm, slow, gentle and close to the microphone, like a mindfulness guide. Natural human breathing, not theatrical.',
 'm1':'Voz masculina brasileira, homem de uns quarenta anos, sotaque brasileiro neutro de São Paulo. Timbre grave, macio e natural, tom baixo e acolhedor. Fala devagar, sereno, com pausas, como quem guia uma respiração tranquila. Brazilian Portuguese native speaker.',
 'm2':'Brazilian Portuguese male narrator, native Brazilian accent, deep warm gentle voice, calm, slow, soothing and close to the microphone, like a mindfulness guide. Natural human breathing, not theatrical.'}
import subprocess
Q=sys.argv[1]; V={Q:V[Q]}
def manda(): subprocess.run('git add -f saida; git commit -qm v; git push -qf origin HEAD:refs/heads/voz-'+Q,shell=True)
from qwen_tts import Qwen3TTSModel
refs={}
try:
    t=time.time(); D=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign',device_map='cpu',dtype=torch.bfloat16); diz('modelo desenho',round(time.time()-t))
    for k,d in V.items():
        melhor=None
        for v in range(2):
            torch.manual_seed(11+v*7); t=time.time(); w,sr=D.generate_voice_design(text=REF,language='Portuguese',instruct=d); p=f'saida/ref-{k}-{v}.wav'; sf.write(p,w[0],sr); x=ouvir(p); q=nota(REF,x); diz(k,v,'nota',round(q,2),'dur',round(len(w[0])/sr,1),'levou',round(time.time()-t),x)
            if melhor is None or q>melhor[0]: melhor=(q,p)
            manda()
        refs[k]=melhor[1]; manda()
    del D
except Exception: diz(traceback.format_exc())
import gc; gc.collect()
try:
    B=Qwen3TTSModel.from_pretrained('Qwen/Qwen3-TTS-12Hz-1.7B-Base',device_map='cpu',dtype=torch.bfloat16)
    for k,p in refs.items():
        os.makedirs(f'saida/{k}',exist_ok=True); pr=B.create_voice_clone_prompt(ref_audio=p,ref_text=REF,x_vector_only_mode=False)
        for f,txt in F.items():
            melhor=None
            for v in range(3):
                torch.manual_seed(5+v*13); w,sr=B.generate_voice_clone(text=txt,language='Portuguese',voice_clone_prompt=pr,max_new_tokens=110); a=np.asarray(w[0]); q_='/tmp/x.wav'; sf.write(q_,a,sr); x=ouvir(q_); q=nota(txt,x); d=len(a)/sr
                if d>12: q-=.5
                if melhor is None or q>melhor[0]: melhor=(q,a,x,d)
                if q>=.99: break
            sf.write(f'saida/{k}/{f}.wav',melhor[1],sr); diz(k,f,round(melhor[0],2),round(melhor[3],1),melhor[2],time.strftime('%H:%M')); manda()
except Exception: diz(traceback.format_exc())

# sotaque: no Brasil, "mente" e "gente" terminam em tch
try:
    from transformers import Wav2Vec2ForCTC, AutoFeatureExtractor
    import scipy.signal as SS, urllib.request
    nome='facebook/wav2vec2-lv-60-espeak-cv-ft'; fe=AutoFeatureExtractor.from_pretrained(nome); mo=Wav2Vec2ForCTC.from_pretrained(nome)
    from huggingface_hub import hf_hub_download
    voc={v:k for k,v in json.load(open(hf_hub_download(nome,'vocab.json'))).items()}
    for f in ('abre1','abre2','volta1','volta4','expire2'):
        a,r=sf.read(f'saida/{Q}/{f}.wav',dtype='float32'); a=SS.resample_poly(a,16000,r); ids=mo(**fe(a,sampling_rate=16000,return_tensors='pt')).logits.argmax(-1)[0].tolist(); o=[]; ant=None
        for i in ids:
            if i!=ant and voc[i] not in ('<pad>','<s>','</s>','|'): o.append(voc[i])
            ant=i
        diz('fonemas',f,' '.join(o))
except Exception: diz(traceback.format_exc())
manda()
