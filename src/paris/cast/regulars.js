import {guests} from './supper.js'

// A guest's facial proportions and colours are independent of the cut of
// their clothes. Scale the eye sockets with the cheekbones. The lip rig
// stays at the same anchor as the original, including for spoon contact.
const skin={
 cream:[0xf9bc9d,0xcb6554,0xe08668],peach:[0xe8926c,0xc3442e,0xd56a52],
 amber:[0xcf8861,0xb04330,0xad5037],copper:[0x9c5a40,0x7f3528,0x8b4837],
 cocoa:[0x78402f,0x5f2821,0x7e402f],pink:[0xffccaa,0xe96b58,0xee9779],
 olive:[0xd69a6e,0xc1593f,0xca7651],porcelain:[0xffd1b8,0xd7514a,0xe48876]
}
const hair={
 ash:[0x47413c,0xbab3ad,0xe2d0b7],champagne:[0x835138,0x9e5e2f,0xffde83],
 red:[0x7a2a1a,0x741d13,0xeb6521],ink:[0x251825,0x100e18,0x3d2e41],
 raven:[0x120c0b,0x090709,0x39221c],blue:[0x51414a,0x493948,0xbeb6ce],
 sienna:[0x3a1f18,0x3f1e1a,0x954737],grey:[0x665246,0x746c65,0xddd8d3],
 russet:[0x5b2f1c,0x4b2414,0xb06227],coffee:[0x36211b,0x291418,0x603937]
}
const list={}
function guest(id,name,face,style,tone,hue,coat,iris,shape,features={}){
 const g=guests[face]
 const [colour,cheek,ear]=skin[tone],[brow,hairBase,hairLight]=hair[hue]
 const [width,chin,bridge,grin,gaze]=shape
 const profile=g.profile.map(([y,w,a,b,c])=>{
   const low=Math.max(0,1-y/127)**2
   return [y,w*width*(1+(chin-1)*low),a+(chin-1)*27*low,b,c]
 })
 const eye=[...g.eye],mouth=[...g.mouth],earPos=[...g.earPos]
 eye[0]*=width;eye[2]*=Math.sqrt(width);eye[3]*=gaze;eye[4]*=gaze
 mouth[1]*=width;mouth[2]+=grin
 earPos[0]*=width
 const nose=g.nose.map(([y,z,w,h])=>[y,z*bridge,w*(.76+.24*bridge),h])
 list[id]={...g,name,hair:style,skin:colour,lip:g.lash?0x8b192f:0x923935,
   cheek,ear,brow,hairBase,hairLight,coat,iris,profile,eye,mouth,earPos,nose,...features}
}
guest('iris','Iris','business-woman','chignon','cream','champagne',0x451833,0x408b80,
  [1.058,.76,.86,1.31,.85],{mole:false,jewels:'ruby',lip:0xac1839,diadem:true})
guest('lucien','Lucien','businessman','quiff','cocoa','raven',0x263646,0x4a332c,
  [.963,1.25,1.12,-2.57,1.24],{moustache:null,spectacles:'round',lip:0x5f2726})
guest('celine','Céline','elderly-woman','silver','copper','ink',0x113c48,0x493226,
  [1.054,.858,1.32,-.53,1.11],{wrinkles:0,jewels:'emerald',lip:0x741929})
guest('arnaud','Arnaud','elderly-man','brillantine','peach','russet',0x402031,0x475033,
  [.975,1.145,.96,-1.04,.882],{wrinkles:0,spectacles:null,moustache:'pencil'})
guest('marin','Marin','teacher','brush','pink','red',0x4a5029,0x477d93,
  [.916,.936,.845,2.08,1.201],{spectacles:null,moustache:'snow',wrinkles:2})
guest('louise','Louise','business-woman','wave','olive','sienna',0x1c334c,0x543327,
  [.921,1.119,.781,1.67,.94],{spectacles:'round',jewels:'pearl',lip:0x9d3641})
guest('henri','Henri','man','brillantine','olive','grey',0x243631,0x635a26,
  [1.107,1.26,.818,-2.53,.852],{moustache:'pencil',wrinkles:2})
guest('nicole','Nicole','judge','chignon','porcelain','ink',0x5b1125,0x54566c,
  [1.108,1.078,.891,.37,1.4],{wrinkles:0,jewels:'pearl',mole:true,diadem:true})
guest('aline','Aline','elderly-woman','wave','peach','coffee',0x60273b,0x396a41,
  [.897,.891,1.21,-1.952,1.281],{wrinkles:0,jewels:'ruby',lip:0xa0162c})
guest('oscar','Oscar','man','quiff','porcelain','champagne',0x4d2730,0x518089,
  [.931,.881,.966,-1.51,1.049],{spectacles:'oval',stubble:false})
guest('louis','Louis','elderly-man','tonsure','amber','grey',0x1a2831,0x694b26,
  [.933,1.137,1.269,-3.111,.861],{spectacles:'oval',moustache:null})
guest('yselle','Yselle','judge','silver','cream','blue',0x43324c,0x6b743d,
  [.966,.989,1.06,2.57,1.29],{wrinkles:2,jewels:'pearl'})
guest('celestin','Célestin','teacher','brillantine','amber','raven',0x143239,0x44211b,
  [.969,1.162,.947,2.538,1.34],{spectacles:'round',moustache:'pencil',wrinkles:0})
guest('solange','Solange','business-woman','wave','pink','red',0x492a1b,0x598457,
  [.954,.713,1.133,1.518,.879],{wrinkles:1,spectacles:'oval',jewels:'emerald',lip:0xc61831})
guest('violette','Violette','judge','chignon','amber','sienna',0x323942,0x675136,
  [1.031,.93,1.167,2.35,1.143],{spectacles:'oval',lip:0x91253a})
guest('jules','Jules','businessman','brush','cream','ash',0xe0cdaa,0x647f8c,
  [.966,.88,.982,-.697,.844],{moustache:'snow',wrinkles:2})

guest('charles','Charles','man','brillantine','amber','grey',0x552031,0x493034,
  [.994,1.18,.858,-2.72,.857],{moustache:'pencil',wrinkles:2,spectacles:'oval'})
export const regular=id=>list[id]||guests[id]

