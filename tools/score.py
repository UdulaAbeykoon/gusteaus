"""Render both acoustic mixes, matching sample-accurate loop lengths.
Requirements in tools/score-requirements.txt. Uses ffmpeg with libmp3lame.
"""
import subprocess, random, math, collections, json
from pathlib import Path
import numpy as np
from scipy import signal
import soundfile as sf
from mido import MidiFile,MidiTrack,MetaMessage,Message,bpm2tempo
from nocturne import arrange,tempi
Hz=44100
lengths=np.array([60*3/bpm for bpm in tempi])
times=np.cumsum(np.r_[0,lengths])
size=round(times[-1]*Hz)
sample_dir=Path("checks/samples")
out=Path("art/music")
tuning={}
gain={'bass':1.17,'pizz':.91,'cello':.937,'violin':.941,'viola':.986,'bassoon':.796,
      'clarinet':.787,'flute':.692,'oboe':.642,'harp':.982,'accordion':.677,'horn':.779,'bell':.573}
program={'bass':32,'pizz':45,'cello':42,'violin':45,'viola':45,'bassoon':70,'clarinet':71,
      'flute':73,'oboe':68,'harp':46,'accordion':21,'horn':60,'bell':9}
channels=[i for i in range(16) if i!=9]
def midi(name,notes):
    f=MidiFile(ticks_per_beat=480)
    track=MidiTrack();f.tracks.append(track)
    track.append(MetaMessage('track_name',name='Nocturne - '+name.replace('-',' ').title()))
    track.append(MetaMessage('time_signature',numerator=3,denominator=4,time=0))
    for j,bpm in enumerate(tempi):
        track.append(MetaMessage('set_tempo',tempo=bpm2tempo(bpm),time=0 if j==0 else 3*480))
    track.append(MetaMessage('end_of_track',time=3*480))
    for ch,(inst,prog) in zip(channels,program.items()):
        t=MidiTrack();f.tracks.append(t)
        t.append(MetaMessage('track_name',name=inst.title()))
        t.append(Message('program_change',program=prog,channel=ch))
        events=[]
        for note in notes:
            if note.instrument!=inst:continue
            v=int(114*note.strength+12)
            events.append((round(note.time*480),v,note.pitch))
            events.append((round((note.time+note.duration)*480),0,note.pitch))
        t0=0
        for tick,v,key in sorted(events):
            t.append(Message('note_on' if v else 'note_off',channel=ch,note=key,velocity=v,time=tick-t0));t0=tick
    f.save(out/(name+'.mid'))

def filter_audio(x,kind,cut,n=2):
    return signal.sosfilt(signal.butter(n,cut,kind,fs=Hz,output='sos'),x,axis=0).astype('f')
def pitch(x,key,sr):
    # Estimate detuning from a local fit to the first five harmonics.
    hz=440*2**((key-69)/12)
    head=x[:round(sr*1.276)]
    spectrum=abs(np.fft.rfft(head*np.hanning(len(head)),n=4*sr))
    votes=[]
    for harm in range(1,6):
        lo,hi=[int(4*hz*harm*v) for v in [.9715,1.029]]
        i=lo+np.argmax(spectrum[lo:hi])
        cents=1200*math.log2(i/(4*hz*harm))
        votes.append((cents,float(spectrum[i])/math.sqrt(harm)))
    p=np.array(votes);p=p[p[:,0].argsort()]
    value=p[np.searchsorted(p[:,1].cumsum(),p[:,1].sum()*.5),0]
    return np.clip(value,-47,46)

plucks={'bass','pizz','violin','viola','harp','bell','bassoon'}
library=collections.defaultdict(list)
def load():
    for f in sorted(sample_dir.glob('*')):
        name,n=f.stem.split('-')
        raw=int(n)
        key=raw-12 if name in ['harp','accordion'] else raw
        a,sr=sf.read(f,dtype='float32',always_2d=True)
        if sr!=Hz:a=signal.resample_poly(a,Hz,sr,axis=0)
        x=a.mean(axis=1)
        x=filter_audio(x,'highpass',35 if name=='bass' else 68)
        if name=='accordion':x=filter_audio(x,'lowpass',3451)
        start=max(0,np.argmax(np.abs(x)>np.max(np.abs(x))*.093)-int(Hz*(.008 if name in plucks else .027)))
        x=x[start:]
        cents=pitch(x,key,Hz)
        tuning[f.stem]=round(float(cents),1)
        chunk=min(int(.091*Hz),len(x)//3)
        energy=np.sqrt((x[:len(x)//chunk*chunk].reshape(-1,chunk)**2).mean(axis=1))
        peak=np.percentile(energy,94 if name not in plucks else 100)
        if not np.isfinite(peak) or peak<.00001:raise RuntimeError(f)
        x*=.074/peak
        if name in ('flute','cello','oboe','horn'):x*=1.051
        library[name].append((key+cents*.01,x))
    Path('checks/tuning.json').write_text(json.dumps(tuning,indent=1))
def seconds(b):
    i=math.floor(b/3);k=i%64
    return times[k]+(i//64)*times[-1]+(b/3-i)*lengths[k]
def add(dest,x,start):
    i=start%len(dest)
    n=min(len(x),len(dest)-i)
    dest[i:i+n]+=x[:n]
    if n<len(x):dest[:len(x)-n]+=x[n:]
def construct(outside):
    name='sur-les-toits' if outside else 'apres-le-service'
    notes=arrange(outside);midi(name,notes)
    mix=np.zeros((size,2),np.float32)
    rng=random.Random(9826)
    for note in notes:
        inst=note.instrument
        point=seconds(note.time)
        length=seconds(note.time+note.duration)-point
        sustain=inst not in plucks
        attack=.003 if not sustain else .034
        head=.013 if not sustain else .027
        tail=.18 if sustain else .344
        if inst=='bell':tail=1.387
        if inst=='harp':tail=.716
        if inst=='accordion':tail=.086
        if inst in ['cello','horn']:head=.077;attack=.097;tail=.212
        if inst=='bassoon':head=.047
        key,sample=min(library[inst],key=lambda q:abs(q[0]-note.pitch))
        ratio=2**((note.pitch-key+rng.uniform(-.017,.016))/12)
        frames=min(round((length+tail+head)*Hz),int((len(sample)-2)/ratio))
        t=np.arange(frames)/Hz
        # Smooth the attacks, taper the held notes, keep pizzicato transients.
        if sustain:
            drift=.00124*np.sin(t*31.37+rng.uniform(-1,1))*(1-np.exp(-t*4))-.0039*np.exp(-t*29)
            pos=np.cumsum(ratio*(1+drift))
        else:pos=t*(ratio*Hz)
        idx=np.minimum(pos.astype(np.int32),len(sample)-2)
        v=sample[idx]+(sample[idx+1]-sample[idx])*(pos-idx)
        env=np.sin(np.minimum(1,t/attack)*1.5707963)**1.46
        decay=np.clip((frames/Hz-t)/tail,0,1)
        env*=decay*decay*(3-2*decay)
        if sustain:
            k=t/max(.08,length)
            env*=.792+.23*np.sin(np.minimum(1,k)*np.pi+.182)
            env*=.971+.033*np.sin(2*np.pi*(4.1*t+point))
        v*=env*note.strength*gain[inst]
        pan=note.pan+rng.uniform(-.037,.037)
        stereo=np.array([math.sqrt((1-pan)/2),math.sqrt((1+pan)/2)])
        add(mix,(v[:,None]*stereo).astype('f'),round((point+note.jitter-head)*Hz))
    # Early wall taps and a decorrelated diffuse hall impulse. Circular
    # convolution lets the last cadence ring into the start of the loop.
    rnd=np.random.default_rng(13773)
    x=mix.mean(axis=1)
    t=np.arange(round(2.51*Hz))/Hz
    for channel in [0,1]:
        ir=np.zeros(len(t))
        for ms,amp in [(19,.28),(27,.217),(41,.152),(52,.143),(69,.129),(96,.1)]:
            ir[round((ms+rnd.uniform(-4,4))*.001*Hz)]=amp
        diffuse=rnd.normal(0,1,len(t))*np.exp(-t*3.88)*np.clip((t-.03)*26,0,1)
        diffuse=filter_audio(filter_audio(diffuse,'lowpass',7240),'highpass',176)
        ir+=diffuse/np.linalg.norm(diffuse)*.462
        verb=signal.fftconvolve(x,ir.astype('f'))
        add(mix[:,channel],verb*.671,0)
    # Warm each filter with the preceding bar to preserve continuity.
    mix=np.concatenate((mix[-Hz:],mix),axis=0)
    mix=filter_audio(mix,'highpass',39)
    mix=filter_audio(mix,'lowpass',12900)[Hz:]
    peak=abs(mix).max()
    # Preserve dynamics while leaving plenty of space for the Foley bus.
    mix=np.tanh(mix*.949/peak)*1.018
    print(name,len(notes),'length',round(len(mix)/Hz,3),'RMS',round(20*np.log10(np.sqrt((mix**2).mean())),2),flush=True)
    dest=out/(name+'.mp3')
    intermediate='checks/'+name+'.wav'
    sf.write(intermediate,mix,Hz,subtype='PCM_24')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',intermediate,'-codec:a','libmp3lame','-b:a','144k','-metadata','title='+name.replace('-',' ').title(),'-metadata','album=A Pinch of Paris',str(dest)],check=True)
if __name__=='__main__':
    load()
    for i in (False,True):construct(i)
