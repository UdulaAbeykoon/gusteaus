import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {MeshStandardMaterial} from 'three'
import {porter,servingRig} from '../src/paris/house/porteur.js'
export async function makePorter(runner=false){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 loader.register(()=>({name:'TEST_skip_images',loadTexture:async()=>null}))
 const glb=async id=>{
    const asset=readFileSync(new URL('../art/guests/'+id+'.glb',import.meta.url))
    return (await loader.parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')).scene
 }
 const material=new MeshStandardMaterial()
 const m={light:v=>v,gold:material}
 const [man,palms]=await Promise.all(['businessman','mains'].map(glb))
 return runner?servingRig(man,palms,m,'charles'):porter(man,palms,m)
}
