import {surfaceGeometry} from './atelier.js'
import {cheeks} from './performance.js'
import {contour,cranium,margins} from './sculpt.js'
import {lids,brows,lips} from './expression.js'

// Pure geometry shared by the background builder and the synchronous
// path. Keep each expression in the same order as the animation channels.
export function features(a,d){
 const f=contour(a),young=a.hair==='auburn'||a.hair==='bob'
 const skin=cranium(a,f,d)
 const jaw=surfaceGeometry('Visage',skin,[cheeks(skin,a,1,0,0),cheeks(skin,a,0,1,0),cheeks(skin,a,0,0,1),...(young?[cheeks(skin,a,0,0,0,1)]:[])])
 margins(f,jaw,d)
 const opened=lids(a,f,0,d),closed=lids(a,f,1,d)
 const shapes=[closed,lids(a,f,0,d,1),lids(a,f,0,d,0,1)]
 const eye=surfaceGeometry('Regard',opened.white,shapes.map(s=>s.white))
 const lid=surfaceGeometry('Paupières',opened.skin,shapes.map(s=>s.skin))
 const brow=surfaceGeometry('Sourcils',brows(a,f,0,d),
    [brows(a,f,1,d,0,-1),brows(a,f,1,d,0,1),brows(a,f,0,d,1)])
 const shape=(o,s,p)=>cheeks(lips(a,f,o,d,s,0,p),a,o,s,p)
 const lip=lips(a,f,0,d)
 const mouth=surfaceGeometry('Bouche',lip,
    [shape(1,0,0),shape(0,1,0),shape(0,0,1),...(young?[cheeks(lips(a,f,0,d,0,1),a,0,0,0,1)]:[])])
 return {contact:lip.contact,parts:{jaw,eye,lid,brow,mouth}}
}
