import {TextureLoader} from 'three'

// The same food sheets are used by many plates and hands. Keep references
// to the textures being loaded so the starting counter is ready on frame one.
const loader=new TextureLoader(),sheets=new Map()
export function foodTexture(url){
 return sheets.get(url)||loader.load(url)
}
export function prepareFood(urls,load){
 for(const url of urls)sheets.set(url,load(url))
}
