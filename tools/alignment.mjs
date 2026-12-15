// A registration diagnostic. Simulate small changes to the film offset to
// separate centring errors from differences in the outline. Nothing written
// here is loaded by the game. The Study reports the actual unregistered IoU.
import fs from 'node:fs'
const items=JSON.parse(fs.readFileSync('analysis/angles.json','utf8'))
const W=514,H=902
const only=process.argv.slice(2).map(Number)
const fmt=x=>x.toFixed(1)
for(const {i,source,game,shared} of items){
  if(only.length&&!only.includes(i))continue
  const {a,b}=JSON.parse(fs.readFileSync('analysis/overlays/'+String(i).padStart(2,'0')+'.json','utf8'))
  const prefix=new Int16Array((W+1)*H)
  const pixels=new Uint8Array(W*H)
  for(let j=0;j<a.length;j+=2)pixels.fill(1,a[j],a[j]+a[j+1])
  for(let y=0;y<H;y++){
    let n=0
    for(let x=0;x<W;x++)prefix[y*(W+1)+x+1]=n+=pixels[y*W+x]
  }
  const sum=Math.round((source.area+game.area)*W*H/100)
  let best=0,dx=0,dy=0
  const bx=Int16Array.from(b,(v,j)=>j%2===1?b[j-1]%W+v:v%W)
  const by=Int16Array.from(b,v=>Math.floor(v/W))
  function shift(u,v){
    let overlap=0
    for(let j=0;j<b.length;j+=2){
      let y=by[j]+v
      if(y<0||y>=H)continue
      const l=Math.max(0,bx[j]+u),r=Math.min(W,bx[j+1]+u)
      if(r>l)overlap+=prefix[y*(W+1)+r]-prefix[y*(W+1)+l]
    }
    if(overlap>best){best=overlap;dx=u;dy=v}
  }
  const cx=Math.round((source.x-game.x)*W),cy=Math.round((source.y-game.y)*H)
  for(let v=cy-23;v<=cy+23;v+=2)for(let u=cx-23;u<=cx+23;u+=2)shift(u,v)
  let x=dx,y=dy
  for(let v=y-2;v<=y+2;v++)for(let u=x-2;u<=x+2;u++)shift(u,v)
  console.log(String(i).padStart(2),fmt(shared),'→',fmt(100*best/(sum-best)),'offset per mille',Math.round(dx*1000/W),Math.round(dy*1000/H),'ideal range %',fmt((Math.sqrt(game.area/source.area)-1)*100))
}
