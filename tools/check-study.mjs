import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
if(!fs.existsSync('Study.html')){console.log('The study is only built with the local recording.');process.exit(0)}
fs.mkdirSync('checks',{recursive:true})
const rows=JSON.parse(fs.readFileSync('analysis/angles.json'))
const issues=[]
for(const [type,opts] of [[chromium,{channel:'chrome',args:['--use-angle=metal']}],[webkit,{}]]){
 const b=await type.launch({headless:true,...opts})
 const page=await b.newPage({viewport:{width:1280,height:860}})
 const tag=type.name()
 page.on('pageerror',e=>{console.error(e.message.slice(0,160));issues.push(e.message.slice(0,160))})
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,160))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('Online request')})
 const wait=()=>page.waitForFunction(()=>{const v=document.getElementById('film');return v.readyState>=2&&!v.seeking&&Math.abs(parseFloat(document.getElementById('time').textContent)-v.currentTime)<.027},null,{timeout:8000})
 const snap=file=>page.screenshot({path:'checks/'+file+'-'+tag+'.jpg',quality:93})
 try{
    await page.goto(pathToFileURL(resolve('Study.html')).href)
    await wait()
    const refs=await page.evaluate(()=>Array.from(document.links,a=>a.getAttribute('href')))
    for(const ref of refs)if(!ref.startsWith('https:')&&!ref.startsWith('#')&&!fs.existsSync(ref.split('?')[0]))issues.push('Missing '+ref)
    const markers=page.locator('#contact button')
    assert.equal(await markers.count(),17)
    await snap('study')
    await page.click('#next');await wait()
    assert.match(await page.textContent('#counter'),/152 of 749/)
    await page.click('#back');await wait()
    await markers.nth(11).click();await wait()
    assert.equal(await page.textContent('#beat'),'Hang on')
    await page.click('#play')
    await page.waitForFunction(()=>document.getElementById('film').currentTime>10.53,null,{timeout:6500})
    await page.click('#play')
    await page.click('#over')
    await page.focus('#split');await page.keyboard.press('ArrowRight')
    assert.equal(await page.inputValue('#split'),'51')
    await snap('compare')
    await page.click('#shape')
    await markers.nth(2).click();await wait()
    assert.equal(await page.textContent('#ratio'),rows[2].shared.toFixed(1)+'%')
    assert.ok(await page.locator('#outlines').isVisible())
    const visible=await page.evaluate(()=>{
       const data=document.getElementById('outlines').getContext('2d').getImageData(0,0,514,902).data
       return data.some((v,i)=>i%4===3&&v===222)
    })
    assert.ok(visible)
    await snap('shapes')
    await page.click('#pair')
    assert.equal(await page.locator('#outlines').isVisible(),false)
    for(let i=0;i<17;i++){
       await markers.nth(i).click();await wait()
       await page.evaluate(()=>document.getElementById('still').decode())
       assert.equal(await page.textContent('#time'),rows[i].at.toFixed(3)+' s')
    }
    console.log(tag,'17 markers and stills, movie playback, seek, stepping, wipe, local references checked.')
    await markers.nth(1).click();await wait()
    for(const width of [320,390,740,810,1030,1440]){
       await page.setViewportSize({width,height:815})
       const info=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,frames:document.querySelectorAll('.frame').length,images:[...document.images].filter(i=>!i.naturalWidth).length}))
       if(info.overflow>1||info.frames!==2||info.images)issues.push({width,...info})
       if(width===390)await snap('phone')
    }
    await page.locator('#scale').scrollIntoViewIfNeeded()
    await snap('sizes')
    await page.click('summary')
    await page.locator('td button').nth(14).click()
    await wait()
    assert.match(await page.textContent('#beat'),/sill/)
 }finally{await b.close()}
}
console.log('Issues',issues);assert.deepEqual(issues,[])
