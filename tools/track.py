"""Estimate the player's per-frame silhouettes on the user's local silent video.
Produces binary segmentation data only. Uses local Hugging Face model weights.
"""
import torch, cv2, numpy as np, json, time, os, sys
from pathlib import Path
from transformers import Sam2VideoModel, Sam2VideoProcessor
torch.set_num_threads(6)
cv2.setNumThreads(2)
path=Path(__file__).resolve().parents[1]
out=Path(os.getenv('MORSEL_MASKS','/private/tmp/morsel-good'))
out.mkdir(exist_ok=True)
device='mps' if torch.backends.mps.is_available() else 'cpu'
print('Device',device,flush=True)
modelid='facebook/sam2.1-hiera-tiny'
model=Sam2VideoModel.from_pretrained(modelid,local_files_only=True).to(device).eval()
processor=Sam2VideoProcessor.from_pretrained(modelid,local_files_only=True)
data=json.loads((path/'analysis/scan.js').read_text().split('=',1)[1].strip().rstrip(';'))
ts=np.array(data['frames'])
# Range starts are the times of explicit positive samples in source coordinates.
annotations=[
  (3.55,[[248,543],[284,610],[250,704]]),
  (4.508,[[250,506],[241,570],[255,607]]),
  (5.50,[[255,375],[264,445]]),
  (6.30,[[248,488],[229,521]]),
  (7.48,[[206,555],[317,553],[140,533]]),
  (8.37,[[168,548]]),
  (9.36,[[242,549]]),
  (9.84,[[239,304],[245,380]]),
  (10.33,[[265,517],[281,651],[215,401],[309,412]]),
  (10.90,[[257,368]]),
  (11.43,[[235,380]]),
  (11.68,[[193,592]]),
  (12.50,[[255,390],[251,470]]),
  (13.575,[[236,547],[256,513]]),
]
boxes={0:[159,95,344,634],.55:[0,337,277,539],1.241667:[0,253,279,565],2.058333:[0,255,258,565],2.866667:[0,197,216,563],3.55:[119,452,383,900],4.508:[167,445,319,711],5.50:[180,292,320,676],6.30:[159,425,307,643],7.48:[0,490,385,661],8.37:[49,468,238,694],9.36:[165,464,354,676],9.84:[175,239,304,481],10.33:[192,310,435,879],10.90:[209,296,335,431],11.43:[190,333,272,431],11.68:[135,546,246,636],12.50:[201,264,318,605],13.575:[182,459,305,664]}
if len(sys.argv)>1:
    annotations=json.loads(Path(sys.argv[1]).read_text())
source=cv2.VideoCapture(str(path/'analysis/reference.mp4'))
@torch.inference_mode()
def go():
    for idx,(t,pts,*extras) in enumerate(annotations):
        first=np.argmin(abs(ts-t))
        last=np.argmin(abs(ts-extras[0])) if extras else (np.argmin(abs(ts-annotations[idx+1][0])) if idx+1<len(annotations) else len(ts))
        # Native frame seeking is inaccurate for this variable-frame-rate H.264 clip.
        if source.get(cv2.CAP_PROP_POS_FRAMES)>first: source.set(cv2.CAP_PROP_POS_FRAMES,0)
        while source.get(cv2.CAP_PROP_POS_FRAMES)<first: assert source.grab()
        frames=[]
        for n in range(first,last):
            ok,frame=source.read()
            assert ok and abs(ts[n]-source.get(cv2.CAP_PROP_POS_MSEC)/1000)<.002
            frames.append(cv2.cvtColor(frame,cv2.COLOR_BGR2RGB))
        st=time.time()
        session=processor.init_video_session(video=np.stack(frames), inference_device=device, processing_device='cpu', video_storage_device='cpu')
        processor.add_inputs_to_inference_session(inference_session=session,frame_idx=0,obj_ids=1,input_boxes=[[boxes[t]]] if t in boxes else None,input_points=[[pts]],input_labels=[[[1]*len(pts)]])
        model(inference_session=session,frame_idx=0)
        areas=[]
        for res in model.propagate_in_video_iterator(session):
            mask=processor.post_process_masks([res.pred_masks.cpu()],original_sizes=[[902,514]],binarize=False)[0][0,0].numpy()
            areas.append((mask>0).sum())
            # Pixel logits are preserved for edge feathering in the renderer.
            np.save(out/('%03d.npy'%(first+res.frame_idx)),np.clip(mask*12,-127,127).astype(np.int8))
        print(round(ts[first],3),first,last,round(time.time()-st,2), [int(i) for i in areas[::6]],flush=True)
        del session,frames
        if device=='mps': torch.mps.empty_cache()
go()
