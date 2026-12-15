"""An original small ensemble waltz, in two phase-aligned arrangements.

The melody, harmony, instrumentation, dynamics and conducting live here. Press
M in the game to enable the audio mix. The two master recordings also play
independently. Recreate the mixes using samples.mjs and score.py.
"""
import math, random
from dataclasses import dataclass

# Concert pitch. Each tuple contains bass, inner voices and a high extension.
harmonies = {
 'd': (38,53,57,62,64), 'd9': (38,53,60,64,69), 'a7c':(37,55,57,64,70),
 'c':(36,52,57,60,67), 'gb':(35,53,55,62,67), 'bb':(34,53,57,62,65),
 'g':(31,50,58,65,69), 'gbb':(34,55,58,62,69), 'af':(33,55,61,64,70),
 'a':(33,52,55,61,69), 'a4':(33,52,55,62,69), 'd7c':(36,54,57,62,69),
 'e-':(40,55,58,62,67), 'd6':(38,53,59,62,69), 'df':(41,50,57,62,69),
 'f':(41,53,57,60,67), 'fa':(33,53,60,65,69), 'am':(33,52,60,64,67),
 'c7':(36,52,58,60,67), 'ce':(40,55,58,60,67), 'g7':(31,53,59,62,69),
 'eb':(39,55,58,62,67), 'cd':(36,51,55,60,67), 'bf':(41,53,58,62,69),
 'f7':(41,51,57,60,65), 'b':(35,53,56,62,65), 'e7':(40,52,56,62,71),
 'ag':(43,52,57,61,69), 'dm':(38,50,57,65,69), 'ca':(33,52,57,60,65),
 'a6':(33,52,57,61,66), 'em':(40,55,59,64,67), 'gd':(38,55,58,62,65)
}
# rests are '_', digits following a slash are lengths in quarter notes.
intro = [
 ('d9','_/2 A4/0.51 C5/0.49'), ('gb','B4/1.53 G4/0.47 F4/1'),
 ('gbb','D4/1 A4/0.5 G4/0.5 F4/0.5 D4/0.5'), ('a','E4/1.5 _/0.5 E4/0.34 F4/0.33 G4/0.33')]
a = [
 ('d','A4/0.72 D5/0.28 C5/0.5 A4/0.5 F4/1'),
 ('a7c','E4/1.5 C#4/0.5 E4/0.5 G4/0.5'),
 ('c','A4/1.5 E5/0.5 D5/0.64 C5/0.36'),
 ('gb','B4/1 D5/0.5 B4/0.5 G4/0.5 F4/0.5'),
 ('bb','A4/1.91 _/0.09 F4/0.5 A4/0.5'),
 ('g','Bb4/0.5 D5/0.5 A4/0.75 G4/0.25 F4/0.5 D4/0.5'),
 ('e-','E4/0.5 G4/0.5 Bb4/0.5 D5/0.5 C5/0.5 Bb4/0.5'),
 ('a','C#5/1.5 _/0.5 A4/0.5 E4/0.5'),
 ('d9','F4/0.51 A4/0.49 E5/1.45 D5/0.55'),
 ('d7c','F#4/0.53 A4/0.47 C5/1 D5/0.5 F#5/0.5'),
 ('gbb','G5/0.74 F5/0.26 D5/0.48 Bb4/0.52 A4/0.5 G4/0.5'),
 ('a','C#5/1.52 A4/0.48 E4/0.5 G4/0.5'),
 ('bb','F4/1.5 A4/0.5 D5/1'),
 ('e-','Bb4/0.5 A4/0.5 G4/1 E4/0.5 D4/0.5'),
 ('af','C#4/0.5 E4/0.5 A4/0.5 G4/0.5 Bb4/0.5 E4/0.5'),
 ('d6','D4/2.41 _/0.59')]
b = [
 ('f','_/0.45 C5/0.55 A4/0.48 C5/0.52 F5/1'),
 ('ce','E5/1.12 D5/0.38 C5/0.5 G4/0.5 E4/0.5'),
 ('d9','A4/0.78 C5/0.22 E5/1.47 F5/0.53'),
 ('am','C5/1.5 A4/0.5 _/1'),
 ('bb','_/0.5 Bb4/0.5 D5/0.5 F5/0.5 A5/1'),
 ('b','Ab5/0.7 F5/0.3 D5/0.5 B4/0.5 Ab4/1'),
 ('f','A4/0.5 C5/0.5 F5/1 G5/1'),
 ('c7','E5/1.5 _/0.5 C5/0.5 Bb4/0.5'),
 ('fa','A4/0.5 G4/0.5 F4/0.5 A4/0.5 C5/0.5 F5/0.5'),
 ('d7c','F#5/1.24 D5/0.26 C5/0.5 A4/0.5 F#4/0.5'),
 ('g','G4/1.48 Bb4/0.52 A4/0.5 F4/0.5'),
 ('c7','E4/0.5 G4/0.5 Bb4/0.5 D5/0.5 C5/0.5 G4/0.5'),
 ('f','A4/1 C5/1 G5/0.67 F5/0.33'),
 ('ca','E5/0.5 D5/0.5 C5/0.64 A4/0.36 F4/0.5 G4/0.5'),
 ('c7','E4/0.75 F4/0.25 G4/0.47 C5/0.53 Bb4/1'),
 ('f7','A4/1.5 _/0.5 F4/0.33 G4/0.34 A4/0.33')]
c = [
 ('bb','Bb4/1 F4/0.5 A4/0.5 D5/1'),
 ('bf','C5/0.5 Bb4/0.5 A4/0.5 F4/0.5 D4/1'),
 ('eb','G4/1.5 F4/0.5 Eb4/0.5 G4/0.5'),
 ('cd','C5/1 G4/1 _/1'),
 ('gd','Bb4/1 D5/1.5 F5/0.5'),
 ('gbb','G5/0.5 F5/0.5 D5/0.5 Bb4/0.5 G4/0.5 F4/0.5'),
 ('a4','E4/1 G4/0.5 A4/0.5 D5/1'),
 ('af','C#5/1.5 A4/0.5 Bb4/0.48 C#5/0.52')]
outro=[
 ('bb','D5/1.48 A4/0.52 F4/1'),('e-','G4/0.52 E4/0.48 D4/1 Bb3/1'),
 ('a','C#4/0.74 E4/0.26 G4/0.5 Bb4/0.5 A4/1'),('dm','D4/2.1 _/0.9')]
piece=intro+a+b+c+a+outro
assert len(piece)==64
keys=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(v):
    return keys[v[0]]+(int(v[-1])+1)*12+('#' in v)-('b' in v)
def melody(bar):
    t=0
    for entry in piece[bar][1].split():
        note,span=entry.split('/')
        if note!='_':yield t,midi(note),float(span)
        t+=float(span)
    assert abs(t-3.)<.0001,bar
@dataclass(frozen=True)
class Event:
    instrument:str
    time:float
    pitch:int
    duration:float
    strength:float
    pan:float
    accent:float
    jitter:float
def tempo(i):
    section=0 if i<4 else 1 if i<20 else 2 if i<36 else 3 if i<44 else 4 if i<60 else 5
    offset= -[0,2.1,5.7,13][i%4] if i in (3,19,35,43,59,62,63) else 0
    return [110,117,127,108,121,102][section]+offset+3.17*math.sin(i*.747-.317)
tempi=[tempo(i) for i in range(64)]
pans={'bass':.29,'cello':.361,'bassoon':-.276,'clarinet':-.169,'violin':-.583,'viola':-.092,
      'pizz':.321,'flute':.117,'accordion':.077,'bell':.47,'harp':-.445,'horn':.351,'oboe':.24}
def arrange(outside=False):
    score=[]
    rnd=random.Random(94744)
    def put(instrument,beat,key,duration,volume,pan=0,accent=0):
        if volume<=0:return
        t=3*i+beat
        d=duration
        score.append(Event(instrument,t,key,d,volume*rnd.uniform(.925,1.056),
                 pans[instrument]+pan,accent,rnd.gauss(0,.0053)))
    for i,(name,line) in enumerate(piece):
        bass,lo,mid,hi,ext=harmonies[name]
        p=i%4
        soft=i<4 or 36<=i<44 or i>=60
        rippling=4<=i<20 or 44<=i<60
        density=[.914,.923,1.028,.892][p]
        density*=.729 if i<4 else .912 if i<12 else 1.041 if i<20 else 1.073 if i<36 else .692 if i<44 else .951 if i<52 else 1.096 if i<60 else .81
        if i>=60:density*=1-(i-60)*.105
        def play(inst,beat,key,dur,vol,**kwargs):
            put(inst,beat,key,dur,density*vol,**kwargs)
        # Downbeat: alternate the plucked double bass and light staccato bassoon.
        play('bass',0,bass,1.2 if soft else .838,.546 if outside else .597)
        if p in (0,2):play('pizz',.022,bass+12,.87,.306)
        if not soft and i%8 in (3,5,7) and i not in (19,59):
            after=harmonies[piece[(i+1)%64][0]][0]
            if after<bass-2:step=after+1
            elif after>bass+2:step=after-1
            else:step=mid-12
            play('bass',2.492,step,.381,.345)
        if 19<i<36 or 43<i<55:
            play('bassoon',.018,bass+12,.46,.316 if outside else .182)
            if p==1:play('bassoon',2.468,mid-12,.391,.239)
        notes=[lo,mid,hi,ext]
        if soft:
            play('harp',.018,bass+12,2.334,.341)
            for j,k in enumerate([mid,hi,ext,hi,mid]):
                play('harp',.516+.5*j,k,1.743,.238 if j%2 else .307)
            play('cello',.006,lo,2.7,.282)
            if i in (1,3,37,41,60,61):play('horn',.03,mid,2.64,.151)
        else:
            # Bass, two lightly staggered replies, then a pick-up.
            for j,beat in enumerate([.965,2.026]):
                amp=(.38 if not j else .286)*(.827 if i>=44 else .913)
                play('viola',beat,lo,.491,amp)
                play('violin',beat+.016,hi+(12 if (i%8 in (0,4) and j) else 0),.43,amp*.907)
                play('pizz',beat-.014,mid,.466,amp*.834)
                if i%4 in (1,2) and not outside:
                    play('accordion',beat-.015,mid,.383,amp*.449,pan=.42)
                if outside and i%4==0:play('harp',beat+.045,ext+12,1.565,.205)
            if i%8 in (0,2,6) or (outside and i%8!=7):
                for j,key in enumerate([mid,ext,hi]):
                   play('harp',.512+j,key,1.399,.213 if outside else .164)
            if p==3:
                for j,key in enumerate(notes):
                   play('harp',1.952+.226*j,key+12,1.462,.234+.017*j)
            if 12<=i<20 or 48<=i<60:
                play('cello',.008,lo,1.39,.241)
                play('cello',1.478,mid,1.32,.189)
        # Lead changes seats between phrases. Exterior music carries the
        # same notes on flute and upper strings to keep crossfades in time.
        if i<4:lead='clarinet'
        elif i<12:lead='flute' if outside else 'accordion'
        elif i<20:lead='clarinet'
        elif i<28:lead='flute' if outside else 'oboe'
        elif i<36:lead='violin' if outside else 'clarinet'
        elif i<44:lead='flute' if outside else 'cello'
        elif i<52:lead='oboe' if outside else 'clarinet'
        elif i<60:lead='flute' if outside else 'accordion'
        else:lead='clarinet'
        segment=list(melody(i))
        for j,(beat,key,span) in enumerate(segment):
            attack=(1 if beat<.21 else .869 if span>.37 else .702)
            length=span*(.856 if span<=.56 else .94)
            pos=key-12 if lead=='cello' else key+12 if lead=='flute' and i<20 else key
            if lead=='accordion' and length>1.811:length=1.81
            if j and j==len(segment)-1 and p==3:attack*=.813
            play(lead,beat,pos,length,attack*(.711 if lead!='accordion' else .619),accent=1)
            if lead=='violin':play('clarinet',beat+.009,key,length,.541*attack)
            if outside and j==0 and i%2==0:
                play('bell',beat+.008,key+12,2.287,.182)
            if not outside and i in (6,14,18,24,26,32,36,38,47,50,56,60) and j==0:
                play('bell',beat+.01,key+12,2.628,.132)
            if lead=='accordion' and span>=1.33:play('violin',beat+.015,key,.412,.203)
            if i in (24,32,56) and j==len(segment)-1 and span>.68:
                play('harp',beat-.191,key-2,.276,.208)
        if p==0 and i>=12 and i<60 and (i<36 or i>=44):
            play('horn',0,mid,2.482,.224 if outside else .164)
        if i in (4,12,20,28,44,52,60):
            for j,key in enumerate([lo,mid,hi,ext,hi+12]):
               play('harp',-.396+.082*j,key,1.738,.304)
    return sorted(score,key=lambda o:o.time)
if __name__=='__main__':
    for outside in [False,True]:
        print('Street' if outside else 'Restaurant',len(arrange(outside)),'notes',round(sum(180/t for t in tempi),2),'seconds')
