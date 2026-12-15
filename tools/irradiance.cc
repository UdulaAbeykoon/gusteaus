// Directional irradiance probes. Integrate area emitters, then gather a diffuse
// bounce from the first surfaces hit by a Fibonacci sphere at each probe.
#include <cstdio>
#include <algorithm>
#include <cmath>
#include <vector>
#include <thread>
#include <atomic>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator*(float a)const{return {x*a,y*a,z*a};}
 float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 float lum()const{return x*.28f+y*.58f+z*.14f;}
 V inv()const{return {1.f/x,1.f/y,1.f/z};}
 float &operator[](int i){return (&x)[i];}
};
V read(){V a;scanf("%f%f%f",&a.x,&a.y,&a.z);return a;}
V low(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V high(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Light{V p,c;float r,range,dir;};
struct Box{V l,h,c;};
vector<Light> sources; vector<Box> blocks;
struct Node{V l,h;int a,b,first,count;};
vector<Node> tree;
int make(int a,int b){
 Node n{{100,100,100},{-100,-100,-100},0,0,a,b-a};int id=tree.size();
 for(int i=a;i<b;i++){n.l=low(n.l,blocks[i].l);n.h=high(n.h,blocks[i].h);}
 tree.push_back(n);
 if(b-a>3){
   V m=n.h-n.l;int k=m.x>m.z&&m.x>m.y?0:m.y>m.z?1:2;
   int mid=(a+b)/2;
   nth_element(blocks.begin()+a,blocks.begin()+mid,blocks.begin()+b,[k](Box x,Box y){return x.l[k]+x.h[k]<y.l[k]+y.h[k];});
   n.a=make(a,mid);n.b=make(mid,b);n.count=0;tree[id]=n;
 }
 return id;
}
float ray(V p,V inv,V l,V h){
 V a=(l-p)*inv,b=(h-p)*inv,u=low(a,b),v=high(a,b);
 float t=max(max(u.x,u.y),u.z);
 return min(min(v.x,v.y),v.z)>max(t,0.f)?max(t,.0001f):999.f;
}
int trace(V p,V d,float &range,bool stop){
 int stack[32],top=1,hit=-1;stack[0]=0;V inv=d.inv();
 while(top){
    const Node &n=tree[stack[--top]];
    if(ray(p,inv,n.l,n.h)>=range)continue;
    if(!n.count){stack[top++]=n.a;stack[top++]=n.b;continue;}
    for(int j=n.first;j<n.first+n.count;j++){
      float t=ray(p,inv,blocks[j].l,blocks[j].h);
      if(t>=range)continue;
      range=t;hit=j;
      if(stop)return hit;
    }
 }
 return hit;
}
constexpr int X=260,Y=46,Z=100,N=X*Y*Z;
constexpr float S=.14f;
constexpr V lowCorner={-28.f,-.06f,-7.f};
struct Cell{V e,d;};
Cell grid[N];unsigned char packed[N*8];
int ix(int i,int j,int k){return i+X*(j+k*Y);}
V loc(int n){return lowCorner+V{n%X+.5f,n/X%Y+.5f,n/(X*Y)+.5f}*S;}
int at(V p){
 V a=(p-lowCorner)*(1/S);
 return ix(clamp((int)a.x,0,X-1),clamp((int)a.y,0,Y-1),clamp((int)a.z,0,Z-1));
}
constexpr int dirCount=48;
V dirs[dirCount];
void direct(int n){
 V p=loc(n);if(p.y>(p.x<-8.34f?6.23:4.98)||p.x>7.6||p.x<-27.59||abs(p.z)>6.81)return;
 V e={0,0,0},d=e;
 for(const auto &l:sources){
   V diff=l.p-p;float d2=diff.dot(diff);
   if(d2>=l.range*l.range)continue;
   float len=sqrt(d2),q=d2/(l.range*l.range);
   V toward=diff*(1.f/len);
   float weight=(1.f-l.dir+l.dir*max(.04f,toward.y))*(1.f-q)*(1.f-q)/(d2+l.r*l.r*1.55f);
   float vis=0;
   for(int j=0;j<5;j++){
      float t=1.f;
      V ray=diff+dirs[(j*13+6)%dirCount]*(l.r*.85f);
      if(trace(p,ray,t,true)<0)vis+=.2f;
   }
   V rgb=l.c*(weight*vis);d=d+toward*rgb.lum();e=e+rgb;
 }
 grid[n]={e,d};
}
void pack(int n){
 V p=loc(n);Cell c=grid[n];
 V scatter={0,0,0},dir=scatter;
 float occ=0;
 for(V d:dirs){
   float distance=4.85f;
   int id=trace(p,d,distance,false);
   if(id<0)continue;
   occ+=max(0.f,1.f-distance/.94f);
   if(distance<.08f)continue;
   Cell b=grid[at(p+d*max(0.f,distance-.146f))];
   V color=b.e*blocks[id].c*(.35f+.65f*max(0.f,-d.dot(b.d)/(.01f+b.e.lum())));
   scatter=scatter+color;dir=dir+d*color.lum();
 }
 occ/=dirCount;scatter=scatter*(1.16f/dirCount);dir=dir*(1.16f/dirCount);
 V e=c.e+scatter,d=(c.d+dir)*(1.f/(.038f+e.lum()));
 for(int i=0;i<3;i++){
   packed[n*4+i]=clamp((int)round(sqrt(e[i])*66.f),0,255);
   packed[(n+N)*4+i]=clamp((int)round(127.5f+d[i]*125.5f),0,255);
 }
 packed[n*4+3]=(int)round((1-occ)*255);packed[(n+N)*4+3]=clamp((int)round(scatter.lum()*168.f),0,255);
}
template<class F>void run(F fn){
 atomic<int> next{0};vector<thread> v;
 for(int t=0;t<min(10u,thread::hardware_concurrency());t++)v.emplace_back([&](){
   for(;;){int off=next.fetch_add(96);if(off>=N)break;for(int n=off;n<min(N,off+96);n++)fn(n);}
 });
 for(auto &t:v)t.join();
}
int main(){
 int a,b;scanf("%d%d",&a,&b);
 for(int i=0;i<a;i++){V p=read(),c=read(),d=read();sources.push_back({p,c,d.x,d.y,d.z});}
 for(int i=0;i<b;i++){V l=read(),h=read(),col=read();blocks.push_back({l,h,col});}
 make(0,b);
 for(int i=0;i<dirCount;i++){
   float y=2.f*(i+.5f)/dirCount-1.f,r=sqrt(1.f-y*y),a=2.3999632f*i+.13f;
   dirs[i]={r*cos(a),y,r*sin(a)};
 }
 run(direct);run(pack);
 fwrite(packed,sizeof(packed),1,stdout);
}
