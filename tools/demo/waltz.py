"""Au vol — 24 bars for the Paris gameplay short.

Score in concert pitch, with a 60 Hz edit, a 150 BPM pulse, and a few
accents that follow the player's gestures instead of the bar lines.
Use the game's acoustic samples in checks/samples. Sources, authors and
licences are in art/music/library.json. No reference audio or music is used.
"""
from pathlib import Path
import sys, random, math
import numpy as np
from scipy import signal
import soundfile as sf
from mido import MidiFile, MidiTrack, MetaMessage, Message, bpm2tempo
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from nocturne import Event, midi, pans
import score as kit
from score import gain, Hz, sample_dir, library, filter_audio, pitch

root=Path("checks/reel")
beat=24/60
total=24*3*beat
tempo=150
# Bass, three inner voices, colour, melody, dynamic.
chart=[
 ("D2 F3 A3 D4 E4",  "A4:0.34 D5:0.33 F5:0.33 E5:1.15 _:0.35 A4:.5", .68),
 ("A1 G3 C#4 E4 Bb4","G4:.5 C#5:.5 E5:.5 A5:.5 _:0.25 E5:.25 F5:.25 G5:.25",.77),
 ("D2 F3 A3 D4 E4",  "A5:1.43 G5:.32 F5:.5 D5:.75",1),
 ("C#2 E3 A3 C#4 G4","E5:.5 A4:.5 C#5:1.33 _:0.17 G5:.5",.93),
 ("C2 E3 A3 C4 G4",  "G5:1.24 E5:.51 C5:.5 A4:.75",1),
 ("B1 F3 G3 B3 D4",  "B4:.5 D5:.5 G5:.5 F5:.5 D5:.5 B4:.5",.96),
 ("Bb1 F3 A3 D4 F4", "A4:.5 C5:.5 F5:1.43 E5:.32 D5:.25",.96),
 ("G1 F3 Bb3 D4 G4", "Bb4:.5 D5:.5 G5:.75 F5:.25 D5:.5 Bb4:.5",1.08),
 ("C2 E3 Bb3 D4 G4", "G4:.5 A4:.5 Bb4:.5 C5:.5 D5:.5 E5:.5",1),
 ("F2 F3 A3 C4 D4",  "F5:1.36 _:0.14 C5:.5 A4:.5 F4:.5",.92),
 ("A1 F3 A3 C4 G4",  "_:.5 C5:.5 A4:.32 C5:.18 _:0.5 D5:.5 C5:.5",.67),
 ("F#2 F#3 A3 C4 D4","A4:.5 D5:.5 F#5:.5 E5:.5 D5:.5 A4:.5",.73),
 ("G1 G3 Bb3 D4 E4", "Bb4:.5 D5:.5 A5:1.44 G5:.56",.78),
 ("A1 F3 A3 C4 E4",  "F5:1.81 E5:.69 C5:.5",.58),
 ("F#2 F#3 A3 C4 D4","D5:.75 F#5:.25 A5:1 F#5:.5 E5:.5",.82),
 ("G1 F3 Bb3 D4 G4", "D5:.5 Bb4:.5 D5:1.33 _:0.17 G4:.5",.88),
 ("C2 E3 Bb3 C4 G4", "G4:.5 C5:.5 E5:.75 D5:.25 C5:.5 G4:.5",.92),
 ("A1 G3 A3 C#4 E4", "A4:.5 C#5:.5 E5:.5 A5:.5 G5:.5 E5:.5",.95),
 ("D2 F3 A3 D4 A4",  "_:.66667 D5:.42 _:0.41333 F5:.43 _:0.445 A5:.625",.86),
 ("C2 F3 A3 C4 F4",  "G5:.5 F5:.5 C5:.5 A4:.5 C5:.5 F5:.5",.957),
 ("B1 F3 G3 B3 D4",  "D5:.5 G5:.5 B5:.5 A5:.5 G5:.5 D5:.5",.975),
 ("C2 E3 Bb3 D4 G4", "E5:.5 G5:.5 Bb5:.5 A5:.5 G5:.5 E5:.5",.93),
 ("C2 E3 G3 Bb3 C4", "D5:.5 C5:.5 E5:.5 G5:.5 C6:.5 Bb5:.5",.88),
 ("F2 F3 A3 C4 D4",  "A5:.66 G5:.34 F5:1.68 _:0.32",1)
]
assert len(chart)==24
def parse(string):
    t=0
    for item in string.split():
        note,d=item.split(':')
        if note!='_':yield t,midi(note),float(d)
        t+=float(d)
    assert abs(t-3)<.00001,(t,string)
for _,mel,_ in chart:list(parse(mel))

def waltz():
    notes=[]
    r=random.Random(67419)
    walk=[33,37,40,31,38,33,34,38,40,36,33,38,36,40,40,34,37,33,38,31,31,36,40,41]
    for bar,(harmony,music,weight) in enumerate(chart):
        bass,third,fifth,root,colour=[midi(s) for s in harmony.split()]
        def add(inst,t,k,len_,power,stereo=0,lead=0):
            if power<.008:return
            pitch=midi(k) if isinstance(k,str) else k
            delay=r.gauss(0,.0037)+lead
            pan=np.clip(pans[inst]+stereo,-.91,.91)
            notes.append(Event(inst,bar*3+t,pitch,len_,power*weight*r.uniform(.946,1.054),pan,0,delay))
        def roll(inst,pitches,start=0,step=.5,length=.33,power=.4,pan=0):
            keys=pitches.split() if isinstance(pitches,str) else pitches
            for j,k in enumerate(keys):
                if k!='_':add(inst,start+j*step,k,length,power*(1.06-.21*(j%2)),pan+.029*math.sin(j))
        flight=bar in range(2,10)
        conductor=bar in (16,17,19,20,21)
        tender=bar in (11,12,13,14)
        # The bottom of the waltz. Keep the first beat articulated under
        # movement and drop the "oom-pah" out entirely at the nose touch.
        full=bar not in (0,1,10,13,18,22,23)
        if full:
            add('bass',0,bass,.669,.848)
            add('pizz',0,bass+12,.38,.604,-.16)
            if bar in (2,4,6,8,9,12,14,16,19,21):
                add('cello',0,bass+12,1.84,.341)
                add('horn',0,third,2.23,.238)
            if bar not in (9,12,14,15):
                add('bass',2.501,walk[bar],.215,.363)
            for off in [1.018,1.995]:
                power=1 if off<1.6 else .813
                add('viola',off,third,.246,.387*power,-.115)
                add('violin',off+.007,root,.31,.354*power,.134)
                add('pizz',off-.017,fifth,.276,.366*power,.169)
                if not tender:
                    add('accordion',off+.011,third,.356,.25*power,-.32)
                    add('accordion',off+.026,root,.318,.187*power,-.247)
                    add('accordion',off+.014,fifth,.357,.197*power,-.394)
            # A small alternating line between rests in the melody.
            if flight or conductor:
                roll('harp',[fifth,root,colour,root],.491,.5,.31,.284,-.1)
                add('bassoon',0,bass+12,.495,.581)
                if bar%2==1:add('bassoon',2.5,walk[bar]+12,.221,.361)
                if bar in (2,5,7,16,20):
                    add('flute',1.5,colour+12,.36,.176,.213)
        else:
            add('bass',0,bass,.63,.717 if bar!=13 else .267)
            add('harp',.038,third,.93,.525)
            add('viola',0,fifth,.463,.471)
            if bar!=18:
                add('pizz',1,third,.36,.312)
                add('harp',1.031,root,.351,.453)
                add('harp',2.046,colour,.528,.386)
        # Reeds can trade the line but never get louder than the action.
        for t,k,d in parse(music):
            a=.975 if t<.1 else .883 if d>=.5 else .824
            if bar<2:
                add('pizz',t,k-12,d*.81,.49*a,-.163)
                add('clarinet',t,k-12,d*.727,.69*a)
                add('flute',t,k,d*.781,.33*a)
                add('violin',t,k,d*.82,.54*a)
            elif flight:
                add('clarinet',t,k-12,d*.942,.672*a)
                add('flute' if bar in (2,4,7,8) else 'oboe',t,k,d*.857,.568*a)
                add('accordion',t,k-12,d*.859,.53*a,.298)
                add('violin',t,k,.83*d,.319*a)
                if d>.65:add('bell',t,k+12,.164,.196*a,.122)
            elif bar==10:
                add('bassoon',t,k-24,.256,.78*a)
                add('violin',t,k,.233,.874*a)
                add('clarinet',t,k-12,d*.79,.727*a)
            elif tender:
                add('clarinet',t,k-12,d*.982,.634*a)
                add('oboe',t,k,d*.927,.532*a)
                add('harp',t,k,d*.81,.468*a)
                if bar in (12,13):add('flute',t,k,d*.91,.326*a)
            elif bar==18:
                # Follow the three board impacts at 1312, 1332 and 1353.
                add('pizz',t,k-24,.262,.836)
                add('violin',t,k,.219,.568)
                add('bassoon',t,k-24,.227,.726)
                add('harp',t,k-12,.41,.63)
            else:
                add('accordion',t,k-12,d*.856,.481*a)
                add('clarinet',t,k-12,d*.883,.72*a)
                add('violin',t,k,.7*d,.466*a)
                if bar<18:add('oboe',t,k,d*.79,.474*a,.118)
                else:add('flute',t,k,d*.83,.486*a)
        # Particular musical gestures follow particular pieces of action.
        if bar==0:
            roll('harp','D4 F4 A4 D5 E5 D5',0,.312,.55,.502)
            add('bell',.656,'A5',.15,.317)
        if bar==1:
            roll('harp','A3 C#4 E4 G4 A4 C#5 E5 A5',1,.237,.48,.451)
            add('horn',1,'A3',1.681,.333)
        if bar in (2,4):
            add('horn',.008,colour,.93,.259,-.16)
            add('bell',0,'A5' if bar==2 else 'G5',.287,.278)
        if bar==5:roll('violin','D5 B4 G4 D4 B3 G3',.007,.501,.22,.281,.174)
        if bar==6:
            roll('harp','F3 Bb3 D4 F4 A4 Bb4 D5 F5',.34,.188,.42,.437)
            add('horn',.85,'F4',1.349,.347)
        if bar==7:
            add('bell',.985,'G6',.183,.534)
            roll('harp','G5 D5 Bb4 G4 F4 D4',1,.274,.476,.39,.223)
        if bar==8:
            add('bassoon',1.494,'C3',.419,.748)
            roll('harp','C4 E4 G4 Bb4 C5 E5 G5 Bb5',1.349,.193,.51,.403)
        if bar==9:
            add('bell',0,'A5',.29,.313)
            add('horn',.033,'A3',1.173,.359)
            add('pizz',1.463,48,.237,.62)
        if bar==10:
            roll('harp','F4 A4 C5 F5',1.168,.181,.637,.571)
            add('bell',1.47,'C6',.312,.418)
        if bar==11:
            roll('harp','A3 C4 D4 F#4 A4 C5 D5 F#5',.708,.206,.44,.413)
        if bar==12:
            add('cello',0,'G3',2.68,.303)
            roll('harp','G3 Bb3 D4 F4 G4 Bb4 D5 F5 A5',.231,.281,.538,.492)
        if bar==13:
            add('cello',0,'C4',1.938,.379)
            roll('harp','C4 F4 A4 C5 F5',.139,.135,.517,.514,.286)
            add('bell',.302,'A5',.371,.393)
            add('bell',.45,'C6',.317,.203,-.258)
        if bar==14:
            roll('harp','F#3 A3 D4 F#4 A4 C5 D5 F#5 A5',.307,.273,.409,.468)
        if bar==15:
            add('bassoon',.174,'G2',.381,.83)
            roll('violin','D4 F4 G4 Bb4 D5',1.525,.284,.347,.559)
        if bar in (16,17):
            sign=1 if bar==16 else -1
            roll('pizz',[bass+12,third,fifth,root,third,bass+12],0,.5,.319,.292,.321*sign)
        if bar==19:roll('harp','C5 A4 F4 C4 A3 F3 C3',.382,.211,.416,.446)
        if bar==20:roll('harp','B3 D4 G4 B4 D5 B4 G4 D4 B3 D4 G4 B4',0,.25,.343,.347)
        if bar==21:
            add('horn',.44,'C4',1.96,.224)
            roll('harp','G3 C4 E4 G4 Bb4 D5 E5 G5',.978,.222,.424,.379)
        if bar==22:
            roll('harp','C4 E4 G4 Bb4 D5 C5 Bb4 G4 E4 G4 C5 E5',0,.25,.356,.551)
            add('cello',0,'C3',2.553,.452)
            add('accordion',.17,'Bb3',1.628,.276)
        if bar==23:
            for j,k in enumerate([41,53,57,60,62,65,69,72,77,81]):
                add('harp',.126*j,k,.783,.57-.024*j)
            add('bass',.96,41,.48,.722)
            add('bassoon',1,53,.46,.494)
            add('cello',.017,53,1.17,.321)
            add('horn',.56,57,.773,.306)
            add('pizz',1.037,57,.384,.469)
            add('viola',1.063,60,.381,.52)
            add('accordion',1,57,.426,.374)
            add('violin',1.144,72,.34,.459)
            add('bell',1.192,84,.175,.418)
            add('bell',1.341,89,.15,.271,-.687)
    return notes


def chart_file(notes):
    file=MidiFile(ticks_per_beat=480)
    conductor=MidiTrack();file.tracks.append(conductor)
    conductor.append(MetaMessage('track_name',name='Au vol - A Pinch of Paris'))
    conductor.append(MetaMessage('set_tempo',tempo=bpm2tempo(tempo)))
    conductor.append(MetaMessage('time_signature',numerator=3,denominator=4))
    last=0
    for cut,title in [(0,'Landed'),(2,'Night run'),(9,'Window'),(10,'Taste'),(11,'Offered a hand'),(13,'Nose to nose'),(14,'Under the toque'),(18,'Cut'),(19,'Simmer'),(21,'Ladle'),(22,'Finish')]:
        tick=3*480*cut
        conductor.append(MetaMessage('marker',text=title,time=tick-last));last=tick
    conductor.append(MetaMessage('end_of_track',time=24*3*480-last))
    for i,(name,patch) in zip(kit.channels,kit.program.items()):
        tr=MidiTrack();file.tracks.append(tr)
        tr.append(MetaMessage('track_name',name=name))
        tr.append(Message('program_change',program=patch,channel=i))
        tr.append(Message('control_change',control=10,value=round(64+54*pans[name]),channel=i))
        queue=[]
        for note in notes:
            if note.instrument!=name:continue
            tick=max(0,round(480*(note.time+note.jitter/beat)))
            queue.extend([(tick,round(117*note.strength+7),note.pitch),(tick+int(note.duration*480),0,note.pitch)])
        last=0
        for tick,v,p in sorted(queue):
            tr.append(Message('note_on' if v else 'note_off',channel=i,note=p,velocity=min(127,v),time=tick-last))
            last=tick
    file.save(root/'au-vol.mid')

def voice(note,rng):
    name=note.instrument
    start=note.time*beat+note.jitter
    held=note.duration*beat
    pluck=name in kit.plucks
    peak=.021 if pluck else .035
    attack=.00242 if pluck else .027
    release=.223 if pluck else .101
    if name=='bassoon':peak=.042;release=.148
    if name=='clarinet':peak=.036;attack=.021
    if name=='flute':peak=.028;attack=.019
    if name=='accordion':peak=.021;attack=.024;release=.068
    if name=='oboe':peak=.039;attack=.026
    if name=='harp':peak=.016;release=.497
    if name=='bell':peak=.012;release=1.154
    if name in ['cello','horn']:peak=.084;attack=.079;release=.22
    if name=='bass':release=.218
    key,sample=min(library[name],key=lambda q:abs(q[0]-note.pitch))
    ratio=2**((note.pitch-key+rng.uniform(-.018,.013))/12)
    n=min(round((held+release+peak)*Hz),int((len(sample)-4)/ratio))
    t=np.arange(n)/Hz
    if pluck:
        pos=2+t*ratio*Hz
    else:
        depth=.00023 if name=='accordion' else .00107
        speed=rng.uniform(27.,35.)
        drift=depth*np.sin(t*speed+rng.uniform(-1.5,1.5))*(1-np.exp(-t*3.4))-.0036*np.exp(-t*31.)
        pos=1+np.cumsum(ratio*(1+drift))
    # Cubic interpolation, then a short breath/phrase contour.
    idx=np.clip(pos.astype(np.int32),1,len(sample)-3)
    f=pos-idx
    a,b,c,d=sample[idx-1],sample[idx],sample[idx+1],sample[idx+2]
    x=b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
    env=np.sin(np.minimum(1,t/attack)*np.pi*.5)**1.67
    r=np.clip((n/Hz-t)/release,0,1)
    env*=r*r*(3-2*r)
    if not pluck:
        env*=.825+.189*np.sin(np.minimum(1,t/max(.1,held))*np.pi+.079)
        env*=.976+.025*np.sin(np.pi*2*(5.31*t+start))
    x*=env*note.strength*gain[name]
    pan=note.pan+rng.gauss(0,.029)
    # Interaural delay is kept small enough for a phone speaker downmix.
    lag=int(.000411*Hz*abs(pan))
    offset=int((start-peak)*Hz)
    amp=[math.sqrt(.5-.5*pan),math.sqrt(.5+.5*pan)]
    return x.astype('f'),offset,amp,lag

def mixin(dest,src,start):
    a=max(0,-start);b=min(len(src),len(dest)-start)
    if a<b:dest[a+start:b+start]+=src[a:b]

def room(mix,depth):
    seed=np.random.default_rng(98286)
    mono=mix.mean(axis=1)
    t=np.arange(round(2.36*Hz))/Hz
    for i in range(2):
        ir=np.zeros(len(t))
        for ms,volume in [(14,.166),(22,.18),(28,.152),(36,.131),(49,.128),(63,.113),(81,.095),(102,.075)]:
            ir[round((ms+seed.uniform(-3.83,3.83))*.001*Hz)]=volume
        field=seed.normal(0,1,len(t))*np.exp(-t*3.73)*np.clip((t-.035)*24.,0,1)
        field=filter_audio(filter_audio(field,'lowpass',6140),'highpass',183)
        ir+=field/np.linalg.norm(field)*.599
        tail=signal.fftconvolve(mono,ir.astype('f'))
        mixin(mix[:,i],tail*depth,0)
    return mix

def perform(notes,duration=total,write_tracks=True):
    kit.load()
    n=round(Hz*(duration+.67))
    tracks=np.zeros((3,n,2),dtype='f')
    rng=random.Random(6734)
    for note in notes:
        block=0 if note.instrument in ('pizz','bass','harp','viola','violin','bell') else 1 if note.instrument in ('oboe','flute','accordion','clarinet') else 2
        x,at,amp,lag=voice(note,rng)
        for channel in range(2):
            dt=lag if amp[channel]<amp[1-channel] else 0
            mixin(tracks[block,:,channel],x*amp[channel],at+dt)
    out=[]
    for i,tr in enumerate(tracks):
        a=room(tr,[.494,.579,.741][i])
        a=filter_audio(a,'highpass',[35,153,61][i])
        a=filter_audio(a,'lowpass',[14900,12800,12400][i])
        if i==0:a+=filter_audio(a,'lowpass',169)*.147
        out.append(a)
    tracks=np.stack(out,axis=0)
    for i,name in enumerate(['strings','winds','low']):
        if write_tracks:sf.write(root/(name+'.wav'),tracks[i],Hz,subtype='FLOAT')
    return tracks
def play(tracks,filename='au-vol.wav'):
    x=tracks[0]+tracks[1]*.985+tracks[2]*1.014
    x=filter_audio(x,'highpass',35)
    y=np.tanh(x/max(.012,np.max(abs(x)))*1.049)*.993
    volume=20*math.log10(np.sqrt(np.mean(y*y)))
    print('Scores',tracks.shape,'RMS',round(volume,2),'peak',np.abs(y).max())
    sf.write(root/filename,y,Hz,subtype='PCM_24')
if __name__=='__main__':
    notes=waltz()
    print('Notes',len(notes),flush=True)
    chart_file(notes)
    play(perform(notes))

