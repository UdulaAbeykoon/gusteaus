import fs from 'node:fs'
import {deflateSync} from 'node:zlib'
import sharp from 'sharp'

// Compact the Cycles output. Quantized positions are stored to 1/6 mm,
// with a separate 16-bit atlas chart per surface and shared vertex index.
const requested=process.argv.slice(2)
for(const room of requested.length?requested:['salon','music']){
  const base='checks/apartments/'+room
  const bytes=fs.readFileSync(base+'.bin')
  const n=bytes.readUInt32LE(),count=bytes.readUInt32LE(4)
  const len=8+10*n
  if(bytes.length!==len+count*4||count%3!==0)throw Error('Incomplete room geometry')
  const index=Buffer.alloc(count*2)
  for(let i=0;i<count;i++){
    const value=bytes.readUInt32LE(len+i*4)
    if(value>=n||value>65535)throw Error('Index outside position range')
    index.writeUInt16LE(value,i*2)
  }
  const atlas=await sharp(base+'-atlas.png').jpeg({quality:95,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
  const data=deflateSync(Buffer.concat([bytes.subarray(0,len),index,atlas]),{level:9})
  fs.writeFileSync('art/'+room+'.vol',data)
  console.log(room,n+' vertices',count/3+' faces',Math.ceil(data.length/1024)+' KiB')
}
