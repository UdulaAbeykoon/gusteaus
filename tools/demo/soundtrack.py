"""Submix the live performance, score, and original spot effects.

The actions and acoustic events are measured in video frames. Moving air,
canvas recoil and liquid splashes supply detail between those instants.
This script generates sound only.
"""
import sys,math,json,subprocess,re
from pathlib import Path
import numpy as np
from scipy import signal,ndimage
import soundfile as sf
from math import pi,sqrt
R=48000
root=Path('checks/reel')
def new_mix(frames):
    global N,mono,rng,bed
    N=round(frames*R/60)
    rng=np.random.default_rng(73202)
    mono=np.arange(N)/R
    bed=np.zeros((N,2),'f')

def db(x):return np.power(10.,np.asarray(x)/20)
def filter(x,f,mode='lowpass',poles=2):
    sos=signal.butter(poles,f,mode,fs=R,output='sos')
    return signal.sosfilt(sos,x,axis=0).astype('f')
def norm(x):return x/max(1e-9,sqrt((x*x).mean()))
def automation(seq):
    a,b=zip(*seq)
    return np.interp(mono,a,b).astype('f')[:,None]
def time(seconds):
    return np.arange(round(seconds*R))/R
def wind(t,lo,hi):
    return norm(filter(rng.normal(size=len(t)),[lo,hi],'bandpass'))
def put(x,sec,pan=0,level=1):
    start=round(sec*R)
    a=max(0,-start);b=min(len(x),N-start)
    if a>=b:return
    p=np.broadcast_to(pan,(len(x),))[a:b]
    bed[a+start:b+start,0]+=x[a:b]*np.sqrt(.5-.5*p)*level
    bed[a+start:b+start,1]+=x[a:b]*np.sqrt(.5+.5*p)*level
def pulse(sec,level,f=107,d=.18,pan=0):
    t=time(d*2.5)
    th=2*pi*f*(t+.016*(1-np.exp(-t*41)))
    env=(1-np.exp(-t*517))*np.exp(-t*3.4/d)
    tone=.843*np.sin(th)+.223*np.sin(2.07*th+.18)+.074*np.sin(3.87*th+.32)
    put((tone+.163*wind(t,88,831))*env,sec-.003,pan,level)
def swoop(at,length,level,direction=1,band=1.,lift=0):
    t=time(length);u=t/length
    k=u-.581
    a=np.exp(-.5*(k/.236)**2)*np.sin(pi*u)**.89
    swirl=wind(t,57,202*band)
    core=wind(t,226*band,546*band)
    edge=wind(t,743*band,2350*band)
    high=wind(t,3421,10572)
    # Broadband with a short bright core passing the mic.
    x=a*(.78*swirl+(.23+.49*(1-u))*core+(.24+.119*np.sin(t*25))*edge+.062*high)
    if lift:
        phase=2*pi*band*(83*t+34*t*t)
        x+=lift*a*(np.sin(phase)+.37*np.sin(phase*2.017))
    p=direction*.84*np.tanh(k*4.85)
    when=at-length*.581
    put(x,when,p,level)
    put(x,when+.024,-p*.54,level*.226)
    put(wind(t,507*band,1334*band)*a,when+.031,-p*.7,level*.159)
def tap(sec,level,pan,base=281):
    t=time(.217)
    wood=wind(t,148,2364)*np.exp(-t*156)
    for j,mul in enumerate([1,1.523,2.64,5.37]):
        wood+=np.sin(2*pi*base*mul*t)*np.exp(-t*(56.+j*9.))*.764/(1+.919*j)
    put(wood*(1-np.exp(-t*3428)),sec-.0016,pan,level)
def bell(sec,f,peak,pan,d=.57):
    t=time(d)
    a=(1-np.exp(-t*703))*np.exp(-t*5.91/d)
    x=np.sin(t*2*pi*f)+.259*np.sin(t*2*pi*(f*2.008))+ .102*np.sin(t*2*pi*3.717*f+.17)
    put(x*a,sec,pan,peak)
def wet(sec,len_,level,side,detail=90):
    t=time(len_)
    env=np.sin(pi*t/len_)**.492
    put(env*(.66*wind(t,286,759)+.291*wind(t,1120,4741)+.138*wind(t,6171,12823)),sec,side,.93*level)
    for j in range(round(detail*len_)):
        f=rng.uniform(481.,2449.)
        a=rng.uniform(.016,.051)*(842/f)**.47
        t=time(a)
        t0=rng.uniform(.013,.98)*len_
        ph=2*pi*f*(1+.086*t/a)*t
        x=np.exp(-t/a*5.93)*(1-np.exp(-t*4519))*np.sin(ph)
        put(x,sec+t0,side+rng.uniform(-.17,.17),level*rng.uniform(.12,1.9)*math.sin(t0*pi/len_))
def fabric(sec,level,pan,span=.19):
    t=time(span);u=t/span
    x=wind(t,1348,4174)*.41+wind(t,408,1331)*.62+.103*wind(t,7352,14231)
    put(x*(np.sin(pi*u)**1.193)*(.67+.33*np.sin(t*226.35)**2),sec-.48*span,pan,level)


def resample(path):
    x,s=sf.read(path,dtype='float32',always_2d=True)
    g=math.gcd(R,s)
    return signal.resample_poly(x,R//g,s//g,axis=0)[:N]

def mastering(sum_,filename):
    # Light stereo-linked bus compression and lookahead limiting, preserving
    # transient timing and the difference between rooftop wind and the kitchen.
    ampl=np.mean(sum_**2,axis=1)
    loud=np.sqrt(np.maximum(1.e-10,ndimage.uniform_filter1d(ampl.astype('d'),round(.092*R))))
    gain=np.power(10,-.24*np.maximum(0,20*np.log10(loud)+16.2)/20.)
    sum_*=ndimage.uniform_filter1d(gain,round(.038*R))[:,None]
    def loudness(x):
        r=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(R),'-ac','2','-i','pipe:0','-filter:a','ebur128=peak=true','-f','null','-'],input=x.astype('<f').tobytes(),capture_output=True,check=True)
        s=r.stderr.decode().split('Summary:')[-1]
        return [float(re.search(pattern,s)[1]) for pattern in (r'I:\s+([\-\.\d]+) LUFS',r'Peak:\s+([\-\.\d]+) dBFS')]
    def protect(x):
        peak=np.max(abs(x),axis=1).astype('d')
        future=ndimage.maximum_filter1d(peak,round(.011*R),origin=-round(.0016*R))
        level=np.minimum(1,db(-1.46)/np.maximum(.00001,future))
        w=ndimage.uniform_filter1d(level,round(.0058*R))
        return x*w[:,None]
    target=-14.5
    boost=target-loudness(sum_)[0]
    for n in range(3):
        master=protect(sum_*db(boost))
        now,peak=loudness(master)
        if abs(now-target)<.13:break
        boost+=target-now
    print('Dialogue-free stereo,',round(N/R,3),'s. LUFS',now,'dBTP',peak,'trim',round(boost,2))
    assert peak<-.99 and abs(now-target)<.25
    sf.write(root/filename,master,R,subtype='PCM_24')

def full_mix(take='phone'):
    source=root/take
    edit=json.loads((source/'edit.json').read_text())
    hits=json.loads((source/'events.json').read_text())['events']
    cues={event:frame/60 for frame,event,_ in hits}
    chops=[n/60 for n,event,_ in hits if event=='cut']
    assert len(chops)==3 and len(hits)>30
    new_mix(edit['total'])
    # Air and inertia. The bright parts of the passes alternate sides.
    swoop(.078,.421,.036,.28,1.36)
    pulse(.267,.083,132,.12)
    for at,f,pan,amp in [(.267,379,-.22,.06),(4.217,231,.04,.053),(5.683,192,-.11,.047),
                         (9.5,301,.066,.062),(11.4,344,.05,.058),(14.577,343,.33,.037)]:
        tap(at,amp,pan,f)
    swoop(2.423,1.094,.058,-.65,.981,.312)
    pulse(2.394,.223,56,.391)
    swoop(3.782,.721,.038,1,1.149)
    swoop(4.914,.667,.047,-1,.898)
    swoop(5.643,.798,.058,.87,.881,.219)
    pulse(5.683,.186,82,.222,-.094)
    # Tiny taps across the seams of the metal gutter.
    for i,s in enumerate([5.792,6.311,6.731,7.08,7.394,7.665]):
        tap(s,.022+i*.0027,-.247+.133*i,213+25*i)
        pulse(s,.035+i*.004,117+.7*i,.071)
    swoop(6.314,.552,.024,1,1.12)
    swoop(7.816,.917,.073,-1,.947,.303)
    swoop(8.716,.529,.046,.86,1.39)
    pulse(cues['catch'],.138,101,.21)
    bell(8.811,1567.98,.026,-.514)
    bell(8.899,1864.65,.012,.313)
    swoop(9.218,.659,.065,-1,1.14)
    pulse(9.495,.127,114,.169)
    swoop(9.683,.464,.048,-1,.783)
    fabric(10.235,.046,.104,.218)
    pulse(10.2,.213,65,.226)
    swoop(10.616,.771,.078,.47,.816,.427)
    pulse(10.79,.161,54,.42)
    # Through the restaurant window the outside world gives way to small
    # tactile noises. Bring up the crunch, then leave the nose touch quiet.
    swoop(11.349,.515,.035,-.58,1.19)
    pulse(11.398,.099,144,.147)
    for j,h in enumerate([0,.012,.029,.054,.093,.167]):
        fabric(cues['taste']+h,.033/(1+j*.346),-.137+j*.031,.024+.008*j)
        tap(cues['taste']+h,.022/(1+j*.319),-.107,481+163*j)
    swoop(13.887,.689,.028,.839,1.314)
    fabric(14.299,.019,.414)
    bell(cues['touchNoses']+.013,1760,.014,.074,.671)
    fabric(16.873,.013,.319,.341)
    swoop(17.519,.717,.026,-.63,1.613)
    fabric(18.114,.033,.016,.246)
    pulse(18.142,.068,147,.144)
    swoop(18.97,.683,.038,-.389,1.437)
    for at,d in [(19.348,-.529),(19.851,.572),(20.331,-.247)]:
        fabric(at,.018,d,.134)
        swoop(at,.357,.021,-d,1.414)
    swoop(21.304,.709,.034,.689,.893)
    # The wooden chopping block, the boil and pour, then the final bit of cream.
    for j,at in enumerate(chops):
        tap(at,.084,.088-.061*j,182+24*j)
        pulse(at,.083,142-.946*j,.096)
    wet(23.041,.43,.018,-.073)
    wet(23.68,1.421,.015,-.04,71)
    for j in range(3):
        fabric(23.869+j*.438,.011,.215*(-1)**j,.187)
    bell(25.177,1181.,.029,.287,.28)
    swoop(25.292,.431,.02,-.776,1.031)
    wet(25.855,.478,.028,.164,183)
    pulse(26.412,.059,119,.157)
    bell(28.192,2093.005,.021,-.207,.573)
    bell(28.246,2637.02,.013,.287,.468)
    sf.write(root/'detail.wav',bed,R,subtype='FLOAT')


    # Automate the three buses against the picture.
    room=np.fromfile(source/'stereo.f32',dtype='<f4').reshape(-1,2)[:N].copy()
    assert len(room)==N
    room=filter(room,58,'highpass')
    # Keep the steel slide broad, but pull the sustained hiss back under the tune.
    room-=filter(room,[1185,4927],'bandpass')*automation([(5.62,0),(5.927,.514),(7.714,.49),(7.887,0)])
    room*=db(automation([(0,19),(1.43,18),(2.293,14),(2.399,5.5),(3.44,7.8),(5.381,7.6),(5.69,4.17),
        (7.683,3.249),(7.89,7.4),(8.624,7.6),(8.783,10.),(9.224,8.),(10.689,7.5),(11.17,15.37),
        (11.967,15.13),(12.403,18.47),(12.872,17.7),(13.511,17.),(14.89,16.9),
        (15.753,19.18),(16.562,16.),(18.276,15.61),(18.421,13.7),(18.798,16.87),(20.78,16.073),
        (21.587,14.69),(21.74,11.626),(22.624,11.76),(23.014,10.42),(23.477,12.36),(24.958,12.55),
        (25.392,14.67),(26.777,17.1),(28.157,15.4),(28.605,10),(28.715,-72)]))
    orchestra=resample(root/'au-vol.wav')
    # A little warmth below the reeds, and keep the woodwind attacks clear.
    orchestra+=filter(orchestra,164)*.162
    orchestra*=db(automation([(0,-.75),(1.91,-.84),(2.404,.1),(4.271,.1),(5.678,.44),
        (7.693,.317),(8.777,-.542),(9.122,-.023),(10.55,-.399),(11.396,-1.04),(12.46,-1.729),(13.34,-.42),
        (14.35,.487),(15.521,-.437),(16.561,-.346),(17.477,-.146),(18.157,.068),(19.48,-.153),
        (21.458,-.298),(21.743,-1.315),(22.633,-1.315),(22.8,-.24),(23.247,-.61),(24.579,-.291),
        (25.914,-.871),(26.721,-.298),(27.621,-1.368),(28.079,-1.656),(28.713,-1.613)]))
    fade=automation([(0,0),(.006,1),(28.412,1),(28.618,.87),(28.762,.317),(28.795,0)])
    sf.write(root/'action.wav',room+bed,R,subtype='FLOAT')
    sum_=filter(orchestra+room+bed,33,'highpass')*fade
    mastering(sum_,'au-vol-mix.wav')

if __name__=='__main__':
    full_mix(sys.argv[1] if len(sys.argv)>1 else 'phone')

