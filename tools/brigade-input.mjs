import {play} from './kitchen-live.mjs'
import assert from 'node:assert/strict'
const [id='brigade',...args]=process.argv.slice(2)
const mobile=args.includes('touch'),safari=args.includes('webkit'),tall=args.includes('portrait')
const [width,height]=mobile?tall?[390,844]:[844,390]:[1440,900]
await play(id,async(p,shot,dir)=>{
 const click=id=>mobile?p.tap('#'+id):p.click('#'+id),key=k=>p.keyboard.press(k)
 const tick=async(n,name)=>{
    const result=await p.evaluate(n=>{
       for(let k=0;k<n;k++)paris.sample(1/60)
       paris.still(1/60,true)
       const r=paris.run,h=r.interaction
       return {paused:paris.view().paused,mode:r.chef.mode,prompt:h.prompt?.type,action:h.current?.type,ride:h.balance?.kind,
        space:r.room,active:r.cooking.active?.type,carry:h.provision?.source,
        intro:r.introduction?.name,project:paris.engine.screen({x:r.pos.x,y:r.pos.y+.121,z:r.pos.z})}
    },n)
    if(name)await shot(name,true)
    return result
 }
 const show=async()=>{
    await click('pause')
    await p.waitForTimeout(148)
    assert.ok(await p.isVisible('#meet-horst'))
 }
 const meet=async(name,action,prompt)=>{
    await show()
    if(name==='colette'){
       await shot('menu',true)
       if(!mobile){await p.hover('#meet-colette');await shot('hover',true)}
    }
    if(!mobile&&name==='linguini'){
       for(let i=0;i<4;i++)await key('ArrowLeft')
       assert.equal(await p.evaluate(()=>document.activeElement.id),'meet-linguini')
       await key('Enter')
    }else await click('meet-'+name)
    const a=await tick(19,prompt==='taste'?'cut':name)
    console.log(name,a.mode,a.prompt||'',a.carry||'')
    assert.equal(a.mode,action)
    if(prompt)assert.equal(a.prompt,prompt)
    if(action==='rat'){
       assert.equal(a.intro,name)
       assert.ok(a.project.x>.09&&a.project.x<.9&&a.project.y>.21&&a.project.y<.91,JSON.stringify(a))
    }
    assert.equal(a.paused,false)
    return a
 }
 p.setDefaultTimeout(2600);await tick(42)
 await meet('colette','rat','lesson')
 await clickOrUse()
 if(args.includes('series')){
    for(let i=0;i<9;i++)await tick(4,'board'+i)
    for(let i=9;i<18;i++)await tick(12,'board'+i)
 }
 assert.equal((await tick(args.includes('series')?9:153,'mushroom')).action,'lesson')
 await meet('skinner','rat','chives')
 await clickOrUse()
 if(args.includes('series'))for(let i=0;i<9;i++)await tick(4,'chive'+i)
 assert.equal((await tick(args.includes('series')?1:37,'tug')).ride,'chives')
 await meet('horst','rat','pot')
 await clickOrUse()
 if(args.includes('series'))for(let i=0;i<9;i++)await tick(4,'pot'+i)
 assert.ok((await tick(args.includes('series')?11:47,'swim')).prompt)
 await meet('linguini','lift')
 await tick(53,'palm')
 assert.equal((await tick(98,'hat')).mode,'cook')
 if(mobile)await click('vault')
 else await key('KeyE')
 assert.equal((await tick(60,'board')).active,'prep')
 await show()
 await click('meet-linguini')
 assert.equal((await tick(11)).active,'prep')
 await show()
 await click('salon')
 await tick(10)
 await meet('colette','rat','taste')
 await show()
 assert.ok(await p.isVisible('#brigade'))
 await p.locator('#leaves button').nth(1).click()
 assert.ok(!await p.isVisible('#brigade'))
 async function clickOrUse(){return mobile?click('use'):key('KeyE')}
},{width,height,safari,query:'?test',options:{isMobile:mobile,hasTouch:mobile}})
