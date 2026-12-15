import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import fs from 'node:fs'
import {apartment} from '../src/paris/roofplan.js'
import {elevation,butte} from '../src/paris/hill.js'
import {createMap,roofY,home,kitchen,awning,dining,summit,plaza,quays,tower,approachHill,overlook} from '../src/paris/map.js'
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=metal']})
const p=await browser.newPage({viewport:{width:1536,height:960}})
const dir='checks/tour'
fs.mkdirSync(dir,{recursive:true})
const problems=[]
function report(err){if(problems.length<2)console.warn(err.slice(0,650));problems.push(err)}
p.on('pageerror',e=>report(e.stack||e.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))report(m.text())})
try{
 await p.goto(pathToFileURL(resolve('Paris.html')).href+'?test&clean&trace')
 await p.waitForFunction(()=>!!window.paris||!document.getElementById('fallback').hidden,null,{timeout:42000})
 if(!await p.evaluate(()=>!!window.paris))throw Error('Game stopped during setup')
 await p.evaluate(()=>paris.freeze(true))
 await p.waitForTimeout(823)
 const H=butte.terrace,X=butte.x
 const bay=createMap().balconies.find(b=>b.id===4&&b.bright&&b.rail>16&&b.z>34)
 const locations={
   ironwork:[bay.b.edge-.53,roofY(bay.deck,bay.b.edge-.53,bay.z),bay.z,.079,.193],
   redBow:[bay.front.x,roofY(bay.front,bay.front.x,bay.z+.473),bay.z+.473,-2.085,.097],
   lanternPost:[13.445,bay.rail+.145,bay.z+.442,1.136,-.648],
   winterLintel:[12.992,bay.rail+1.637,bay.z+1.873,1.229,-.131],
   balconyLane:[10.814,bay.rail+1.54,bay.z+.174,1.547,.371],
   panes:[2.82,20.984,79.537,.063,-.328],lanterns:[2.844,20.98,78.506,Math.PI+.06,.189],
   panel:[1.165,20.023,78.66,-1.474,-.491],balustrade:[3.788,20.023,81.672,2.701,-.471],
   leaded:[1.096,20.023,81.216,.636,-.104],drop:[-.067,23,79.881,1.294,.843],
   sidelight:[2.816,25.714,81.705,-.04,.78],roofWalk:[0,23,78.67,.014,-.132],
   archway:[-.358,23,76.447,-.427,-.393],bloom:[0,23,76.38,-.142,-.288],
   scroll:[-.043,23.62,75.94,-.45,-.213],frozen:[-.199,23.886,76.293,-.609,-.332],
   loftA:[-3.105,16.918,-17.521,.021,-.038],loftB:[-5.509,16.958,-17.332,.064,-.011],loftC:[-4.565,16.731,-14.526,-.061,-.091],
   loom:[-3.411,16.993,-18.077,.536,-.052],salonEast:[-2.639,16.967,-18.05,-.73,-.029],
   loftBelow:[-3.451,14.087,-18.231,.357,-.152],
   steps:[approachHill.x,approachHill.y,approachHill.z,approachHill.yaw,approachHill.pitch],belltower:[overlook.x,overlook.y,overlook.z,overlook.yaw,overlook.pitch],stairs:[X-0.64,H-3.58,-710.41,-.162,-.64],
   parvis:[X-0.04,H,-718.47,Math.PI-.17,.149],arches:[X,H,-721.679,.037,-.795],
   roses:[X,H+14.66,-731.669,-.072,-.67],terrace:[X-6.04,H,-729.97,.226,-.376],
   steeple:[X,H+30.63,-682.172,.004,.07],cloche:[X+20.03,H+53.55,-761.18,-.146,-.41],
   apse:[X+20.88,H+7.68,-803.89,-2.895,-.608],basilica:[X-6.37,H+59.9,-679.34,.076,.316],
   lanterne:[X,H+69.91,-754.41,3.096,.246],hill:[X+4,H+34.39,-506.49,-.033,.134],
   hillProfile:[X-77.35,H+7.622,-705.45,1.101,-.374],slope:[X+20.625,H-35.52,-572.15,.003,-.179],
   commis:[-4.234,17.523,-6.269,1.844,-.087],ciboulette:[-4.159,17.129,-6.219,2.526,.2], 
   zeste:[-3.982,17.13,-6.168,2.623,.373],cap:[-3.529,17.604,-6.387,-2.994,-.251],bloc:[-4.229,17.107,-6.117,1.571,.053],
   poissonnier:[-3.493,17.407,-6.16,2.543,-.267],friend:[-2.799,17.304,-6.127,-2.717,-.473],old:[-4.146,17.211,-6.019,1.934,-.248],
   steel:[-6.028,17.079,-6.009,1.589,.019],bread:[-4.825,17.079,-6.033,1.411,.056],
   bakery:[-4.763,17.079,-6.001,.826,.233],pour:[-3.669,17.079,-6.004,1.533,-.081],
   wreath:[-.058,17.169,-5.167,.023,-.743],bough:[6.18,17.812,2.724,1.524,-.658],
   silver:[-6.403,17.079,-6.085,1.592,.019],sash:[-5.053,17.079,-6.012,1.523,.006],herbs:[-.658,17.079,-6.066,1.184,.087],
   brasserie:[-4.587,17.052,-3.986,-1.167,-.371],hoods:[2.026,17.05,3.849,-.685,-.157],
   stove:[-.349,16.14,-.995,-1.283,-.683],passage:[-6.863,16.14,-.298,-1.722,-.579],
   grate:[4.782,16.14,-.938,1.706,-.619],frontview:[3.602,17.146,-1.623,1.608,-.008],
   oven:[5.87,17.086,-1.487,1.53,-.138],fire:[5.405,17.069,-1.913,1.639,.03],heat:[5.92,16.32,-.572,2.528,-.741],
   simmer:[1.631,17.412,-.325,-1.11,.372],gas:[1.232,17.074,-.584,2.599,.084],
   wide:[0,17.05,3.505,.274,-.06],left:[0,17.05,3.505,-.132,.051],low:[0,17.05,3.505,.181,-.063],
   worktop:[1.336,17.215,3.347,.325,.342],rouleau:[1.126,17.099,3.148,.258,.178],tournant:[-1.748,17.157,-.881,.526,-.296],
   pastry:[1.276,17.411,3.613,.077,-.242],knead:[.788,17.293,3.272,.978,-.226],roll:[1.621,17.277,3.201,-1.014,-.442],
   warming:[-2.127,17.4779,-.699,1.505,.012],
   china:[-2.112,17.4779,-.797,-.264,-.003],
   railclock:[-7.154,19.566,-.439,-1.887,-.359],
   handsClock:[-7.32,19.769,.352,-1.31,-.231],
   bon:[-2.481,17.617,-.198,-.109,-.15],
   chef:[-.906,17.396,-.493,-.481,-.212],stir:[-1.85,17.482,-.817,.718,.063],apron:[-.497,16.318,-2.482,-1.98,-.462], 
   parade:[.106,16.257,1.632,2.159,-.614],service:[-.349,17.173,1.129,-.281,-.168],
   lobby:[-9.947,.106,7.698,0,-.044],doors:[-10,.106,8.565,0,-.245],
   upstairs:[-9.837,16.14,2.697,3.11,-.274],topdoor:[-9.848,16.14,5.359,0,.136],
   foyer:[-10,0,10.784,.016,-.352],cage:[-10,.106,5.498,0,.05],elevator:[-10,8.088,5.41,0,.071],
   gold:[-9.823,16.14,7.331,-1.632,-.236],
   dormerRow:[5.118,22.611,10.81,.134,.019], garret:[4.31,24.651,4.712,-1.539,.198], patrice:[5.687,22.113,7.579,0,-.343],
   brasserie:[11.252,1.617,9.324,.035,.017], voitures:[10.291,8.27,7.568,.033,.364], kiosque:[11.54,0,-5.69,.736,-.315], passages:[11.027,14.408,13.745,.011,.044],
   street:[-9.47,0,9.46,-.264,-.699],arrival:[-16.136,16.64,16.618,.053,-.242],
   balcony:[.017,16.14,7.444,0,-.237],behindGlass:[-.09,16.14,5.902,3.133,-.179],
   casements:[-.146,16.955,7.877,.126,-.059],
   entry:[0,15.94,9.272,0,-.261],awning:[awning.x,awning.y,awning.z,awning.yaw,awning.pitch],
   top:[-2,21.34,4.76,-.696,.273],outside:[-6.733,24.71,13.97,-.517,.197],
   exterior:[-16.783,24.29,-16.732,2.58,.277],sign:[12.598,18.835,21.814,-.166,.075],
   facade:[.824,16.421,16.67,-.02,-.051],high:[.724,18.846,5.928,-.054,.246],
   clock:[1.185,17.731,4.634,-1.068,.028],prep:[-5.919,17.212,3.072,.997,.027],
   shelves:[-.229,16.14,3.37,0,-.023],shelfSide:[.403,16.14,3.83,-1.252,.316],shelfRear:[.908,16.14,3.09,.218,.254],shelfLook:[.491,16.14,3.52,3.14,-.631],underTable:[-11.22,16.14,3.868,-.918,-.358],floor:[-1.99,16.14,1.065,-1.17,-.639],plate:[-1.787,17.225,3.51,1.215,.179],behind:[-2.856,16.14,.404,2.95,-.001],row:[-.273,17.05,3.73,-.582,-.148],side:[6.021,16.669,1.784,-.931,-.161],
   view:[-2.312,17.221,-6.017,.384,-.25],casement:[3.893,17.429,-5.93,-.019,-.173],
   dine:[-10.43,16.14,0,-1.571,-.25],ceiling:[-18.918,16.203,2.488,-.314,-.618],
   cover:[-11.921,16.91,4.038,-.84,.132],grapes:[-11.163,16.91,-4.142,.573,.183],
   keyhole:[-14.237,16.91,1.644,-2.438,.17],banquet:[-12.037,17.04,3.638,-2.837,.219],
   stem:[-12.374,16.91,3.984,1.741,-.049],lamp:[-12.31,16.91,4.184,1.894,.065],
   velvet:[-10.959,16.14,.971,-1.77,.175],tablecloth:[-11.773,16.908,3.946,-.682,.314], 
   salonGold:[-15.14,17.431,2.916,-.48,-.12],rug:[-11.14,16.14,.691,-1.692,.344],
   chair:[-10.66,16.14,3.432,-1.47,-.125],linen:[-11.326,16.907,3.903,-.544,.163],
   rue:[.179,.002,48.641,.033,-.063],lumiere:[.932,.001,23.412,.124,-.296],rouge:[-1.598,.011,20.644,-.289,-.233],
   auto:[.404,1.712,28.671,-.912,.261],canopy:[.105,13.906,23.517,.111,.536],
   pompe:[.645,.021,17.351,.931,-.375],phare:[-.285,.001,35.2,-.593,-.257],
   alley:[0,16.248,7.238,3.14,-.066],night:[-10,.002,55.98,-.107,-.077],
   market:[-10,.019,71.444,1.13,-.115],panorama:[4.225,23.02,74.735,.037,-.05],
   home:[home.x,home.y,home.z,home.yaw,home.pitch],start:[kitchen.x,kitchen.y,kitchen.z,kitchen.yaw,kitchen.pitch],
   serve:[dining.x,dining.y,dining.z,dining.yaw,dining.pitch],bridge:[-10,4.08,-40,1.403,.159],
   mottled:[-16.477,.019,-29.421,1.946,-.041],plane:[-23.19,0,-29.677,2.938,-.426],
   buds:[-25.07,3.68,-30.514,2.132,-.617],arbres:[39.12,0,-263.12,-1.297,-.417],joinville:[-118,7.091,-36.211,.799,.17],
   canal:[-10,4.08,-40,-1.438,.188],arc:[-25,.019,-29.6,.913,-.177],footbridge:[-10,0,-25.39,-.01,-.344],parapet:[-10,2.21,-30.19,.018,-.307],
   valmy:[-10,3.91,-36.21,.041,-.072],valmyDown:[-10,4.08,-39.216,3.117,.24],barrier:[-10,4.08,-39.46,.733,-.281],
   pivot:[-110,.202,-40,1.115,.094],pontNord:[150,.202,-40,-.581,.034],duck:[-21,-.344,-38.669,1.271,-.196],
   lower:[-16,.019,-29.66,1.238,-.164],quai:[-46,.021,-50.38,1.531,-.154],parisCanal:[-26,13.67,-43.81,1.321,.312],lily:[-1.389,23.131,77.917,-.59,-.4],
   rooftops:[.022,23.03,78.314,-.06,.017],horizon:[.4,23.017,74.67,.12,-.116],
   loggia:[2.824,21.033,79.884,0,-.115],loggiaL:[1.059,21.392,76.973,-.302,-.174],loggiaWide:[4.806,23.09,81.891,.295,.291],
   enfilade:[.461,22.89,61.632,.49,-.071],cheek:[-.66,22.692,58.231,.391,-.071],pine:[-2.249,23.125,53.597,.073,-.314],
   pipes:[.1,22.603,59.233,-.06,0],pipepot:[-1.923,22.66,58.967,.63,-.243],
   plunge:[.17,19.649,43.233,0,.287],toward:[.1,22.66,52.934,.073,.418], 
   runner:[.247,22.693,64.78,-.08,.083],water:[quays.x,.19,quays.z,quays.yaw,quays.pitch],
   summit:[summit.x,summit.y,summit.z,summit.yaw,summit.pitch],
   lookout:[tower.x-1.52,276,tower.z+8.43,1.213,.154],
   plaza:[plaza.x,plaza.y,plaza.z,plaza.yaw,plaza.pitch],
   irons:[tower.x+13,2.9,tower.z+39,-.23,-.371],
   tower:[tower.x,8,tower.z+321,0,-.364],
   attic:[apartment.x,apartment.h,apartment.z+.979,2.969,.083],
   rive:[29,-6.4,-273.63,-.626,-.116],jetee:[-104,-6.4,-385.94,1.071,-.077],
   nef:[-4.09,-6.4,-271.34,-1.586,.003],escalier:[17.08,-6.4,-266.83,1.568,-.251],
   saone:[78.49,-6.4,-273.41,-1.053,-.063],pont:[-15.62,.041,-352.77,.462,-.14],
   statue:[11.876,17.206,-277.179,-2.436,-.316],farhorse:[-.26,18.293,-269.983,1.306,-.137],
   plume:[3.098,19.112,-278.623,2.61,-.047], insigne:[4.337,2.319,-277.4,2.646,-.23],
   pegasus:[-21.01,.19,-287.885,-2.727,-.619],pave:[6.571,.19,-319.64,-.193,.452],
   arcades:[17.31,-5.793,-312.54,-1.232,-.129],arche:[118.43,6.784,-314.86,-1.547,.019],
   candelabre:[7.146,.19,-297.771,.574,-.632],balustre:[8.727,.19,-327.11,1.728,-.081],
   signal:[-27.77,.19,-336.342,.137,-.123],ferry:[28.061,-6.26,-281.147,1.58,-.106],
   ropeLaunch:[15.929,-6.048,-274.744,1.229,.068],ropeEnd:[55.139,-6.048,-274.744,-.76,.083],
   lineBow:[21.591,-6.287,-276.755,1.229,.076],marin:[53.184,-6.091,-276.801,-.76,.177],
   jetty:[25,-6.4,-274.159,1.084,-.179],alongside:[35,-6.4,-273.592,-.167,-.148],
   boardwalk:[46.59,-6.4,-274.4,0,-.064],starboard:[31.18,-6.26,-278.429,1.56,-.071],tea:[32.19,-6.26,-281.12,1.55,-.123],
   cabine:[38.21,-6.26,-281.11,1.48,-.149],cuppa:[38.232,-5.493,-280.027,-1.52,-.083],breve:[38.21,-5.496,-281.814,-1.725,.342],tuft:[38.629,-5.791,-279.301,2.528,.121],draught:[38.21,-6.26,-280.316,1.234,-.218],bateau:[68,-6.4,-274.21,-1.245,-.17],
   aurora:[49,-1.413,-310,-2.817,.089],frombridge:[9.65,1.273,-300.77,2.22,.26],navire:[45.221,-4.023,-280.88,-1.54,-.172],
   neighbor:[-3.189,17.386,-8.925,.138,-.014], passageNord:[-.02,17.28,-8.15,-.319,.042],
   gallery:[tower.x-.52,57,tower.z+34.56,Math.PI,.213],
   spar:[tower.x-.52,115,tower.z+19.354,3.113,.293],
   field:[tower.x+2.73,.15,tower.z+291,-.007,-.357],
   away:[tower.x-66,21.972,tower.z+811,.081,-.171],
   vista:[tower.x+33,119,tower.z+47,Math.PI,.586],
   grande:[108.38,.19,-782.42,-.115,-.117],avenu:[151.73,16.98,-771.05,.278,-.013], 
   pavillon:[67.257,.13,-465.83,-.297,-.034],parc:[115.792,3.313,-1233.72,.2,-.471],
   distance:[436.29,128.583,-581.96,-.324,-.093],
   court:[tower.x-21.26,0,tower.z+203.97,.248,-.42],avenue:[196,elevation(196,-874)+14,-874,2.181,-.044],
   paths:[tower.x+24.6,.019,tower.z+296.73,-.301,-.323],
   snowtree:[tower.x+33.6,.02,tower.z+101.63,-.673,-.266]
 }
 const filter=process.argv.slice(2)
 let prof={}
 for(let [name,[x,y,z,yaw,pitch]] of Object.entries(locations)){
   if(filter.length&&!filter.includes(name))continue
   prof[name]=await p.evaluate(({x,y,z,yaw,pitch,name,kitchen})=>{
     const {run:r,still,engine}=paris
     r.reset({x,y,z,yaw,pitch,facing:['start','wide','low','left'].includes(name)?2.46:yaw})
     r.manual=['steps','belltower'].includes(name)?0:20;r.clock=name==='poissonnier'?6.4:1.4
     if(name==='start'){r.opening=1;r.manual=0;r.facing=kitchen.facing}
     if(name==='elevator')r.ride={t:1.58,up:true}
     if(['outside','exterior','arrival','high','sign','service','apron','parade','auto','rouge','brasserie','voitures','lumiere','canopy','neighbor','passageNord'].includes(name))r.zoom=2.58
     if(name==='wide')r.zoom=1.153
     still(.0167,true)
     const stats=engine.stats()
     return {triangles:Math.round(stats.tris/1000),calls:stats.calls,distance:+stats.distance.toFixed(2),profile:engine.profile?.()}
   },{x,y,z,yaw,pitch,name,kitchen})
   await p.screenshot({path:dir+'/'+name+'.jpg',quality:95})
 }
 if(filter.includes('hands')){
   const stats=await p.evaluate(()=>{
     let errors=paris.engine.staffPose(0).map(()=>0),sums=[...errors]
     for(let i=0;i<1800;i++){
       const grips=paris.engine.staffPose(i/60)
       grips.forEach((g,j)=>{errors[j]=Math.max(errors[j],g.error);sums[j]+=g.error})
     }
     return {peakMM:errors.map(v=>+(v*1000).toFixed(2)),meanMM:sums.map(v=>+(v/1.8).toFixed(3))}
   })
   console.log('Spoon / pot / roller R-L / ladle / second pot / chives R-L',stats)
 }
 fs.writeFileSync(dir+'/stats.json',JSON.stringify(prof,null,2))
 console.log(Object.entries(prof).map(([k,q])=>k+' '+q.triangles+'K '+q.calls+' '+q.distance).join('\n'))
 if(problems.length){console.log(problems.length,problems.slice(0,2));process.exitCode=1}
}finally{await browser.close()}
