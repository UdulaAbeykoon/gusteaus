export const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
export const arc=f=>4*clamp(f)*(1-clamp(f))
