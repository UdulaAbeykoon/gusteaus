// Shared turning profile, measured from the foot as a fraction of mill height.
export const profile=[[0,0],[.84,0],[.919,.021],[.921,.042],[.866,.051],[.836,.069],[.87,.072],[.87,.101],[.803,.105],[.823,.115],[.835,.147],[.77,.174],[.687,.18],[.683,.2],[.716,.223],[.663,.244],[.564,.264],[.462,.315],[.416,.415],[.468,.493],[.577,.526],[.899,.595],[.933,.639],[.873,.663],[.668,.696],[.662,.724],[.838,.741],[.976,.776],[1,.841],[.889,.9],[.619,.955],[.282,.99],[0,1]]
export function millRadius(h,y){
 const t=y/h
 for(let i=2;i<profile.length;i++){
    const [b,t1]=profile[i]
    if(t>t1)continue
    const [a,t0]=profile[i-1]
    return .224*h*(a+(b-a)*Math.max(0,(t-t0)/(t1-t0)))
 }
 return 0
}
