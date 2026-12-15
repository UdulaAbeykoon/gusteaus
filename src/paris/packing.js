// Web assets store channel deltas for the light volume (one plane and
// one row) and for the hero's tightly packed 3-float vertex streams.
export const lightSteps=[260*46*4,260*4],vertexSteps=[12]
export function restore(data,steps){
 const bytes=new Uint8Array(data.length),plane=bytes.length/4
 for(let i=0;i<bytes.length;i++)bytes[i]=data[(i&3)*plane+(i>>2)]
 for(let i=steps.length-1;i>=0;i--){
    const n=steps[i]
    for(let j=n;j<bytes.length;j++)bytes[j]+=bytes[j-n]
 }
 return bytes
}
