import {playAccord} from './cuisine/accords.js'
import {crunch} from './cuisine/crunch.js'
import {tableSound} from './house/tablesound.js'
import {inLining} from './cuisine/tandem.js'
import {handles} from './cuisine/fixtures.js'
import {base} from './house/layout.js'
import {nearRiver} from './seine.js'
import insideMusic from '../../art/music/apres-le-service.mp3'
import {musicBuffer} from './assets.js'
import outsideMusic from '../../art/music/sur-les-toits.mp3'
import {random} from './map.js'
import {clamp,ease} from '../run.js'

// The ear follows the player or the live service lens. All distances are in scene
// metres, so scraping a spoon two counters away is quieter than a pawfall.
const speedOfSound=343
export function soundscape(ctx){
 const rand=random(777715),sampleRate=ctx.sampleRate
 const gain=(parent,level=1)=>{
    const bus=ctx.createGain()
    bus.gain.value=level;if(parent)bus.connect(parent)
    return bus
 }
 const master=ctx.createDynamicsCompressor()
 master.threshold.value=-10;master.knee.value=7;master.ratio.value=6;master.attack.value=.008;master.release.value=.201
 master.connect(ctx.destination)
 // The score is outside the scene. Only the listener's diegetic bus
 // crosses the waterline, including its kitchen reverb tail.
 const surface=ctx.createBiquadFilter()
 const openHz=Math.min(sampleRate*.48,21000)
 surface.type='lowpass';surface.frequency.value=openHz;surface.Q.value=-3
 surface.connect(master)
 const effects=gain(surface,0),music=gain(master,0),direct=gain(effects,.915)
 const theater=gain(effects,.21),reverb=ctx.createConvolver()
 const noise=ctx.createBuffer(1,sampleRate*4,sampleRate),raw=noise.getChannelData(0)
 for(let i=0;i<raw.length;i++)raw[i]=rand()*2-1
 reverb.normalize=false
 const ir=ctx.createBuffer(2,Math.round(sampleRate*1.21),sampleRate)
 for(let ch=0;ch<2;ch++){
   const data=ir.getChannelData(ch)
   let memory=0
   for(let i=0;i<data.length;i++){
      const t=i/sampleRate
      memory=.68*memory+.32*(rand()*2-1)
      data[i]=memory*Math.exp(-t*5.8)*.046*ease(.012,.068,t)
   }
   for(const ms of [17,29,43,51,75,99])data[Math.floor((ms+rand()*3.)*sampleRate/1000)]+=(rand()>.5?1:-1)*.223
 }
 reverb.buffer=ir;direct.connect(reverb).connect(theater)
 const score=[gain(music,0),gain(music,0)]
 let enabled=false,orchestra=false,loaded=false,pending=null
 const t0=()=>ctx.currentTime
 const param=(p,v,t=.065)=>p.setTargetAtTime(v,t0(),t)
 let mixed=-1,lastAt=-1,lastFilter=openHz,stroke=-1
 const state={ambient:'quiet',steps:0,heels:0,plate:0,events:0,plays:0,strokes:0,loops:[],error:''}
 function startScore(){
    if(pending)return pending
    pending=Promise.all([insideMusic,outsideMusic].map(async song=>ctx.decodeAudioData(await musicBuffer(song)))).then(buffers=>{
       const when=t0()+.071
       const duration=Math.min(...buffers.map(b=>b.duration))
       state.loops=buffers.map(b=>b.duration)
       buffers.forEach((clip,i)=>{
          const src=ctx.createBufferSource()
          src.buffer=clip;src.loop=true;src.loopStart=0;src.loopEnd=duration
          src.connect(score[i]);src.start(when)
       })
       loaded=true;state.plays++
    }).catch(e=>{state.error=e.message;pending=null})
    return pending
 }
 function set(on,track,paused){
    enabled=on;orchestra=track
    if(enabled||orchestra){
       if(!paused)ctx.resume().catch(()=>{})
       if(orchestra)startScore()
    }
    param(effects.gain,on?.872:0,.023)
    param(music.gain,track?.193:0,.063)
    if((!enabled&&!orchestra)||paused)ctx.suspend().catch(()=>{})
 }
 const pan=(end,side)=>{
    if(!side||!ctx.createStereoPanner)return end
    const p=ctx.createStereoPanner()
    p.pan.value=clamp(side,-.861,.861);p.connect(end);return p
 }
 // Excite a small bank of inharmonic partials, each with its own decay.
 function ring(f,vol,duration,modes,delay=0,balance=0,glide=1){
    if(vol<.00037)return
    const time=t0()+delay,dest=pan(direct,balance)
    for(let i=0;i<modes.length;i++){
       const pitch=f*modes[i]
       if(pitch>Math.min(13900,sampleRate*.44))continue
       const tone=ctx.createOscillator(),amp=gain(dest,0)
       const d=duration/(1+i*.34)
       tone.frequency.setValueAtTime(pitch,time)
       if(glide!==1)tone.frequency.exponentialRampToValueAtTime(pitch*glide,time+d*.914)
       amp.gain.setValueAtTime(.000001,time)
       amp.gain.linearRampToValueAtTime(vol/(1+i*1.423),time+Math.min(.003,d*.12))
       amp.gain.exponentialRampToValueAtTime(.000001,time+d)
       tone.connect(amp);tone.start(time);tone.stop(time+d+.004)
    }
 }
 function puff(f,vol,d,delay=0,balance=0,ratio=.68,q=.834,rise=.028){
    if(vol<.00054)return
    const src=ctx.createBufferSource(),t=t0()+delay,b=ctx.createBiquadFilter()
    src.buffer=noise;src.loop=true;b.type='bandpass';b.Q.value=q
    b.frequency.setValueAtTime(f,t)
    b.frequency.exponentialRampToValueAtTime(Math.max(48,f*ratio),t+d)
    const a=gain(pan(direct,balance),.000001)
    a.gain.setValueAtTime(.00001,t)
    a.gain.linearRampToValueAtTime(vol,t+Math.min(d*.317,rise))
    a.gain.exponentialRampToValueAtTime(.00001,t+d)
    src.connect(b).connect(a)
    src.start(t,rand()*3.581);src.stop(t+d+.007)
 }
 function air(f,type,q,position,rate){
    const src=ctx.createBufferSource(),b=ctx.createBiquadFilter(),a=gain(pan(direct,position),0)
    src.buffer=noise;src.loop=true;src.playbackRate.value=rate
    b.type=type;b.Q.value=q;b.frequency.value=f
    src.connect(b).connect(a);src.start(0,rand()*2.958)
    return (volume,freq)=>{
       param(a.gain,volume,.138)
       if(freq)param(b.frequency,freq,.123)
    }
 }
 const draught=air(534,'lowpass',.426,-.14,.961)
 const roof=air(643,'bandpass',1.838,.35,.743)
 const range=air(2574,'highpass',.815,.118,1.08)
 const water=air(1351,'bandpass',1.13,-.43,.594)
 const hiss=air(4193,'bandpass',.839,-.27,1.101)
 const tumble=air(256,'bandpass',1.836,.17,.339)
 const clink=[1,1.612,2.383,3.135,4.108],china=[1,1.47,2.79,3.404]
 const pot=[1,1.588,2.711,3.94,4.74],round=[1,1.113,1.83]
 let heel=-1,spoonCycle=-1,nextBoil=0,handstep=0
 let tap=-1,nextSpoon=0,nextFire=0,nextChime=0,nextStir=0,nextTap=0,previousSniff=0
 function event(kind,data){
    if(!enabled)return
    state.events++
    switch(kind){
     case 'rustle':
        puff(877,.169,.404,.01,.084,data?1.31:.744,1.23,.094)
        puff(3167,.033,.367,.111,-.051,.781,.89,.071)
        break
     case 'hat':{
        if(data==='play'||data==='land'){
           puff(291,.166,.257,0,-.075,1.65,.745,.012)
           ring(117,.057,.168,round,.011,.03,.794)
        }else{
           const lift=data==='enter'?.694:.158
           puff(663,.127,.352,0,-.134,3.244,1.48,.036)
           puff(4492,.038,.291,lift,.13,.53,.913,.059)
           puff(1139,.181,.537,lift+.033,.139,.426,1.114,.11)
        }
        break}
     case 'touchNoses':
        puff(1042,.134,.201,0,.066,1.74,.83,.003)
        puff(2783,.031,.182,.11,-.025,.612,1.429,.049)
        ring(941,.024,.096,round,.017,.038,.785)
        ring(1409,.017,.093,round,.089,-.063,.615)
        break
     case 'chirp':{
        puff(2773,.059,.141,.003,.018,1.135,1.389,.041)
        ring(1516,.027,.121,round,.031,.016,1.209)
        ring(1926,.021,.136,round,.092,.015,.749)
        ring(1798,.014,.168,round,.404,-.06,.716)
        break}
     case 'dial':{
        const side=(data-1.5)*.081
        puff(2172,.099,.106,0,side,.681,1.71,.003)
        ring(554+data*61,.037,.112,china,.011,side,.922)
        ring(218,.031,.098,round,.057,side,.83)
        ring(963+data*74,.023,.132,clink,.269,side)
        break}
     case 'light':
        ring(1816,.029,.174,clink,.003,.211)
        puff(451,.221,.381,.036,-.103,.584,1.285,.072)
        puff(2611,.048,.424,.071,.143,.671,.818,.083)
        break
     case 'oven':
        ring(134,.043,.254,pot,.003,-.071,.869)
        puff(471,.139,.625,.043,.163,1.871,3.62,.183)
        ring(data?268:329,.019,.326,[1,2.36,4.35],.131,.121,data?.726:1.026)
        break
     case 'drawer':
        puff(data?541:402,.238,.74,.026,-.095,data?.63:1.589,.953,.129)
        for(let i=0;i<4;i++)ring(1173+963*rand(),.009,.187,clink,.081+.067*i,.114)
        break
     case 'close':{
        const iron=data==='oven'
        ring(iron?114:179,.059,.21,iron?pot:round,0,-.037,.691)
        puff(iron?658:408,.217,.181,0,-.131,.482,.834,.006)
        if(iron)ring(896,.027,.219,clink,.031,-.168)
        break}
     case 'breath':
        puff(1217,.105,.831,0,.047,1.216,.811,.173)
        puff(3976,.073,.631,.061,-.042,.906,.631,.101)
        break
     case 'bubbles':
        ring(591+119*rand(),.021,.227,round,.013,-.047,1.77)
        puff(3911,.044,.123,.007,-.034,.86,.72,.007)
        break
     case 'pop':{
        const k=clamp(data/.092),p=rand()*.371-.186
        ring(1267-864*k,.014+.014*k,.068,round,.002,p,1.896)
        puff(4834,.049+.099*k,.039,0,p,.441,.67,.001)
        break}
     case 'tap':
        ring(987,.021,.142,clink,.005,.169)
        puff(2114,.068,.176,.013,.166,data?.47:1.611,2.473,.039)
        if(!data)for(let i=0;i<3;i++)ring(633+119*rand(),.021,.104,round,.26+.193*i,.217,1.612)
        break
     case 'rattle':{
        const chinaWare=data==='plate',metal=['aiguiere','whisk','pan'].includes(data)
        if(metal||chinaWare){
           const tone=chinaWare?1361:data==='whisk'?957:463
           for(let i=0;i<5;i++){
              ring(tone*(.891+rand()*.218),.054/(1+i*.291),.467,chinaWare?china:pot,.013+i*.078,.127-.066*i)
              puff(2414,.044,.051,.018+i*.083,.123)
           }
        }else for(let i=0;i<3;i++)puff(2421,.131,.431,.016+.247*i,.127,.298,.751,.061)
        break}
     case 'flour':
        puff(297,.203,.191,0,-.066,1.67,1.367,.013)
        puff(3797,.114,.83,.036,.071,.319,.481,.111)
        puff(863,.111,.662,.123,.129,.254,.557,.034)
        break
     case 'pluck':{
        const snap=data==='snap',pull=data==='pull'
        puff(snap?2856:2237,pull?.033:snap?.213:.07,snap?.073:.217,0,-.11,.83,.514,.007)
        puff(snap?573:716,pull?.046:.101,snap?.095:.131,.018,.17,1.477,.649,.005)
        if(pull||snap)ring((snap?791:307)+rand()*77,snap?.036:.011,.153,[1,2.637,3.941],.01,.08,snap?.334:1.673)
        break
     }
     case 'ticket':
        puff(1730,.038,.237,0,-.17,.621,.578,.014)
        ring(615,.032,.064,round,.091,.005,2.319)
        ring(data?1172:831,.028,.085,round,.103,.061,1.741)
        break
     case 'favourite':
        for(const [i,f] of [622.25,783.99,932.328,1244.508].entries())
           ring(f,.029-.003*i,.403,round,.173*i-.28,.083*i,1.968)
        break
     case 'paper':{
        const d=data?1:-1
        puff(1830,.039,.284,0,-.284*d,.661,.546,.057)
        puff(4311,.041,.36,.061,.083*d,.62,.851,.087)
        puff(1130,.042,.18,.188,.271*d,.446,1.346,.026)
        break
     }
     case 'scoop':
        ring(321,.041,.138,round,.208,-.026,1.684)
        ring(548,.029,.127,round,.242,.199,1.513)
        puff(773,.112,.32,.233,.099,.443,1.126,.079)
        break
     case 'pick':puff(2819,.071,.26,.293,.14,.491,.716,.032);break
     case 'flick':
        puff(820,.086,.132,0,.07,2.91,.86,.016)
        puff(3142,.037,.116,.034,.193,.32,1.21,.037)
        break
     case 'grain':{
        const salt=data==='salt'
        for(let i=0;i<16;i++){
           const onset=rand()*.329+.037
           puff((salt?4428:2239)+rand()*2376,.078*(1-onset*1.87),.041+rand()*.057,onset,rand()*.301-.151,.784,2.34,.0011)
        }
        puff(salt?4681:2680,.056,.524,.018,.018,.877,.854,.095)
        break}
     case 'whiff':
        puff(932,.11,.399,.244,.035,2.193,.877,.109)
        puff(2446,.057,.21,.343,-.14,1.425,1.29,.08)
        if(data){
           puff(1429,.144,.57,.616,.08,2.238,.991,.166)
           puff(454,.149,.53,.599,.011,1.699,1.833,.179)
        }
        break
     case 'gust':
        puff(740,.167,.422,0,.036,.48,.68,.047)
        puff(2577,.091,.366,.004,.216,.479,.88,.036)
        break
     case 'sneeze':
        puff(871,.197,.091,0,-.062,1.34,.72,.004)
        puff(3990,.292,.169,.029,.071,.51,1.12,.008)
        puff(1162,.146,.096,.083,.034,1.82,.81,.01)
        break
     case 'sample':{
        if(data==='dip'||data==='replace'){
           puff(419,.121,.301,0,-.117,1.763,.773,.031)
           ring(376,.034,.168,round,.083,-.17,1.726)
        }else if(data==='lift'){
           puff(786,.084,.243,0,-.187,.489,.867,.047)
           ring(641,.029,.198,round,.171,-.191,1.954)
        }else if(data==='pinch'){
           for(let j=0;j<7;j++)puff(3231+1399*rand(),.016+.013*rand(),.034,.017*j,.179,.613,1.891,.003)
        }else if(data==='blow'){
           puff(1723,.084,.572,0,.062,.553,.638,.118)
           puff(469,.189,.493,.019,.044,.716,1.433,.153)
           puff(2729,.026,.391,.003,.087,.974,.396,.106)
        }else if(data==='sip'){
           puff(781,.156,.368,0,.09,2.358,1.993,.084)
           puff(1811,.047,.29,.032,.094,.67,2.417,.097)
           ring(311,.024,.083,round,.228,.131,1.743)
        }else if(data==='swallow'){
           puff(579,.129,.145,0,.083,.526,1.117,.044)
           puff(286,.133,.181,.093,.076,1.889,1.946,.029)
        }else if(data.exact||data.mild){
           puff(636,.077,.491,0,.049,.588,.961,.117)
           puff(232,.093,.441,.02,.061,.736,2.104,.103)
        }else if(data.kick||data.sharp){
           puff(data.kick?1847:823,.103,.169,0,.093,.634,1.12,.048)
           puff(716,.077,.251,.053,.063,.61,.551,.027)
        }
        break
     }
     case 'accord':playAccord(data,ring);break
     case 'taste':{
        if(crunch(data,puff,ring,round,rand))break
        if(data.shape==='broth'||data.shape==='cream'){
           puff(1181,.139,.294,0,.013,2.16,1.271,.093)
           ring(473,.032,.133,round,.271,-.079,1.524)
           puff(472,.19,.092,.31,.041,1.66,.426,.019)
           break
        }
        if(['flaky','bread','lemon','jam','meringue','berry','souffle','crepe'].includes(data.shape)){
           const pastry=data.shape==='flaky'||data.shape==='bread'||data.shape==='meringue'
           for(let j=0;j<13;j++){
              const at=(j%3)*.214+rand()*.051
              puff((pastry?3811:1774)+rand()*2100,.056+rand()*.06,.013+.031*rand(),at,.091-.171*rand(),.651,1.67,.001)
           }
        }
        const f=['scallop','mousse','berry'].includes(data.shape)?1247:2826
        for(let i=0;i<3;i++){
           const at=i*.214,fall=1-.182*i
           puff(f,.128*fall,.057,at,-.04,.746,.78,.0024)
           puff(569,.183*fall,.136,at+.022,.022,2.21,1.361,.006)
           puff(3188,.061*fall,.094,at+.041,.05,.449,1.86,.011)
           ring(321+63*rand(),.015*fall,.06,round,at+.036,.05,.552)
        }
        break}
     case 'eddy':
        puff(577,.183,.656,0,-.124,.42,1.923,.091)
        for(let i=0;i<9;i++){
           const s=rand()
           ring(287+304*s,.034-.011*s,.15+.09*s,round,.052*i+.037*s,.26-.062*i,1.684+.56*s)
        }
        break
     case 'linen':
        puff(1448,.157,.31,.024,.082,.43,1.02,.083)
        puff(681,.117,.322,.117,-.088,1.64,1.21,.11)
        if(!data){
           puff(293,.112,.592,.323,.026,.534,.82,.142)
           puff(2058,.058,.744,.816,-.024,.414,.93,.174)
        }
        break
     case 'spring':
        puff(671,.084,.149,.267,.027,1.11,1.74,.031)
        ring(815,.023,.172,clink,.332,.022,.778)
        puff(1164,.149,.386,.361,-.057,.369,4.23,.117)
        break
     case 'twang':
        ring(303,.079,.728,[1,1.031,2.869,4.583],0,.041,2.168)
        ring(1092,.037,.551,clink,.038,-.143,1.327)
        puff(921,.226,.316,.007,.062,2.143,1.351,.047)
        for(let i=1;i<=6;i++)ring(566-32*i,.032/i,.227,pot,.079*i,-.054,1-.167/i)
        break
     case 'jar':
        ring(1346,.037,.266,china,.037,-.09)
        puff(1492,.137,.137,.078,-.089,.348,.77,.004)
        ring(1046,.049,.347,china,.968,.164)
        break
     case 'batter':
        // Copper against the saucer, a thick pour, then a long wet hiss.
        ring(996,.038,.229,clink,0,.181)
        puff(521,.189,.476,0,.116,1.822,1.104,.043)
        puff(2619,.131,1.581,.057,.086,1.46,.512,.18)
        for(let i=0;i<8;i++)puff(731+rand()*2239,.074,.056,.044+i*.069,.118,.61,1.214,.013)
        break
     case 'crackle':{
        const side=.178*Math.sin(9.42*data)
        puff(3631,.126,.813,.0,side,1.268,.511,.057)
        for(let i=0;i<7;i++)puff(2131+rand()*5461,.044,.029,.047*i+rand()*.03,side,.6,.551,.002)
        break}
     case 'flip':{
        if(data==='wind'){
           ring(367,.051,.352,pot,.016,-.186,.934)
           puff(1252,.161,.392,.023,-.224,1.86,.611,.038)
        }else if(data==='air'||data==='rescue'){
           puff(762,.196,.741,.006,-.104,3.76,.868,.094)
           puff(263,.203,.411,0,-.169,2.947,.621,.094)
        }else{
           puff(446,.281,.156,0,-.146,.419,1.217,.001)
           puff(2037,.186,.301,.013,-.097,.473,.532,.007)
           ring(data==='rim'?441:302,.043,.416,pot,.025,-.144)
           if(data==='clean')ring(1371,.021,.332,china,.187,.189)
           else if(data==='rim')puff(4198,.123,.714,.097,.159,.273,1.38,.051)
        }
        break}
     case 'fold':
        puff(2831,.097,.547,.102,.067,.56,.923,.071)
        ring(662,.024,.169,clink,.058,.189)
        puff(397,.172,.133,.61,.068,1.31,1.422,.006)
        break
     case 'glaze':
        puff(461,.147,.761,.327,.137,1.823,1.036,.054)
        for(let i=0;i<9;i++)ring(669+899*rand(),.013,.152,round,.361+.079*i,.076,.519)
        ring(831,.038,.513,china,1.64,.276)
        break
     case 'flambe':
        puff(231,.293,1.31,.001,.09,2.391,.618,.097)
        puff(813,.261,1.77,.049,-.112,.261,1.127,.185)
        puff(3617,.117,1.217,.064,.083,.351,.43,.117)
        for(let j=0;j<14;j++)puff(1161+2493*rand(),.049,.083,.093+j*.103,.28*rand()-.14,.374,.67,.004)
        break
     case 'layer':{
        const a=(data-3)*.052
        puff(719,.131,.129,.003,a,.849,1.687,.007)
        ring(1391+rand()*217,.026,.13,clink,.019,a,.68)
        for(let i=0;i<4;i++)puff(2916+1784*rand(),.047,.093,.04+i*.043,a,.562,.951,.004)
        break}
     case 'sear':
        puff(4534,.154,.837,0,.087,.629,.37,.074)
        puff(2007,.103,.557,.01,-.061,1.174,.417,.067);break
     case 'baste':{
        const a=.214*Math.sin(data*7.14)
        puff(3644,.104,.487,.013,a,.717,.349,.031)
        puff(1003,.073,.113,.019,a,1.63,1.762,.003)
        for(let j=0;j<6;j++)puff(3534+4012*rand(),.034,.021,.033*j,a,.45,.58,.001)
        break}
     case 'cut':{
        const tone=.919+.15*rand()+.011*data
        puff(2961,.239,.049,0,-.16,.399,.783,.002)
        ring(198*tone,.098,.184,[1,1.588,2.767,4.121],.003,-.156,.79)
        ring(1981*tone,.026,.128,clink,.008,-.17)
        puff(1231,.104,.081,.014,-.143,.387,1.614,.002)
        puff(3476,.042,.11,.094,.011,.544,.91,.013)
        break}
     case 'bump':case 'select':
        puff(814,.117,.161,0,.139,1.693,1.246,.009);break
     case 'rollOut':
        puff(716,.148,.124,0,.112,.586,1.171,.023)
        ring(357,.039,.104,round,.012,.214,.614)
        puff(1963,.063,.117,.031,-.041,1.368,.793,.013)
        break
     case 'clatter':{
        const hard=data.kind==='cruet',q=.42+.59*data.value
        if(hard||data.kind==='jug'||data.kind==='prepCup'){
           const note=(hard?691:1211)*(.942+.142*rand())
           ring(note,.073*q,.529,hard?clink:china,.002,.141)
           ring(319,.046*q,.207,round,0,.133)
           puff(3229,.176*q,.073,.001,0,.578,.871,.001)
        }else puff(267,.327*q,.127,0,.131,.578,.823,.004)
        break}
     case 'gather':case 'plate':
        ring(1237,.043,.423,china,.01,.161)
        puff(1472,.094,.281,.018,.277,.413,.911,.051);break
     case 'spill':case 'pour':case 'splash':{
        const spill=kind==='spill',amount=kind==='splash'?clamp(data,.28,1.31):1
        const fall=spill?.073:.026
        puff(718,.209*amount,.219,0,-.119,2.08,1.662,.017)
        for(let i=0;i<9;i++){
           const balance=.35*rand()-.167
           const first=i*fall
           const v=amount*(1-.094*i)
           puff(1416+rand()*2359,.146*v,.218,first,balance,1.388,.98,.017)
           ring(243+rand()*512,.021*v,.121,round,first+.052,balance,1.477)
        }
        break}
     case 'erase':
        puff(1729,.058,.293,0,.123,.28,1.84,.086)
        break
     case 'pipe':{
        const at=clamp(5.02*data.x,-.47,.47)
        if(data.spice===1){
           puff(721,.07,.141,0,at,.57,1.683,.048)
           ring(418+rand()*91,.007,.094,round,.023,at,1.51)
        }else for(let i=0;i<4;i++)puff(3331+rand()*2341,.027,.054,i*.021,at,.712,.762,.004)
        break
     }
     case 'season':{
        for(let i=0;i<5;i++)puff(5444+rand()*2114,.041,.069,.214+i*.067,-.096,.64,1.24,.003)
        ring(551,.029,.37,pot,.856,-.147)
        puff(1359,.193,.487,1.779,.211,.342,1.193,.11)
        break}
     case 'passBell':{
        puff(3617,.132,.069,0,-.219,.687,.971,.002)
        ring(1293,.114,2.843,[1,1.0041,2.671,4.16,5.813],.003,-.128)
        ring(486,.032,.183,pot,.018,-.132)
        break}
     case 'jump':
        puff(1121,.117,.126,0,.03,2.137,.513,.009);puff(4874,.024,.097,.018);break
     case 'land':{
        const a=clamp(data/14,.3,1)
        ring(134+rand()*54,.083*a,.179,round,0,0,.527)
        puff(673,.138*a,.139,0,.02,.43,.892,.004)
        puff(2852,.069*a,.117,.011)
        break}
     case 'swing':
        puff(432,.119,.482,0,-.137,5.29,.848,.126)
        ring(284,.019,.39,[1,2.017,3.133,4.667],.016,.245,1.419);break
     case 'catch':
        ring(958,.041,.382,[1,1.01,2.053,3.57],0,0,.839)
        ring(187,.065,.223,round,0,0,1.73)
        puff(2034,.101,.181,0,0,.447,.872,.002);break
     case 'release':
        ring(534,.018,.531,[1,2.026,3.097],0,-.343,.847)
        puff(1939,.153,.354,.017,.244,.147,.816,.083);break
     case 'water':
        for(let i=0;i<9;i++)puff(771+rand()*1783,.12,.275+rand()*.527,i*.041,rand()-.5,1.772,.94,.028)
        break
     case 'lift':
        puff(548,.159,.67,0,0,.362,1.87,.207)
        for(let i=0;i<5;i++)ring(297+rand()*71,.026,.097,pot,i*.071)
        break
     case 'bell':
        ring(814,.109,2.431,[1,1.012,2.731,4.044,5.566],0,.18)
        ring(386,.023,.791,pot,.016,0)
        puff(796,.111,.581,.139,0,2.273,1.66,.201)
        break
     case 'warp':servicePhase=-1;mixed=-1;previousSniff=0;break
    }
 }
 function step(run){
    const walking=run.ground||run.walling
    const foot=Math.floor(run.stride/Math.PI)
    if(!walking||run.speed<.147&&!run.walling||run.sliding||tap===foot){tap=foot;return}
    tap=foot;state.steps++
    const s=tap%2===0?-.164:.164
    const v=(.839+.321*rand())*clamp(run.pace*.798,.361,1)
    const surface=run.walling?'wall':run.surface
    const crisp=['prep','counter','range','glass','plate','copper','salver','cloche'].includes(surface)
    const soft=!crisp&&run.room==='dining'||surface==='canvas'||surface==='linen'||surface==='seat'
    const timber=run.supportBlock?.berth&&['deck','gangway','table','awning'].includes(surface)
    const tone=soft?298:timber?429:crisp?1214:719
    const f=tone*(.963+.11*rand())
    const vol=(soft?.057:crisp?.099:.079)*v
    puff(f,vol,.075,0,s,.76,1.27,.002)
    puff(f*2.19,vol*.73,.044,.009+rand()*.007,-s,.641,.941,.001)
    if(crisp){
        const bell=surface==='plate'||surface==='glass'||surface==='salver'
        ring((bell?1243:692)*(.924+.102*rand()),bell?.014*v:.008*v,bell?.18:.094,bell?china:pot,0,s)
    }else if(timber){ring(157+rand()*61,v*.026,.108,round,0,s,.611)}
    else if(!soft)ring(211+rand()*81,v*.014,.077,round,0,s,.731)
    if(run.pace<3.2&&run.pace>.65)puff(tone*1.77,.041*v,.039,.027+rand()*.013,s,.81,1.217,.004)
 }

 const orderSound=tableSound({rand,puff,ring,china,round,clink},state)
 let servicePhase=-1
 function service(run,attenuation,to,p){
    const f=run.map.house.serviceFrame?.(),q=f?.q??-1
    const last=servicePhase
    servicePhase=q
    if(last<0||q<=last||q-last>.508)return
    // The heel lands before the forefoot rolls down. Carpet absorbs
    // most of the treble. Stopping in the lane stops these sounds too.
    if(Math.floor(last-.438)!==Math.floor(q-.438)){
       const foot=f.feet[Math.floor(q-.438)%2?0:1]
       const gain=attenuation(foot.x,base,foot.z,2.41)*f.work
       if(gain>.023){
          const s=to(foot.x,foot.z),d=Math.hypot(foot.x-p.x,foot.z-p.z)/speedOfSound
          state.heels++
          puff(184+52*rand(),.117*gain,.163,d,s,.59,.927,.0047)
          ring(107+11*rand(),.019*gain,.164,round,d,s,.62)
          puff(563+101*rand(),.078*gain,.229,d+.042,s,.68,.791,.023)
       }
    }
    for(const at of [33.073,40.19]){
       if(q<at||last>=at)continue
       const x=f.x+f.tray.z*Math.sin(f.yaw)+f.tray.x*Math.cos(f.yaw)
       const z=f.z+f.tray.z*Math.cos(f.yaw)-f.tray.x*Math.sin(f.yaw)
       const gain=attenuation(x,base+f.tray.y,z,3.578)*(at<36?.451:1),s=to(x,z)
       const d=Math.hypot(p.x-x,p.z-z)/speedOfSound
       state.plate++
       ring(884,.041*gain,.268,china,d,s)
       ring(472,.038*gain,.673,pot,d+.009,s)
       ring(1187,.019*gain,.372,clink,d+.043,s)
       puff(1879,.091*gain,.146,d,s,.72,.918,.002)
    }
 }
 function update(run){
    if(!enabled&&!orchestra)return
    const now=t0()
    const listener=run.cooking.following?.listener||run.cooking.tableEar
    const p=listener||run.pos,yaw=listener?.yaw??run.yaw
    const room=listener?.room||run.room,inside=!!room,cooking=room==='kitchen',hall=room==='dining'
    if(orchestra){
       const blend=inside?1:0
       if(blend!==mixed){
         param(score[0].gain,blend,.478);param(score[1].gain,1-blend,.478)
         mixed=blend
       }
    }
    if(!enabled)return
    const chef=run.chef,work=run.cooking
    const swim=run.broth.dive,depth=swim?.filter||0
    const cloth=chef.inControl&&!work.following?inLining(chef,work.workWeight):0
    const filter=openHz*Math.pow(813/openHz,depth)*Math.pow(Math.min(openHz,3640)/openHz,cloth)
    if(lastFilter!==filter){
       param(surface.frequency,filter,.026)
       lastFilter=filter
    }
    if(depth>.5){
       // Front paws alternate in the same phase as the swim rig.
       const n=Math.floor(swim.stroke/Math.PI)
       if(n!==stroke){
          stroke=n;state.strokes++
          const side=(n%2?.37:-.37)*Math.cos(run.yaw-run.facing)
          const strength=.34+.55*swim.push+.39*swim.strokePower
          puff(286,.276*strength,.424,.014,side,.452,1.463,.073)
          ring(229+153*rand(),.017*strength,.149,round,.093,-side,1.53)
       }
    }else stroke=-1
    if(chef.inControl){
       const foot=Math.floor(chef.stride/Math.PI)
       if(heel!==foot&&chef.speed>.31){
          const vol=clamp(chef.speed/2,.342,1.12),pan=foot%2?.236:-.236
          puff(216,.171*vol,.161,0,pan,.476,1.177,.007)
          ring(147+21*rand(),.036*vol,.138,round,.011,pan,.681)
          puff(1477,.057*vol,.186,.037,pan,.581,.782,.024)
       }
       heel=foot
       if(work.state==='stir'&&Math.abs(work.motion)>.15){
          const k=Math.floor(work.angle/Math.PI)
          if(k!==spoonCycle){
             const s=.231*Math.cos(work.angle)
             puff(772,.196,.492,0,s,2.093,.917,.098)
             puff(2624,.049,.421,.093,-s,.481,.71,.074)
             ring(496+53*rand(),.018,.253,pot,.129,s)
             spoonCycle=k
          }
       }
    }else if(run.broth.inside){
       if(now>handstep&&run.speed>.16&&depth<.5){
          puff(1469,.096,.22,0,.12,1.614,.67,.029)
          handstep=now+.241
       }
    }else step(run)
    const valve=run.interaction.current?.type==='dial'?run.interaction.current.site:null
    const onRing=run.broth.inside||work.current
    const rolling=valve?run.broth.heat.rings[valve.i].warmth:onRing?run.broth.pans[onRing.i??onRing.id]?.fire?.warmth??1:0
    if(cooking&&rolling>.107&&now>nextBoil){
       const s=.567*rand()-.27
       ring(245+313*rand(),(.008+rand()*.006+.011*depth)*rolling,.112+.074*depth,round,0,s,1.473+.461*depth)
       puff(1171,.041*rolling,.097,.011,s,1.892,1.72,.008)
       nextBoil=now+(.067+rand()*.174)/rolling
    }
    if(run.sniff>.143&&previousSniff<=.143){
        for(const start of [.087,.332,.596])puff(2731,.053,.219,start,.033,1.774,1.292,.064)
    }
    previousSniff=run.sniff
    if(run.sliding&&now>=nextTap){
       puff(4351,.066,.131,0,rand()-.5,1.847,.719,.007)
       ring(581+rand()*791,.013,.158,pot,0,rand()-.5)
       nextTap=now+.085+.103*rand()
    }
    // Mix the distant, continuous layers a little more slowly than the action.
    if(now-lastAt<.031)return
    lastAt=now
    state.ambient=room||(run.sliding?'gutter':p.y>8?'roof':Math.abs(p.z+40)<12||nearRiver(p.z,6)?'river':'street')
    param(theater.gain,hall?.457:inside?.344:.111,.218)
    const attenuation=(x,y,z,k=2.21)=>k*k/(k*k+(p.x-x)**2+(p.y-y)**2+(p.z-z)**2)
    const to=(x,z)=>clamp((x-p.x)*Math.cos(yaw)+(z-p.z)*Math.sin(yaw),-3,3)*.268
    if(inside)service(run,attenuation,to,p)
    else servicePhase=-1
    orderSound(inside?work.orders:null,p,attenuation,to,run.clock)
    const wind=clamp(Math.hypot(run.speed,run.vel.y)/28)
    const fly=run.diving?1:0
    const high=ease(3,36,p.y)
    const gusto=1+.189*Math.sin(run.clock*1.439)+.081*Math.cos(run.clock*.763)
    draught(inside?.029:(.074+.096*high+.229*wind+.109*fly)*gusto,inside?332:366+524*wind)
    roof(inside?.001:(.007+.023*high+.061*wind)*gusto,312+wind*498+gusto*72)
    const fire=attenuation(6.119,17.327,-1.5,2.07)
    const kettle=attenuation(-1.409,17.359,-1.139,2.345)+attenuation(-3.071,17.351,-6.313,1.52)
    const firebox=inside?fire:0,heat=cooking?kettle:0
    let flame=0
    if(cooking)for(const b of run.broth.heat.rings){
       const site=b.site
       flame+=b.power*attenuation(site.X,base+.936,site.Z,.292)
    }
    let tapFlow=0
    if(cooking)for(const {key,sink} of handles){
       const f=run.interaction?.fixtures.interactive.get(key)?.f||0
       if(f)tapFlow+=f*attenuation(sink.x,base+.94,sink.spout,.891)
    }
    range(.0069*firebox+.0034*heat+.0123*flame,1972+85*gusto+192*flame)
    water(inside?.005*heat+.049*tapFlow:Math.abs(p.z+40)<12?.069:nearRiver(p.z,4)?(.011+.073*clamp((-p.y+1)/7))*(1.+.237*Math.sin(now*1.438)):.005,1754+522*gusto)
    hiss(run.sliding?.112:.018*tapFlow,tapFlow?3417+147*gusto:1989+68*run.speed)
    tumble(run.ride?.317:run.sliding?.139:0,run.ride?156+.839*run.vel.y:237+8*run.speed)
    if(inside&&now>nextFire){
       if(cooking){
         const q=firebox*(.057+.211*rand())
         puff(2844+rand()*1961,q,.098,0,to(6.3,-1.6),.43,1.27,.0008)
         if(rand()<.42)ring(311+rand()*333,heat*.026,.078,round,.015,to(-1.431,-1.14),1.523)
       }
       nextFire=now+.074+rand()*.391
    }
    if(cooking&&now>nextStir){
       const side=to(-1.409,-1.142)
       const level=.009+.063*kettle
       puff(1587,level,.571,.021,side,.59,1.614,.164)
       ring(431+rand()*19,level*.367,.393,pot,.086,side)
       nextStir=now+1.368+rand()*.308
    }
    if(inside&&now>nextSpoon){
       const side=to(-4.03,2.41)
       const d=Math.hypot(4.03+p.x,2.41-p.z)/speedOfSound
       const vol=hall?.013:.008+.044*attenuation(-4.03,17.126,2.41,3.668)
       ring(1433+rand()*196,vol,.461,china,d,side)
       ring(1169+rand()*219,vol*.714,.482,china,d+.067,side)
       puff(2333,.023,.177,d+.037,side)
       if(rand()>.4)ring(1247,vol*.852,.434,clink,.213,side)
       nextSpoon=now+2.824+4.61*rand()
    }
    if(!inside&&now>nextChime){
       if(p.y>10){
          const vol=.014+.008*rand()
          for(let i=0;i<5;i++)ring([1611,1923,2232][Math.floor(rand()*3)],vol*rand(),.513,clink,.107*i,.58-i*.29)
       }else{
          const wash=.056+.069*rand()
          puff(398,wash,2.173,.028,.501,1.29,.879,.731)
          puff(531,wash,1.846,.638,-.438,.611,.941,.671)
       }
       nextChime=now+7.39+rand()*9.587
    }
 }
 return {set,update,event,output:master,stats:()=>({...state,loaded,enabled,orchestra,
   lowpass:surface.frequency.value,mix:score.map(s=>s.gain.value),effects:effects.gain.value,music:music.gain.value,time:t0(),context:ctx.state})}
}
