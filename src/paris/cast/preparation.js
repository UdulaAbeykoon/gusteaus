import {BufferGeometry,BufferAttribute} from 'three'
import {portraits} from './portraits.js'
import {regular} from './regulars.js'
import {tableside} from '../house/reservations.js'
import {features} from './features.js'

export const chefDetail=who=>who===0?.88:.737
export const guestDetail=(id,model)=>id===model?.661:.567
const ready=new Map()
const vector=array=>new BufferAttribute(array,3)
export function takeFeatures(actor,detail){
 const job=ready.get(actor)
 if(!job||job.detail!==detail)return features(actor,detail)
 ready.delete(actor)
 const {parts,contact}=job
 for(const [key,data] of Object.entries(parts)){
    const g=new BufferGeometry()
    g.setIndex(new BufferAttribute(data.index,1))
    for(const name of ['position','normal','color'])g.setAttribute(name,vector(data[name]))
    g.setAttribute('uv',new BufferAttribute(data.uv,2))
    g.morphAttributes.position=data.poses.map(vector)
    g.morphAttributes.normal=data.normals.map(vector)
    parts[key]=g
 }
 return {parts,contact}
}

// Bake facial expressions while the kitchen and city are built. Transfer
// the underlying arrays without copying. If Workers are unavailable, slow
// or blocked on file URLs, takeFeatures constructs any missing face inline.
export function prepareFaces(){
 if(typeof PARIS_FACE_WORKER==='undefined'||typeof Worker==='undefined'||navigator.hardwareConcurrency<3)return
 const jobs=portraits.map((a,i)=>[a,chefDetail(i)])
 for(const {id,model} of [{id:'businessman',model:'businessman'},{id:'charles',model:'businessman'},...tableside]){
    jobs.push([regular(id),guestDetail(id,model)])
 }
 let worker,url
 function stop(){
    worker?.terminate()
    if(url)URL.revokeObjectURL(url)
    ready.clear()
 }
 try{
    url=URL.createObjectURL(new Blob([PARIS_FACE_WORKER],{type:'text/javascript'}))
    worker=new Worker(url,{name:'Portraits'})
    worker.onmessage=({data:{index,contact,parts}})=>{
       const [actor,detail]=jobs[index]
       ready.set(actor,{detail,contact,parts})
    }
    worker.onerror=e=>{e.preventDefault();stop()}
    worker.postMessage(jobs)
    return stop
 }catch{stop()}
}
