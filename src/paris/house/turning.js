import * as T from 'three'
const bank=new Map()
export function mesh(id,fn){
 if(!bank.has(id))bank.set(id,fn())
 return bank.get(id)
}
export function lathe(coords,segments=28){
 const key='woodturn'+segments+'-'+coords.join()
 return mesh(key,()=>new T.LatheGeometry(coords.map(([x,y])=>new T.Vector2(x,y)),segments))
}

