"""12-bar vertical chase. Keep real-time motion, re-orchestrate the reprise."""
from dataclasses import replace
from pathlib import Path
import json,sys,subprocess
import numpy as np
import soundfile as sf
import soundtrack as mix
import waltz as score

root=Path('checks/reel')
plan=json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {shortCut} from './tools/demo/edit.mjs';console.log(JSON.stringify(shortCut()))"]))
N=plan['total']*800
def sprint():
    # Play a fresh take with new releases, so tails land over the right
    # chords at the jump cuts. No cutting through the sustained notes.
    bars=[5,6,7,8,9,10,13,14,17,18,21,23]
    notes=[]
    for n in score.waltz():
        b=int(n.time//3)
        if b not in bars:continue
        t=n.time+3*(bars.index(b)-b)
        if b==13 and n.instrument=='bell':t+=.963
        notes.append(replace(n,time=t))
    score.play(score.perform(notes,14.4,False),'dash.wav')

def dub(extra):
    mix.new_mix(plan['total'])
    fx=sf.read(root/'action.wav',dtype='float32')[0]
    end=np.fromfile(extra/'stereo.f32',dtype='<f4').reshape(-1,2)
    assert len(end)>=144*800
    game=np.zeros_like(mix.bed)
    for clip in plan['clips']:
        current=clip['reel']=='run'
        start=clip['start']*800
        offset=clip['sound']*800
        count=clip['length']*800
        x=(fx if current else end)[offset:offset+count].copy()
        if not current:
            x*=mix.db(8.9 if clip['label']=='flame' else 14.3)
        ease=min(611,int(.025*count))
        fade=np.sin(np.linspace(0,np.pi/2,ease))**2
        x[:ease]*=fade[:,None];x[-ease:]*=fade[::-1,None]
        game[start:start+count]+=x
    mix.swoop(.049,.417,.031,.721,.861)
    mix.swoop(7.182,.354,.037,-.47,1.273)
    mix.fabric(8.156,.021,-.129)
    mix.swoop(9.426,.416,.042,-.274,1.461)
    mix.swoop(10.827,.464,.044,.616,1.14)
    # Hot plume, sharp cut to the water, then the high end rolls away
    # over five frames as the lens crosses the surface of the soup.
    mix.pulse(12.113,.152,64,.421)
    mix.swoop(12.183,1.029,.067,-.481,.738,.427)
    mix.fabric(12.299,.031,.14,.439)
    mix.wet(13.116,.668,.025,-.096,166)
    mix.pulse(13.62,.114,79,.38)
    for j in range(8):
        t=mix.time(.103+.034*(j%3))
        x=t/np.max(t)
        f=343+227*(j%4)
        v=np.sin(2*np.pi*f*t*(1+.397*x))*np.sin(np.pi*x)**1.223*np.exp(-x*3.)
        mix.put(v,13.577+j*.092,-.557+.147*j,.059)
    o=mix.resample(root/'dash.wav')
    o+=mix.filter(o,164)*.153
    o*=mix.db(mix.automation([(0,.152),(6,-.037),(6.571,-1.471),(7.19,-.112),(8.13,-.674),
        (10.751,-.319),(10.873,-1.328),(11.91,-1.216),(12.07,-.163),(13.201,-.56),(13.573,-.955)]))
    y=o+game+mix.bed
    mute=mix.automation([(0,0),(13.596,0),(13.689,.771),(14.391,.827)])
    y=mix.filter(y+(mix.filter(y,1363)*1.081-y)*mute,33,'highpass')
    y*=mix.automation([(0,0),(.005,1),(14.191,1),(14.373,.297),(14.397,0)])
    mix.mastering(y,'dash-mix.wav')
if __name__=='__main__':
    if '--score' in sys.argv or not (root/'dash.wav').exists():sprint()
    if '--score-only' not in sys.argv:dub(root/(next((s for s in sys.argv[1:] if not s.startswith('--')),'stunt')))

