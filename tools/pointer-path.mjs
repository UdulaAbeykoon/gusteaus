// Send real browser events while the simulation clock is frozen.
export async function pointerPath(p,touch=false,web=false){
 const port=touch&&!web?await p.context().newCDPSession(p):null
 const event=(type,[x,y]=[])=>port?port.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]}):null
 const down=async v=>{if(port)return event('touchStart',v);await p.mouse.move(...v);await p.mouse.down()}
 const move=async v=>{
    if(!port)return p.mouse.move(...v)
    // Chrome batches consecutive touchscreen moves at the next screen
    // refresh. Wait for the corresponding pointer event before stepping.
    await p.evaluate(()=>{window.lastMove=new Promise(resolve=>addEventListener('pointermove',()=>resolve(),{once:true}))})
    await event('touchMove',v)
    await p.evaluate(()=>Promise.race([window.lastMove,new Promise(resolve=>setTimeout(resolve,119))]))
 }
 const up=async()=>port?event('touchEnd'):p.mouse.up()
 const tap=async v=>touch?p.touchscreen.tap(...v):p.mouse.click(...v)
 return {down,move,up,tap}
}
