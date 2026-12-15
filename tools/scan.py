"""Measure presentation frames, make a silent study copy, and select evidence frames.

Usage: python3 tools/scan.py "/path/to/reference.mov"
Requires ffmpeg and ffprobe. The output never includes the audio track.
"""
from pathlib import Path
import csv, re, subprocess, sys, json, statistics
source = Path(sys.argv[1]).resolve()
dest = Path(__file__).resolve().parents[1] / 'analysis'
frames = dest / 'frames'
frames.mkdir(exist_ok=True, parents=True)
def run(*args, text=True):
    return subprocess.check_output(args, cwd=dest, text=text)
def probe(path):
    return json.loads(run('ffprobe','-v','error','-show_entries','stream=codec_type,width,height,duration,avg_frame_rate,r_frame_rate,nb_frames:format=duration','-of','json',path))
meta=probe(source)
video=next(t for t in meta['streams'] if t['codec_type']=='video')
def extract(*args):
    return run('ffmpeg','-v','error','-nostdin','-y','-i',source,'-map','0:v:0','-an','-map_metadata','-1',*args)
extract('-c:v','copy','-movflags','+faststart','reference.mp4')
info=probe('reference.mp4')
assert len(info['streams'])==1 and info['streams'][0]['nb_frames']==video['nb_frames']
data=extract('-vf','signalstats,metadata=print:file=-','-f','null','-')
def vals(key): return [float(x) for x in re.findall(key+r'([0-9.]+)',data)]
times=vals('pts_time:')
assert len(times)==int(video['nb_frames'])
means,changes=vals('lavfi.signalstats.YAVG='),vals('lavfi.signalstats.YDIF=')
assert len(changes)==len(means)==len(times)
with (dest/'motion.csv').open('w') as out:
    w=csv.writer(out)
    w.writerow(['frame_zero_based','time_s','mean_y_code','mean_abs_y_change'])
    w.writerows((i,t,means[i],changes[i]) for i,t in enumerate(times))
targets=[.25,1.58,2.68,3.76,4.52,5.5,6.3,7.49,8.37,9.36,9.85,10.33,10.9,11.68,12.5,13.57,14.24]
indices=[min(range(len(times)),key=lambda i: abs(times[i]-t)) for t in targets]
expr='+'.join(f'eq(n,{i})' for i in indices)
extract('-vf',f"select='{expr}'",'-fps_mode','passthrough','-q:v','2','frames/%02d.jpg')
stats={'video':video,'containerSeconds':float(meta['format']['duration']),'frames':times,'luma':means,'change':changes,'stills':indices}
(dest/'scan.js').write_text('window.scan='+json.dumps(stats,separators=(',',':'))+';\n')
print('Selected stills',[(n+1,times[i]) for n,i in enumerate(indices)])
print('Largest adjacent change',times[changes.index(max(changes))])
for a,b in [(0,3.55),(3.55,7.1),(7.1,9.55),(9.55,12.3),(12.3,12.95),(12.95,14.38)]:
    ix=[i for i,t in enumerate(times) if a<=t<b]
    print(a,b,len(ix),round(statistics.mean(means[i] for i in ix),2),round(statistics.median(changes[i] for i in ix),2))
