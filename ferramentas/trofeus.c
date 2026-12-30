// Escultor dos troféus do Ravenhall: campos de distância + reflexos. Uso: ./t <0-5> <modo 0 metal|1 pedra|2 brilho> <L> <A> <aa> <quadros> saida.rgba
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct {float x,y,z;} V;
#define PI 3.14159265f
static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float len(V a){return sqrtf(dot(a,a));} static inline V nrm(V a){return mul(a,1/len(a));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float mn(float a,float b){return a<b?a:b;} static inline float mx(float a,float b){return a>b?a:b;} static inline float l2(float a,float b){return sqrtf(a*a+b*b);}
static inline float smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;} static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static float cyl(V p,float r,float h,float e){float a=l2(p.x,p.z)-r+e,b=fabsf(p.y)-h+e;return mn(mx(a,b),0)+l2(mx(a,0),mx(b,0))-e;}
static float box(V p,float x,float y,float z,float e){float a=fabsf(p.x)-x+e,b=fabsf(p.y)-y+e,c=fabsf(p.z)-z+e;return mn(mx(a,mx(b,c)),0)+sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0)+mx(c,0)*mx(c,0))-e;}
static float torus(V p,float R,float r){return l2(l2(p.x,p.z)-R,p.y)-r;}
static float caps(V p,V a,V b,float r0,float r1){V q=sub(p,a),d=sub(b,a);float h=cl(dot(q,d)/dot(d,d),0,1);return len(sub(q,mul(d,h)))-r0-(r1-r0)*h;}
static void rot(float*a,float*b,float t){float c=cosf(t),s=sinf(t),x=*a*c-*b*s;*b=*a*s+*b*c;*a=x;}
static float star2(float x,float y,float R,float r,int n){float a=PI/n,t=atan2f(x,y);t=fabsf(fmodf(t+100*PI+a,2*a)-a);float d=l2(x,y),px=d*sinf(t),py=d*cosf(t);// aresta da ponta (0,R) ao vale
 float vx=r*sinf(a),vy=r*cosf(a),ex=vx,ey=vy-R,L=l2(ex,ey);return (px*ey-(py-R)*ex)/-L*1.0f;}
static int T; enum{OURO=1,PRATA,BRONZE,PEDRA,ROXO,RUBI,SAFIRA,VELUDO,AMET,OURO2,PAG};
typedef struct{float d;int m;} H; static inline void u(H*h,float d,int m){if(d<h->d){h->d=d;h->m=m;}}
static float gema(V p,float r){p=v(fabsf(p.x),fabsf(p.y),fabsf(p.z));float o=(p.x+p.y+p.z-r*1.35f)*.577f,b=mx(p.x,mx(p.y,p.z))-r*.82f,c=mx((p.x+p.y)*.7071f,mx((p.y+p.z)*.7071f,(p.x+p.z)*.7071f))-r*.92f;return mx(o,mx(b,c));}
static void base(H*h,V p,int metal,float k){ // k: imponência
 float r=.86f+.16f*k; V q=p;q.y-=.17f;float d=cyl(q,r,.17f,.035f);u(h,d,PEDRA);
 float pl=mx(fabsf(l2(p.x,p.z)-r)-.022f,box(v(p.x,p.y-.17f,p.z-r),.36f+.06f*k,.095f,.5f,.04f));u(h,pl,metal);
 q=p;q.y-=.365f;u(h,torus(q,r-.09f,.034f),metal);q.y-=.115f;u(h,cyl(q,r-.17f,.11f,.03f),PEDRA);q.y-=.125f;u(h,torus(q,r-.26f,.03f),metal);}
static H map(V p){H h={1e9f,0};int M=T==0||T==5?BRONZE:T==1?PRATA:OURO;base(&h,p,M,T==5?-.25f:T*.25f);
 float R=l2(p.x,p.z),A=atan2f(p.x,p.z);
 if(T==0){
  V q=p;q.y-=.98f;float b=(len(v(q.x,q.y*1.28f,q.z))-.50f)*.8f;b-=.012f*cosf(10*A)*ss(.42f,.0f,fabsf(q.y));q=p;q.y-=1.36f;b=smin(b,cyl(q,.19f,.10f,.02f),.12f);u(&h,b,BRONZE);q.y-=.10f;u(&h,torus(q,.20f,.045f),BRONZE);
  q=p;q.y-=.98f;u(&h,torus(v(q.x,q.y,q.z),.5f,.022f),OURO);
  float t=cl((p.y-1.3f)/2.15f,0,1),x0=.02f+.10f*t+.42f*t*t,sl=(.10f+.84f*t)/2.15f,x=(p.x-x0)/sqrtf(1+sl*sl),z=p.z-.02f-.10f*t;
  float k=cl((t-.16f)/.84f,0,1),w=(x<0?.40f:.27f)*powf(mx(sinf(PI*powf(k,.62f)),0),.75f);
  // cortes na pluma
  float c=(p.y*3.1f+fabsf(x)*(x<0?-3.4f:-2.9f));c=c-floorf(c);w*=1-.16f*ss(.86f,.99f,c)*ss(.25f,.5f,k)*(x<0?1:.8f);
  float zz=z+.28f*x*x-.03f,g=sinf((p.y*1.0f-fabsf(x)*1.15f)*62),th=.012f+.040f*(1-cl(fabsf(x)/(w+1e-3f),0,1))+.0065f*g;
  float d=mx(mx(fabsf(x)-w,fabsf(zz)-th),mx(p.y-3.47f,1.62f-p.y));if(w>.004f)u(&h,d*.55f,BRONZE);
  float y=cl(p.y,1.25f,3.42f),tt=(y-1.3f)/2.15f;if(tt<0)tt=0;u(&h,(l2(l2((p.x-.02f-.10f*tt-.42f*tt*tt)*.93f,p.z-.02f-.10f*tt+.0f),p.y-y)-.036f*(1.1f-.8f*tt))*.8f,OURO);
 } else if(T==1){
  V q=p;q.y-=.86f;float s=l2(mx(R-(.10f+.24f*expf(-9*(p.y-.62f))),-.05f),0)*.7f;s=mx(R-(.095f+.26f*expf(-8*mx(p.y-.62f,0))),fabsf(p.y-.92f)-.36f)*.7f;u(&h,s,PRATA);
  q=p;q.y-=1.02f;float kn=(len(v(q.x,q.y*1.35f,q.z))-.2f)*.72f+.010f*cosf(8*A);u(&h,kn,PRATA);q=p;q.y-=1.24f;u(&h,torus(q,.12f,.035f),OURO);
  q=p;q.y-=2.22f;rot(&q.x,&q.y,-.42f);float d1=l2(q.x,q.y)-.98f,d2=.80f-l2(q.x-.34f,q.y-.0f),d=smax(d1,d2,.03f),th=.24f*sqrtf(cl(-d/.30f,0,1))+.012f;
  // crateras rasas e filete
  static const float cr[7][3]={{-.72f,.22f,.10f},{-.60f,-.28f,.13f},{-.80f,-.08f,.06f},{-.42f,.62f,.09f},{-.36f,-.66f,.08f},{-.52f,.42f,.05f},{-.66f,.02f,.05f}};
  for(int i=0;i<7;i++){float e=l2(q.x-cr[i][0],q.y-cr[i][1]);th-=.030f*ss(cr[i][2],cr[i][2]*.55f,e)-.012f*expf(-powf((e-cr[i][2])/.018f,2));}
  u(&h,mx(d,fabsf(q.z)-th)*.55f,PRATA);
  q=p;q.y-=2.36f;q.x-=.36f;rot(&q.x,&q.y,.14f);float e=star2(q.x,q.y,.44f,.19f,5);u(&h,mx(e,fabsf(q.z)-.02f-.62f*mx(-e,0))*.62f,OURO);
  u(&h,caps(p,v(.12f,1.36f,0),v(.30f,2.05f,0),.022f,.016f),OURO);
  q=p;q.y-=3.06f;q.x-=.60f;e=star2(q.x,q.y,.15f,.055f,4);u(&h,mx(e,fabsf(q.z)-.01f-.6f*mx(-e,0))*.6f,OURO);
 } else if(T==2){
  float s=mx(R-(.10f+.30f*expf(-7*mx(p.y-.62f,0))+.10f*ss(1.25f,1.62f,p.y)),fabsf(p.y-1.12f)-.50f)*.7f;u(&h,s,OURO);V q=p;q.y-=1.10f;u(&h,(len(v(q.x,q.y*1.3f,q.z))-.2f)*.74f+.011f*cosf(8*A),OURO2);
  // resplendor atrás do livro
  q=v(p.x,p.y-2.22f,p.z+.34f);float r=l2(q.x,q.y),a=atan2f(q.x,q.y);u(&h,l2(r-.86f,q.z)-.035f,OURO);u(&h,l2(r-.98f,q.z)-.016f,OURO);
  float n=20,st=2*PI/n,i=floorf(a/st+.5f),b=a-i*st;int lg=((int)(i+100))%2==0;float L=lg?1.34f:1.16f,y=r*cosf(b),x=fabsf(r*sinf(b)),w=.085f*cl((L-y)/(L-.98f),0,1);if(q.y>-.75f)u(&h,mx(mx(mx(x-w,y-L),.95f-y),fabsf(q.z)-.010f-.35f*mx(w-x,0))*.6f,OURO);
  // livro
  q=v(p.x,p.y-1.98f,p.z-.08f);rot(&q.y,&q.z,-.95f);q=v(q.x,q.z,q.y); // x largura, y altura da folha, z normal
  {float U=fabsf(q.x),k=cl(U/.95f,0,1),top=.02f+.24f*sinf(k*2.35f+.22f),bot=top-.17f,W=q.z;
   float Y=q.y;float ln=0;if(U>.13f&&U<.80f&&fabsf(Y)<.50f){float f=Y/.105f;f=f-floorf(f);ln=.013f*ss(.30f,.42f,f)*ss(.75f,.63f,f)*ss(.13f,.17f,U)*ss(.80f,.76f,U);}
   float d=mx(mx(U-.95f,fabsf(Y)-.64f),mx(W-top+ln,bot-W));float fo=sinf((W-top)*230)*.004f*ss(.90f,.95f,mx(U,fabsf(Y)+.31f));u(&h,(d+fo)*.6f,PAG);
   float tc=.02f+.24f*sinf(k*2.35f+.22f)-.20f;d=mx(mx(U-1.03f,fabsf(Y)-.72f),fabsf(W-tc)-.030f);u(&h,d*.6f,OURO2);
   d=mx(mx(fabsf(q.x-.05f-.03f*sinf(Y*4))-.035f,fabsf(Y+.34f)-.62f),fabsf(W-(Y<-.64f?-.9f*(-.64f-Y)+.10f:.105f))-.014f);u(&h,d*.55f,RUBI);}
 } else if(T==3){
  float y=p.y;V q=p;
  float s=mx(R-(.085f+.42f*expf(-7.5f*mx(y-.62f,0))),fabsf(y-1.0f)-.42f)*.7f;u(&h,s,OURO);q.y-=1.03f;u(&h,gema(v(q.x,q.y,q.z),.19f),AMET);q.y-=.17f;u(&h,torus(q,.13f,.035f),OURO);q.y+=.34f;u(&h,torus(q,.15f,.035f),OURO);
  // bojo
  float t=cl((y-1.32f)/1.12f,0,1),pr=.10f+.66f*powf(sinf(t*PI*.5f),.62f)+.05f*ss(.8f,1,t),g=.028f*fabsf(cosf(8*A))*ss(.62f,.45f,t)*ss(0,.2f,t);
  float d=mx(fabsf(R-pr-g+.03f)-.035f,fabsf(y-1.88f)-.56f);d=mn(d,mx(R-pr-g,fabsf(y-1.40f)-.08f));u(&h,d*.55f,OURO);
  q=p;q.y-=2.44f;u(&h,torus(q,.79f,.045f),OURO);q.y+=.42f;u(&h,(torus(q,.755f,.030f)),OURO);
  float bnd=mx(fabsf(R-.775f+.01f)-.022f,fabsf(y-2.22f)-.15f);u(&h,bnd*.8f,ROXO);
  {float n=12,st=2*PI/n,i=floorf(A/st+.5f),b=A-i*st;V g2=v(R*sinf(b),y-2.22f,R*cosf(b)-.79f);u(&h,((int)i&1)?len(g2)-.045f:gema(mul(g2,1),.095f),((int)i&1)?OURO:AMET);}
  // alças
  for(int k=-1;k<=1;k+=2){q=v(p.x*k-.86f,p.y-2.0f,p.z);float a=atan2f(q.y,q.x),r=l2(q.x*1.0f,q.y*.82f);float e=l2(r-.36f,q.z)-.052f-.012f*cosf(a*2);e=mx(e,-(q.x+.10f+ (q.y<0?.12f:0)));u(&h,e*.8f,OURO);u(&h,len(v(p.x*k-1.22f,p.y-2.30f,p.z))-.085f,OURO);}
  // cristais
  static const float c[7][6]={{0,0,1.05f,0,0,.23f},{.32f,.10f,.72f,.30f,.05f,.17f},{-.33f,.06f,.80f,-.28f,.06f,.18f},{.12f,.36f,.55f,.10f,.34f,.15f},{-.18f,.34f,.48f,-.20f,.36f,.14f},{.20f,-.34f,.66f,.16f,-.25f,.15f},{-.20f,-.32f,.60f,-.18f,-.26f,.15f}};
  for(int i=0;i<7;i++){V a=v(c[i][0],2.12f,c[i][1]),D=nrm(v(c[i][3],1,c[i][4])),z=sub(p,a),X=nrm(v(1,-D.x,0)),Z=v(X.y*D.z-X.z*D.y,X.z*D.x-X.x*D.z,X.x*D.y-X.y*D.x);float H0=dot(z,D),x1=dot(z,X),z1=dot(z,Z),rr=c[i][5],hx=0,sp=0;for(int j=0;j<3;j++){float an=j*PI/3+i;float e=fabsf(x1*cosf(an)+z1*sinf(an));hx=mx(hx,e);}float Lc=c[i][2]+.12f;sp=(hx+(H0-Lc)*.62f)*.85f;u(&h,mx(mx(hx-rr,sp),-H0)*.9f,AMET);}
 } else if(T==5){ // o vitral de um dia: rosácea de catedral, chata e larga, com vidro em pétalas
  V q=p;float y=p.y;float sx=mx(R-(.11f+.42f*expf(-8*mx(y-.62f,0))),fabsf(y-.84f)-.26f)*.65f;u(&h,sx,BRONZE);q.y-=1.02f;u(&h,torus(q,.15f,.045f),OURO);
  const float C=2.16f;V g0=p;rot(&g0.x,&g0.z,.30f);float X=g0.x,Y=p.y-C,Z=g0.z,r=l2(X,Y),a=atan2f(X,Y),st=PI/4,t=a-floorf(a/st+.5f)*st,fx=fabsf(r*sinf(t)),fy=r*cosf(t);
  // pétala: gota arredondada que abre para fora
  float k=cl((fy-.36f)/.36f,0,1),pt=l2(fx,fy-(.36f+.36f*k))-(.055f+.125f*k);
  float th=a-(floorf(a/st)+.5f)*st,hx=r*sinf(th),hy=r*cosf(th),pq=l2(hx,hy-.80f)-.075f;
  float furo=mn(mn(pt,pq),r-.20f),placa=mx(mx(r-1.0f,-furo),fabsf(Z)-.075f);u(&h,placa*.8f,PEDRA);
  u(&h,mx(pt-.01f,fabsf(Z)-.035f-.16f*mx(-pt,0))*.7f,AMET);u(&h,mx(pq-.01f,fabsf(Z)-.03f-.3f*mx(-pq,0))*.7f,SAFIRA);
  u(&h,l2(pt,fabsf(Z)-.075f)-.022f,OURO);u(&h,l2(pq,fabsf(Z)-.075f)-.015f,OURO);
  u(&h,l2(r-1.02f,Z)-.095f,BRONZE);u(&h,l2(r-1.02f,fabsf(Z)-.085f)-.026f,OURO);
  u(&h,gema(v(X,Y,(fabsf(Z)-.02f)*1.2f),.205f)*.8f,AMET);u(&h,l2(r-.215f,fabsf(Z)-.07f)-.032f,OURO);
  // braços que seguram a roda e flor no alto
  {float ax=fabsf(X);V b1=v(ax,y,Z);u(&h,caps(b1,v(.10f,.98f,0),v(.40f,1.02f,0),.040f,.036f),OURO);u(&h,caps(b1,v(.40f,1.02f,0),v(.62f,1.24f,0),.036f,.030f),OURO);u(&h,len(v(ax-.42f,y-.98f,Z))-.062f,OURO);}
  {float e=star2(X,y-3.36f,.21f,.075f,4);u(&h,mx(e,fabsf(Z)-.016f-.5f*mx(-e,0))*.6f,OURO);}
 } else {
  V q=p;q.y-=.78f; // almofada
  float cx=fabsf(q.x),cz=fabsf(q.z);rot(&q.x,&q.z,.30f);cx=fabsf(q.x);cz=fabsf(q.z);float e=powf(powf(cx/.86f,4)+powf(cz/.80f,4),.25f),th=.21f*sqrtf(cl(1.02f-e*e,0,1));u(&h,mx((e-1)*.8f,fabsf(q.y)-th-.012f*cosf(cx*9)*cosf(cz*9))*.5f,VELUDO);
  {float e2=fabsf(e-1.0f)*.8f;u(&h,(l2(e2,q.y)-.032f-.006f*sinf((q.x+q.z)*70))*.7f,OURO);u(&h,len(v(cx-.74f,q.y,cz-.70f))-.095f,OURO);}
  // coroa
  q=p;q.y-=1.30f;float y=q.y,ab=1+.10f*(y+.2f),r=R/ab;float d=mx(fabsf(r-.76f)-.034f,fabsf(y)-.20f);u(&h,d*.8f,OURO);u(&h,l2(r-.775f,y+.20f)-.055f,OURO);u(&h,l2(r-.775f,y-.19f)-.042f,OURO);
  float n=8,st=2*PI/n,i=floorf(A/st+.5f),b=A-i*st,X=R*sinf(b),Z=R*cosf(b);int par=((int)(i+80))%2==0;
  V g=v(X,(y)*1.0f,Z-.80f);u(&h,gema(v(g.x,g.y*.86f,g.z),.145f),par?RUBI:SAFIRA);u(&h,(l2(l2(g.x,g.y)-.135f,g.z)-.020f),OURO);
  {float b2=A-(floorf(A/st)+.5f)*st;V g3=v(R*sinf(b2),y,R*cosf(b2)-.80f);u(&h,len(g3)-.048f,PRATA);u(&h,len(v(g3.x,fabsf(g3.y)-.105f,g3.z))-.026f,PRATA);}
  // florões
  float zc=.80f+.14f*(y-.2f),Y=y-.18f;{float L=par?.62f:.42f,w=par?.15f:.12f;float k=cl(Y/L,0,1);float pw=w*(1.0f-.55f*sinf(k*PI*.55f));float f=mx(fabsf(X)-pw,fabsf(Y-L*.42f)-L*.45f);
   float c1=l2(X,Y-L*.80f)-w*.78f,c2=l2(fabsf(X)-w*.98f,Y-L*.50f)-w*.62f;f=smin(f,smin(c1,c2,.03f),.05f);float tip=fabsf(X)+(Y-L*1.12f)*.6f;tip=mx(tip*.85f,L*.7f-Y);f=smin(f,tip,.04f);u(&h,mx(f,fabsf(Z-zc)-.030f-.10f*mx(-f,0))*.6f,OURO);
   if(par)u(&h,gema(v(X,Y-L*.62f,Z-zc-.045f),.085f),AMET);else u(&h,len(v(X,Y-L*.80f,Z-zc-.045f))-.045f,PRATA);
   u(&h,len(v(X,Y-L*1.18f,Z-zc))-(par?.055f:.042f),PRATA);}
  // arcos e topo
  {float st4=PI/2,i4=floorf((A-0)/st4+.5f),b4=A-i4*st4;float x=R*sinf(b4),z=R*cosf(b4);float a=l2(z-.36f,(y-.70f)*.92f);V qq=v(x,0,0);float f=l2(mx(fabsf(x)-.045f,0),a-.50f)-.024f;if(y>.70f&&z>-.05f)u(&h,f*.7f,OURO);if(y>.70f&&z>-.05f){float an=atan2f(z-.36f,y-.70f)/.20f;an=(an-floorf(an)-.5f)*.20f*.5f;u(&h,(sqrtf(x*x+an*an+(a-.53f)*(a-.53f))-.030f)*.7f,PRATA);}(void)qq;}
  u(&h,len(v(p.x,p.y-2.60f,p.z))-.155f,SAFIRA);u(&h,torus(v(p.x,p.y-2.60f,p.z),.155f,.022f),OURO);u(&h,l2(l2(p.x,p.y-2.60f)-.155f,p.z)-.020f,OURO);
  {float s4=star2(p.x,p.y-2.98f,.27f,.10f,4);u(&h,mx(s4,fabsf(p.z)-.014f-.5f*mx(-s4,0))*.6f,OURO);}
  u(&h,mx((l2(l2(R,(p.y-1.55f)*.95f)-.62f,0)-.0f)-.02f,1.30f-p.y)*.7f,VELUDO);
 }
 return h;}
static V normal(V p){float e=.0012f;H a=map(v(p.x+e,p.y-e,p.z-e)),b=map(v(p.x-e,p.y-e,p.z+e)),c=map(v(p.x-e,p.y+e,p.z-e)),d=map(v(p.x+e,p.y+e,p.z+e));return nrm(v(a.d-b.d-c.d+d.d,-a.d-b.d+c.d+d.d,-a.d+b.d-c.d+d.d));}
static float march(V o,V d,float tmax,int*m){float t=.01f;for(int i=0;i<190;i++){H h=map(add(o,mul(d,t)));if(h.d<.0007f+.0002f*t){*m=h.m;return t;}t+=h.d*.88f;if(t>tmax)break;}*m=0;return -1;}
static float soft(V d,V c,float w,float hh,float e){V f=nrm(c),r=nrm(v(f.z,0,-f.x)),up=v(f.y*r.z-f.z*r.y,f.z*r.x-f.x*r.z,f.x*r.y-f.y*r.x);float k=dot(d,f);if(k<=0)return 0;float x=dot(d,r)/k,y=dot(d,up)/k;return ss(w+e,w-e,fabsf(x))*ss(hh+e,hh-e,fabsf(y));}
static V env(V d){ // estúdio escuro com três painéis de luz e um horizonte
 float y=d.y;V c=add(mul(v(.10f,.07f,.17f),1),mul(v(.35f,.30f,.48f),ss(-.1f,1,y)*.55f));c=add(c,mul(v(.30f,.18f,.42f),.8f*expf(-powf((y+.02f)/.14f,2))));c=mul(c,1-.72f*ss(-.05f,-.6f,y));
 c=add(c,mul(v(1,.97f,.92f),5.2f*soft(d,v(-1.1f,.75f,.9f),.34f,.95f,.10f)));c=add(c,mul(v(.86f,.80f,1),3.0f*soft(d,v(1.5f,.35f,.45f),.16f,1.0f,.08f)));c=add(c,mul(v(1,.96f,.9f),3.4f*soft(d,v(.1f,1.3f,.25f),.55f,.30f,.12f)));c=add(c,mul(v(.95f,.86f,.92f),.62f*soft(d,v(.15f,.12f,1),.62f,.55f,.5f)));c=add(c,mul(v(.75f,.45f,1),1.6f*soft(d,v(.4f,.1f,-1),.5f,.5f,.3f)));return c;}
static float ao(V p,V n){float o=0,s=1;for(int i=1;i<=5;i++){float h=.05f*i;o+=(h-map(add(p,mul(n,h))).d)*s;s*=.72f;}return cl(1-1.9f*o,0,1);}
static float hsh(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static float noi(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float r=0;for(int i=0;i<8;i++)r+=hsh(x+(i&1),y+(i>>1&1),z+(i>>2))*((i&1)?a:1-a)*((i>>1&1)?b:1-b)*((i>>2)?c:1-c);return r;}
static int MODO;
static V cor(V p,V d,int m,int nv){V n=normal(p);
 if(MODO==1||0){float f=.55f*noi(mul(p,7))+.3f*noi(mul(p,19))+.15f*noi(mul(p,47));V L=nrm(v(-.6f,.9f,.75f));float k=mx(dot(n,L),0),o=ao(p,n);V b=mul(v(.36f,.33f,.43f),.55f+.75f*f);float rim=powf(1-mx(-dot(d,n),0),3);return add(mul(b,(.22f+.30f*(n.y*.5f+.5f))*o+1.15f*k*(.35f+.65f*o)),mul(v(.35f,.28f,.5f),.35f*rim*o));}
 V f0,df=v(0,0,0);float ro=0;switch(m){
  case OURO:f0=v(1.0f,.68f,.22f);break;case OURO2:f0=v(.86f,.46f,.13f);break;case PRATA:f0=v(.90f,.91f,.96f);break;case BRONZE:f0=v(.86f,.43f,.19f);break;case PAG:f0=v(1.0f,.80f,.42f);break;
  case PEDRA:{float g=noi(add(mul(p,3),v(noi(mul(p,5))*2,0,0)));f0=v(.05f,.05f,.055f);df=add(v(.035f,.020f,.060f),mul(v(.10f,.055f,.16f),powf(1-fabsf(2*g-1),9)));break;}
  case VELUDO:f0=v(.02f,.02f,.02f);df=v(.095f,.010f,.17f);break;case ROXO:f0=v(.10f,.07f,.14f);df=v(.085f,.010f,.17f);break;
  case RUBI:f0=v(.14f,.05f,.06f);df=v(.36f,.004f,.025f);break;case SAFIRA:f0=v(.08f,.09f,.16f);df=v(.008f,.045f,.38f);break;default:f0=v(.17f,.13f,.22f);df=v(.15f,.022f,.36f);}
 (void)ro;float c=mx(-dot(d,n),0),fr=powf(1-c,5);V F=add(f0,mul(sub(v(1,1,1),f0),fr*(m==VELUDO?.1f:.9f)));V r=sub(d,mul(n,2*dot(d,n)));float o=ao(p,n);V R;int mm;
 if(nv<2){float t=march(add(p,mul(n,.006f)),r,4,&mm);R=t>0?cor(add(add(p,mul(n,.006f)),mul(r,t)),r,mm,nv+1):env(r);}else R=mul(env(r),.6f);
 V out=mul(had(F,R),.45f+.55f*o);
 if(df.x+df.y+df.z>0){V L=nrm(v(-.6f,.8f,.75f));float k=mx(dot(n,L),0);V a=mul(df,(.35f+.45f*(n.y*.5f+.5f))*o+1.1f*k*(.4f+.6f*o));out=add(out,a);
  if(m==RUBI||m==SAFIRA||m==AMET){V t2=nrm(add(mul(d,.75f),mul(n,-.45f)));float in=.5f+.5f*sinf(t2.x*9+t2.y*13+p.y*5)*cosf(t2.z*11+p.x*7);out=add(out,mul(df,2.4f*in*in*in+1.1f*powf(1-c,2)));V e=env(v(-t2.x,t2.y,-t2.z));out=add(out,had(df,mul(e,.55f)));}
  if(m==VELUDO)out=add(out,mul(v(.42f,.13f,.62f),.62f*powf(1-c,2.2f)*o));}
 return out;}
static int L,Al,AA,Q;static float*img;static unsigned char*out;static int prox=0;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static float aces(float x){x*=.82f;return cl(x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f),0,1);}
static void*fio(void*z){(void)z;V tg=v(0,1.70f,0),o=v(.0f,2.75f,9.6f),f=nrm(sub(tg,o)),r=nrm(v(-f.z,0,f.x)),up=v(r.y*f.z-r.z*f.y,r.z*f.x-r.x*f.z,r.x*f.y-r.y*f.x);float alt=1.98f/9.6f;for(;;){pthread_mutex_lock(&mu);int y=prox++;pthread_mutex_unlock(&mu);if(y>=Al)break;for(int x=0;x<L;x++){
  V s=v(0,0,0);float al=0;float gl[32]={0};for(int j=0;j<AA*AA;j++){float px=((x+(j%AA+.5f)/AA)/L*2-1)*alt*L/Al,py=(1-(y+(j/AA+.5f)/AA)/Al*2)*alt;V d=nrm(add(f,add(mul(r,px),mul(up,py))));
   // esfera que envolve tudo, para não caminhar no vazio
   V oc=sub(o,v(0,1.7f,0));float b=dot(oc,d),c2=dot(oc,oc)-2.05f*2.05f,D=b*b-c2;if(D<0)continue;float t0=-b-sqrtf(D);V oo=add(o,mul(d,t0));int m;float t=march(oo,d,4.2f,&m);if(t<0)continue;V p=add(oo,mul(d,t));al+=1;
   if(MODO==2){V n=normal(p),re=sub(d,mul(n,2*dot(d,n)));float k=re.x*.62f+re.y*.30f+p.x*.30f+p.y*.10f-.17f;for(int q=0;q<Q;q++){float c=-1.35f+2.7f*(q+.5f)/Q,e=(k-c)/.13f;gl[q]+=expf(-e*e)*(m==PEDRA?.18f:m==VELUDO?.05f:1);}}
   else{V c=cor(p,d,m,0);s=add(s,v(aces(c.x),aces(c.y),aces(c.z)));}}
  float n2=AA*AA;if(MODO==2){for(int q=0;q<Q;q++){unsigned char*o2=out+((size_t)(q*Al+y)*L+x)*4;o2[0]=255;o2[1]=250;o2[2]=236;o2[3]=255*cl(gl[q]/n2*.95f,0,1);}}
  else{unsigned char*o2=out+((size_t)y*L+x)*4;if(al>0){o2[0]=255*powf(s.x/al,1/2.2f);o2[1]=255*powf(s.y/al,1/2.2f);o2[2]=255*powf(s.z/al,1/2.2f);}o2[3]=255*al/n2;}}}return 0;}
int main(int c,char**a){(void)c;T=atoi(a[1]);MODO=atoi(a[2]);L=atoi(a[3]);Al=atoi(a[4]);AA=atoi(a[5]);Q=atoi(a[6]);out=calloc((size_t)L*Al*(MODO==2?Q:1),4);pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,fio,0);for(int i=0;i<2;i++)pthread_join(t[i],0);FILE*f=fopen(a[7],"wb");fwrite(out,4,(size_t)L*Al*(MODO==2?Q:1),f);fclose(f);return 0;}
