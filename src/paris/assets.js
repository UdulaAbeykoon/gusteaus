import {restore} from './packing.js'

// The offline edition embeds typed arrays. The web edition streams
// immutable files and inflates each one while the remaining files arrive.
async function download(url){
 const pending=globalThis.parisDownloads?.get(url)
 if(pending)globalThis.parisDownloads.delete(url)
 const response=(pending&&await pending)||await fetch(url)
 if(!response.ok)throw new Error('Asset '+response.status+' '+url)
 return response
}
export async function inflate(source,steps){
 const web=typeof source==='string'
 const stream=web?(await download(source)).body:new Blob([source]).stream()
 const data=await new Response(stream.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 return web&&steps?restore(new Uint8Array(data),steps).buffer:data
}
export async function model(loader,source,steps){
 const data=typeof source==='string'?await inflate(source,steps):source.buffer
 return loader.parseAsync(data,'')
}
export async function musicBuffer(source){
 return typeof source==='string'?(await download(source)).arrayBuffer():source.slice().buffer
}
