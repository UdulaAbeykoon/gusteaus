"""Estimate floor homographies for dynamic disocclusion. Does not write video pixels."""
import cv2, numpy as np, json, os
from pathlib import Path
cv2.setNumThreads(4)
root=Path(os.getenv('MORSEL_MASKS','/private/tmp/morsel-good'))
source=cv2.VideoCapture('analysis/reference.mp4')
out=[]
def motion(a,b,ma,mb,limit):
    points=np.mgrid[16:509:16,limit:897:16].reshape(2,-1).T.astype('float32')
    good=(ma[points[:,1].astype(int),points[:,0].astype(int)]==0)
    points=points[good]
    q,st,err=cv2.calcOpticalFlowPyrLK(a,b,points,None,winSize=(23,23),maxLevel=3)
    valid=(st[:,0]!=0)&(err[:,0]<19)&(q[:,0]>0)&(q[:,0]<513)&(q[:,1]>limit-30)&(q[:,1]<901)
    valid&=mb[q[:,1].astype(int).clip(0,901),q[:,0].astype(int).clip(0,513)]==0
    if valid.sum()<22:return None
    p,q=points[valid],q[valid]
    H,k=cv2.findHomography(p,q,cv2.RANSAC,3.25)
    if H is None or k.sum()<20:return None
    ref=np.array([[255.,480.],[255,650],[255,890],[140,705],[365,705]],np.float32)
    xy=cv2.perspectiveTransform(ref[None,:,:],H)[0]
    change=xy-ref
    if (abs(change)>130).any() or abs(change[3,1]-change[4,1])>40 or np.linalg.det(H)<.1:return None
    return [round(float(x),8) for x in H.flatten()]
prev=None
for n in range(749):
    ok,img=source.read()
    if not ok: raise ValueError(n)
    if 195<=n<=491 or 667<=n:
        frame=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
        mask=cv2.dilate((np.load(root/('%03d.npy'%(411 if n==412 else n)))>-9).astype('uint8'),np.ones((19,19),'uint8'))
        H=motion(frame,prev,mask,last,462 if n<289 or n>=667 else 435) if prev is not None else None
        prev,last=frame,mask
    else:
        H,prev=None,None
    out.append(H)
Path('analysis/flow.json').write_text(json.dumps(out,separators=(',',':')))
print('Usable adjacent homographies', sum(bool(v) for v in out))
