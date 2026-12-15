import test from 'node:test'
import assert from 'node:assert/strict'
import {terrainTiles} from '../src/paris/relief.js'
import {elevation,butte,grade} from '../src/paris/hill.js'

test('The near and far meshes expose the same edges, heights and shading normals',()=>{
 const tiles=terrainTiles(),seams=new Map()
 let pairs=0,coarse=0,full=0
 for(const {fine,lite} of tiles){
    full+=fine.index.count
    coarse+=lite.index.count
    const {position,normal}=fine.attributes
    const n=Math.sqrt(position.count)
    assert.equal(position,lite.attributes.position)
    const used=new Set(lite.index.array)
    for(let i=0;i<position.count;i++){
       const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
       assert.ok(Math.abs(y+.001-elevation(x,z))<.000062)
       if(i>=n&&i<position.count-n&&i%n>0&&i%n<n-1)continue
       assert.ok(used.has(i),'missing boundary vertex '+i)
       const key=[x,z].join(','),v=[y,normal.getX(i),normal.getY(i),normal.getZ(i)]
       if(!seams.has(key))seams.set(key,v)
       else{
         const a=seams.get(key)
         assert.ok(v.every((c,j)=>Math.abs(a[j]-c)<.000001))
         pairs++
       }
    }
    let area=0
    const ix=lite.index.array
    for(let i=0;i<ix.length;i+=3){
       const a=ix[i],b=ix[i+1],c=ix[i+2]
       const x=b%n-a%n,y=Math.floor(b/n)-Math.floor(a/n),u=c%n-a%n,v=Math.floor(c/n)-Math.floor(a/n)
       const face=(u*y-x*v)*.5
       assert.ok(face>0);area+=face
    }
    assert.equal(area,(n-1)**2)
 }
 assert.ok(pairs>2500)
 assert.ok(coarse<full*.07)
})
test('The published elevation range encloses both sides of each graded block',()=>{
 for(let i=-22;i<=10;i++)for(let j=-15;j<=15;j++){
   const x=butte.x+i*21.2,z=butte.z+j*20.14
   const limits=grade(x,z,34,27)||{high:0,low:0}
   for(let k=0;k<=8;k++)for(let m=0;m<=8;m++){
     const h=elevation(x+34*(k/8-.5),z+27*(m/8-.5))
     assert.ok(h>=limits.low-1e-5&&h<=limits.high+1e-5)
   }
 }
})
