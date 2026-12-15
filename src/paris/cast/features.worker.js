import {features} from './features.js'

self.onmessage=({data:jobs})=>{
 for(const [index,[actor,detail]] of jobs.entries()){
    const {contact,parts}=features(actor,detail),transfer=[]
    function buffer(attribute){
       transfer.push(attribute.array.buffer)
       return attribute.array
    }
    for(const [key,g] of Object.entries(parts)){
       const {position,normal,color,uv}=g.attributes
       parts[key]={index:buffer(g.index),position:buffer(position),normal:buffer(normal),
          color:buffer(color),uv:buffer(uv),poses:g.morphAttributes.position.map(buffer),
          normals:g.morphAttributes.normal.map(buffer)}
    }
    self.postMessage({index,contact,parts},transfer)
 }
 self.close()
}
