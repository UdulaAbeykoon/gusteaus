// Run from the repo root: npm run checkWeb -- https://host/ [--webkit] [--skip-warm]
// Compare rendered pixels, including the real postprocessing and character rigs.
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'

const [address,...flags]=process.argv.slice(2)
const remote=new URL(address)
assert.ok(['http:','https:'].includes(remote.protocol),'Pass an HTTP(S) URL')
const local=new URL('../Paris.html',import.meta.url)
const safari=flags.includes('--webkit')
const dir=fileURLToPath(new URL('../checks/webqa/'+remote.host.replace(/[^a-z0-9.-]/gi,'-')+(safari?'-webkit':'-chrome')+'/',import.meta.url))
mkdirSync(dir,{recursive:true})
const report={loads:{},frames:{},errors:[]}
const fault=message=>{report.errors.push(String(message).slice(0,500));console.error(report.errors.at(-1))}
const browser=await(safari?webkit.launch({headless:true}):chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']}))

async function test(url,baseline){
  const p=await browser.newPage({viewport:{width:1216,height:760},deviceScaleFactor:1})
  let label=baseline?'offline':'cold'
  const source=r=>new URL(r.url()).pathname.slice(0,180)
  p.on('pageerror',e=>fault(label+' '+e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))fault(label+' '+m.text())})
  p.on('requestfailed',r=>fault(label+' '+source(r)+' '+r.failure()?.errorText))
  p.on('response',r=>{if(r.status()>=400)fault(label+' '+r.status()+' '+source(r))})
  // Start timing at navigation. Exclude the loading screen's fade from time
  // to control. Do not intercept requests, which would disable the HTTP cache.
  await p.addInitScript(()=>{
    performance.setResourceTimingBufferSize?.(2000)
    requestAnimationFrame(function check(){
      const cover=document.querySelector('#cover')
      if(cover?.style.pointerEvents==='none'||cover?.hidden)performance.mark('qa-control')
      else requestAnimationFrame(check)
    })
  })
  async function ready(){
    await p.waitForFunction(()=>window.paris||document.querySelector('#fallback')?.hidden===false,null,{timeout:120000})
    await p.evaluate(()=>{
      if(!window.paris)throw new Error('Game startup failed')
      paris.freeze(true)
    })
    await p.waitForFunction(()=>document.querySelector('#cover')?.hidden&&performance.getEntriesByName('qa-control').length)
    const data=report.loads[label]=await p.evaluate(()=>{
      const files=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        .filter(e=>/^(file|https?):/.test(e.name)).map(e=>({path:new URL(e.name).pathname,
          wire:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize,end:Math.round(e.responseEnd),protocol:e.nextHopProtocol}))
      return {inputMs:Math.round(performance.getEntriesByName('qa-control')[0].startTime),
        clearMs:Math.round(performance.now()),bytes:files.reduce((s,f)=>s+(f.wire||0),0),files}
    })
    if(!baseline){
      const assets=data.files.map(f=>f.path).filter(p=>p.startsWith('/assets/'))
      assert.equal(new Set(assets).size,assets.length,'Unexpected duplicate asset request')
      assert.equal(assets.some(p=>p.endsWith('.mp3')),false,'Music requested before opt-in')
    }
    console.log(label,'input',data.inputMs+'ms','clear',data.clearMs+'ms',data.files.length,'resources',
      baseline?'file URL':(data.bytes/1048576).toFixed(3)+' MiB transferred')
  }
  url.searchParams.set('test','')
  const resp=await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000})
  if(!baseline)assert.equal(resp.status(),200)
  await ready()

  const key=k=>p.keyboard.press(k)
  async function reset(k='k'){
    await key(k)
    await p.evaluate(()=>{paris.run.clock=0;paris.still(1/60,true)})
  }
  async function frame(name,n,expected){
    const {phase,png}=await p.evaluate(n=>{
      const r=paris.run
      for(let i=1;i<=n;i++){
        paris.sample(1/60)
        if(n-i<3)paris.still(1/60,i===n-2)
      }
      return {phase:r.cooking.active?r.cooking.state:r.interaction.current?.type||r.chef.mode,
        png:document.querySelector('canvas#scene').toDataURL('image/png').split(',')[1]}
    },n)
    assert.equal(phase,expected,label+' '+name+' action')
    const data=Buffer.from(png,'base64')
    writeFileSync(dir+label+'-'+name+'.png',data)
    if(baseline)return
    const pixels=f=>sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true})
    const [a,b]=await Promise.all([pixels(dir+'offline-'+name+'.png'),pixels(data)])
    assert.deepEqual([a.info.width,a.info.height,a.info.channels],[b.info.width,b.info.height,b.info.channels],name+' resolution')
    let changed=0,peak=0,sum=0
    for(let i=0;i<a.data.length;i+=3){
      const delta=Math.max(Math.abs(a.data[i]-b.data[i]),Math.abs(a.data[i+1]-b.data[i+1]),
        Math.abs(a.data[i+2]-b.data[i+2]))
      if(delta)changed++
      peak=Math.max(peak,delta)
      sum+=delta
    }
    const mean=sum*3/a.data.length
    report.frames[name]={phase,changed,peak,mean}
    console.log(name,phase,changed,'different pixels, max',peak,'mean',mean.toFixed(6))
    // Allow tiny GPU rounding differences only.
    if(peak>2||mean>.001)fault(name+' image changed')
  }
  await reset();await frame('kitchen',18,'rat')
  await key('e');await frame('taste',58,'taste')
  await reset();await frame('reset',20,'rat')
  await key('Enter');await frame('palm',51,'lift');await frame('landing',59,'lift');await frame('chef',74,'cook')
  await key('q');await frame('hat',36,'cook')
  await key('e');await frame('board',43,'select')
  await p.keyboard.down('e');await frame('cut',34,'slice');await p.keyboard.up('e')
  await reset('j');await frame('hall',34,'rat')
  await reset('r');await frame('roof',27,'rat')
  if(!baseline&&!flags.includes('--skip-warm')){
    label='warm'
    // A second navigation reuses the cache without forcing a browser reload.
    await p.goto('about:blank')
    await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:120000})
    await ready()
  }
  await p.close()
}
try{
  await test(local,true)
  await test(remote,false)
  assert.deepEqual(report.errors,[])
  console.log('Passed',Object.keys(report.frames).length,'visual comparisons')
}finally{
  writeFileSync(dir+'report.json',JSON.stringify(report,null,2))
  await browser.close()
}
