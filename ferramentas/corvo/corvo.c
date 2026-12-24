// Corvo 3D — modelo por funções de distância (SDF) + ray marching.
// uso: ./corvo pose frame largura altura aa saida.rgba
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define I static inline
I V v(float x,float y,float z){return (V){x,y,z};}
I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
I V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
I float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} I float len(V a){return sqrtf(dot(a,a));}
I V nrm(V a){return mul(a,1.f/(len(a)+1e-9f));} I V crs(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
I V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
I float mx(float a,float b){return a>b?a:b;} I float mn(float a,float b){return a<b?a:b;}
I float cl(float x,float a,float b){return x<a?a:x>b?b:x;} I float mixf(float a,float b,float t){return a+(b-a)*t;}
I float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
I float smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
I float smax(float a,float b,float k){return -smin(-a,-b,k);}
I V rx(V p,float a){float c=cosf(a),s=sinf(a);return v(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
I V ry(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
I V rz(V p,float a){float c=cosf(a),s=sinf(a);return v(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
I float ell(V p,V r){float k0=len(v(p.x/r.x,p.y/r.y,p.z/r.z)),k1=len(v(p.x/(r.x*r.x),p.y/(r.y*r.y),p.z/(r.z*r.z)));return k0*(k0-1)/(k1+1e-6f);}
I float cap(V p,V a,V b,float r0,float r1){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-mixf(r0,r1,h);}
I float rbox(V p,V b,float r){V q=v(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len(v(mx(q.x,0),mx(q.y,0),mx(q.z,0)))+mn(mx(q.x,mx(q.y,q.z)),0)-r;}
I float hash(float n){float s=sinf(n*127.1f)*43758.5453f;return s-floorf(s);}

enum{M_FEA=1,M_BEAK,M_EYE,M_LID,M_LEG,M_COVER,M_PAGE,M_GOLD,M_COVER2,M_COVER3,M_GLASS,M_TEXT,M_MOUTH};
typedef struct{V b,a,s,n;float L,w,bend,id;}Fe;   // pena: base, eixo, lado, normal
typedef struct{int n;Fe f[64];V c;float r;V A,B;float ar;}Wing;
static Wing W[2],T; static Fe NB[9];
// pose
static float hyaw,hpitch,hroll,beakOpen,lid,lowlid,brow,bpitch,lookx,looky,hdrop; static int folded=0,prop,glasses;
static V HC; // centro da cabeça
#define PI 3.14159265f

I V rotax(V p,V k,float a){float c=cosf(a),s=sinf(a);return add(add(mul(p,c),mul(crs(k,p),s)),mul(k,dot(k,p)*(1-c)));}
static void mkfe(Fe*f,V b,V a,V n,float L,float w,float bend,float id){a=nrm(a);n=nrm(sub(n,mul(a,dot(n,a))));f->b=b;f->a=a;f->n=n;f->s=crs(n,a);f->L=L;f->w=w;f->bend=bend;f->id=id;}
// asa: ombro, punho, normal do plano, ângulos do leque, comprimentos
static void mkwing(Wing*w,V sh,V wr,V N,float a0,float a1,float L0,float L1,float seed){
  w->n=0;V A=nrm(sub(wr,sh));N=nrm(N);
  int c1=13,c2=11,c3=9;
  for(int i=0;i<c1;i++){float t=i/(float)(c1-1);V b=mixv(sh,wr,cl(.05f+t*1.05f,0,1));V d=rotax(A,N,mixf(a0,a1,t));
    mkfe(&w->f[w->n++],add(b,mul(N,.004f*i-.05f)),d,N,mixf(L0,L1,powf(t,.8f)),.085f,.10f,seed+i);}
  for(int i=0;i<c2;i++){float t=i/(float)(c2-1);V b=mixv(sh,wr,cl(.0f+t*1.04f,0,1));V d=rotax(A,N,mixf(a0,a1*.92f,t));
    mkfe(&w->f[w->n++],add(b,mul(N,.004f*i+.005f)),d,N,mixf(L0,L1,t)*.62f,.082f,.14f,seed+20+i);}
  for(int i=0;i<c3;i++){float t=i/(float)(c3-1);V b=mixv(sh,wr,cl(-.03f+t*1.04f,0,1));V d=rotax(A,N,mixf(a0,a1*.85f,t));
    mkfe(&w->f[w->n++],add(b,mul(N,.004f*i+.05f)),d,N,mixf(L0,L1,t)*.36f,.08f,.2f,seed+40+i);}
  w->A=add(sh,mul(N,.03f));w->B=add(wr,mul(N,.03f));w->ar=.095f;
  V c=mul(add(sh,wr),.5f);float r=0;for(int i=0;i<w->n;i++){V e=add(w->f[i].b,mul(w->f[i].a,w->f[i].L));r=mx(r,len(sub(e,c)));r=mx(r,len(sub(w->f[i].b,c)));}
  w->c=c;w->r=r+.1f;
}
typedef struct{float d;int m;float u,w,id,t;}H; // t: posição na pena
I float feather(const Fe*f,V p,float*l,float*w){V q=sub(p,f->b);float a=dot(q,f->a),s=dot(q,f->s),n=dot(q,f->n);
  n+=f->bend*(a*a)*.6f+1.6f*s*s; float hl=f->L*.5f;*l=a/f->L;*w=s/f->w;
  // ponta levemente afilada
  float ww=f->w*(1.f-.35f*ss(.55f,1.f,a/f->L));
  return ell(v(a-hl,s,n),v(hl,ww,.017f));}
// escamas de penas (telhado) -> deslocamento
I float shingle(float th,float vv,float M,float*oid,float*ot,float*ow){
  float r0=floorf(vv);
  for(int k=1;k>=-0;k--){float r=r0-k;float t=(vv-r)/1.75f;if(t<0||t>1)continue;
    float u=th*M/(2*PI)+.5f*((int)r&1);float c=floorf(u);float du=u-c-.5f;
    float hw=t<.45f?.58f:.58f*sqrtf(mx(0,1-(t-.45f)*(t-.45f)/(.55f*.55f)));
    if(fabsf(du)<hw||k==0){*oid=c*7.3f+r*13.1f;*ot=t;*ow=du*2;return (t*.9f+.1f)-1.3f*du*du;}
  } *oid=0;*ot=0;*ow=0;return 0;}

I void take(H*h,float d,int m,float u,float w,float id,float t){if(d<h->d){h->d=d;h->m=m;h->u=u;h->w=w;h->id=id;h->t=t;}}
I V toHead(V p){V q=sub(p,HC);q=ry(q,-hyaw);q=rx(q,-hpitch);q=rz(q,-hroll);return q;}
static void book(H*h,V p,V c,float yaw,V b,int mat){
  V q=ry(sub(p,c),yaw);float bd=rbox(q,add(b,v(.05f,.05f,.05f)),.02f);if(bd>h->d+.05f)return; 
  float cover=mx(rbox(q,b,.035f),-rbox(sub(q,v(.06f,0,0)),v(b.x+.02f,b.y-.032f,b.z+.1f),.01f));
  take(h,cover,mat,q.x/b.x,q.z/b.z,q.y/b.y,0);
  float pg=rbox(sub(q,v(-.0f,0,0)),v(b.x-.035f,b.y-.025f,b.z-.035f),.01f);
  take(h,pg,M_PAGE,q.y*160,q.x,0,0);
}
static H scene(V p){
  H h={1e9f,0,0,0,0,0};
  // --- corpo + pescoço + cabeça
  V hp=toHead(p);
  float bs=len(sub(p,v(0,1.2f,0)))-1.45f;
  if(bs<h.d){
    V bp=rx(sub(p,v(0,.98f,-.02f)),bpitch);
    float body=ell(sub(bp,v(0,.03f,0)),v(.45f,.60f,.47f));
    body=smin(body,ell(sub(bp,v(0,.14f,.17f)),v(.42f,.42f,.42f)),.2f);
    V nb=v(0,1.32f,.06f),nt=add(HC,v(0,-.1f,-.05f));
    float neck=cap(p,nb,nt,.34f,.29f);
    float head=ell(sub(hp,v(0,.02f,-.02f)),v(.405f,.375f,.42f));
    head=smin(head,ell(sub(hp,v(0,-.08f,.17f)),v(.27f,.22f,.26f)),.16f); // face
    float tor=smin(body,neck,.26f);tor=smin(tor,head,.16f);
    if(folded)for(int s=-1;s<=1;s+=2){V q=sub(p,v(s*.40f,1.0f,.0f));q=rx(q,.34f);q=rz(q,s*.10f);tor=smin(tor,ell(q,v(.15f,.46f,.33f)),.05f);}
    float rump=ell(rx(sub(p,v(0,.72f,-.36f)),-.7f),v(.24f,.2f,.36f));tor=smin(tor,rump,.2f);
    for(int s=-1;s<=1;s+=2){tor=smin(tor,ell(sub(p,v(s*.2f,.52f,.05f)),v(.16f,.22f,.18f)),.14f);}
    // sobrancelhas
    for(int s=-1;s<=1;s+=2){V a=v(s*.13f,.205f-brow*.07f,.36f),b=v(s*.37f,.165f+brow*.05f,.17f),mm=v(s*.25f,.225f-brow*.01f,.29f);tor=smin(tor,mn(cap(hp,a,mm,.024f,.036f),cap(hp,mm,b,.036f,.028f)),.08f);}
    if(tor<.09f){
      // eixo do tronco para as escamas
      float y=p.y,hh=ss(1.45f,1.75f,y);
      V ax=v(0,y,mixf(-.02f,.02f,ss(.6f,1.3f,y)));ax=mixv(ax,v(HC.x,y,HC.z-.02f),hh);
      V qh=ry(sub(p,ax),-hyaw*hh);
      float th=atan2f(qh.x,qh.z+1e-5f);
      float yy=mixf(y,hp.y+HC.y,hh);
      float id,t,w,dd;
      float hw=ss(1.6f,1.78f,yy);
      float vv=(2.6f-yy)/(yy>1.73f?.058f:.082f)+(yy>1.73f?0:4.39f);
      dd=shingle(th,vv,yy>1.73f?38:30,&id,&t,&w);
      float amp=mixf(.020f,.009f,hw);
      // hackles do peito mais fofos
      amp+=.012f*ss(.35f,0,fabsf(y-1.35f))*ss(0,.3f,p.z);
      float facef=hh*ss(.2f,.38f,hp.z); amp*=1-.75f*facef;
      take(&h,tor-dd*amp+.3f*amp,M_FEA,t,w,id,t);
    } else take(&h,tor-.02f,M_FEA,0,0,0,0);
  }
  // --- bico e olhos
  float hb=len(sub(hp,v(0,-.05f,.35f)))-1.0f;
  if(hb<h.d){
    float Lb=.80f;V q=sub(hp,v(0,-.055f,.33f));
    {float t=cl(q.z/Lb,0,1);float yc=.02f-.17f*t*t*t-.01f*t;float k=powf(1-t*.985f,.62f);float wy=.150f*k+.006f,wx=.118f*k+.006f;
      float yy=(q.y-yc);float d=(sqrtf(q.x*q.x/(wx*wx)+yy*yy/(wy*wy)+1e-6f)-1)*mn(wx,wy)*.85f;
      if(q.z>Lb)d=len(sub(q,v(0,.02f-.18f,Lb)))-.012f; if(q.z<0)d=mx(d,-q.z-.1f);
      float cut=-(yy+.028f*(1-t)+.004f);d=smax(d,cut,.02f);
      // aresta do culmen
      d-=.006f*ss(.03f,0,fabsf(q.x))*ss(0,.05f,yy);
      take(&h,d*.8f,M_BEAK,q.x,yy,t,t);}
    {V r=rx(sub(q,v(0,-.03f,-.05f)),-beakOpen);float t=cl(r.z/(Lb*.90f),0,1);float yc=.0f-.105f*t*t*t+.012f*sinf(t*PI);float k=powf(1-t*.985f,.6f);float wy=.085f*k+.005f,wx=.100f*k+.005f;
      float yy=r.y-yc;float d=(sqrtf(r.x*r.x/(wx*wx)+yy*yy/(wy*wy)+1e-6f)-1)*mn(wx,wy)*.85f;
      if(r.z>Lb*.9f)d=len(sub(r,v(0,-.105f,Lb*.9f)))-.01f; if(r.z<0)d=mx(d,-r.z-.05f);
      d=smax(d,yy-.012f,.015f);take(&h,d*.8f,beakOpen>.12f&&yy>-.006f&&fabsf(r.x)<wx*.75f?M_MOUTH:M_BEAK,r.x,yy,t,t);}
    // cerdas nasais
    for(int i=0;i<9;i++){float l,w;float d=feather(&NB[i],hp,&l,&w);take(&h,d*.8f,M_FEA,l,w,NB[i].id,l);}
    for(int s=-1;s<=1;s+=2){
      V e=v(s*.222f,.042f,.305f);V o=nrm(v(s*.52f,.05f,.85f));V q=sub(hp,e);float R=.140f;
      float d=len(q)-R; V up=nrm(sub(v(-s*.10f*brow,1,0),mul(o,o.y)));
      take(&h,d,M_EYE,dot(q,nrm(crs(up,o)))/R,dot(q,up)/R,s,dot(q,o)/R);
      float hgt=mixf(.78f,-1.02f,lid)*R; float ld=smax(len(q)-(R+.017f),hgt-dot(q,up)-.10f*dot(q,o)*(1-lid)-lid*.30f*R*(1-powf(dot(q,nrm(crs(up,o)))/R,2))+lid*.30f*R,.012f);
      take(&h,ld,M_LID,dot(q,up)/R,(dot(q,up)-hgt)/R,s,dot(q,nrm(crs(up,o)))/R);
      if(lowlid>0){float g=mixf(-.95f,.05f,lowlid)*R;float bulge=.35f*R-.35f*R*powf(dot(q,nrm(crs(up,o)))/R,2);float l2=smax(len(q)-(R+.015f),dot(q,up)-g-bulge*lowlid,.012f);take(&h,l2,M_LID,0,.5f,s,0);}
      // anel ocular
      float pl=dot(q,o)-.045f;V ip=sub(q,mul(o,dot(q,o)));float rr=len(ip)-(.133f);float ring=sqrtf(rr*rr+pl*pl)-.020f;take(&h,ring,M_LID,.2f,.6f,s,0);
      if(glasses){V gc=sub(hp,add(v(s*.215f,.005f,.415f),mul(o,.035f)));V go=nrm(v(s*.34f,-.04f,.94f));float gp=dot(gc,go);V gi=sub(gc,mul(go,gp));float gr=len(gi)-.198f;
        take(&h,sqrtf(gr*gr+gp*gp)-.0135f,M_GOLD,0,0,0,0);
        take(&h,cap(hp,v(s*.385f,.05f,.38f),v(s*.44f,.10f,-.05f),.011f,.011f),M_GOLD,0,0,0,0);}
    }
    if(glasses){V a=v(-.055f,.05f,.50f),b=v(.055f,.05f,.50f);float d=cap(hp,a,v(0,.085f,.52f),.012f,.012f);d=mn(d,cap(hp,v(0,.085f,.52f),b,.012f,.012f));take(&h,d,M_GOLD,0,0,0,0);}
  }
  // --- asas e cauda
  for(int k=0;k<3;k++){Wing*w=k<2?&W[k]:&T;float b=len(sub(p,w->c))-w->r;if(b>h.d||b>.25f){if(b<h.d&&b>.25f)take(&h,b,M_FEA,0,0,0,0);continue;}
    for(int i=0;i<w->n;i++){float l,ww;float d=feather(&w->f[i],p,&l,&ww);take(&h,d*.75f,M_FEA,l,ww,w->f[i].id,l);}
    if(k<2){float d=cap(p,w->A,w->B,w->ar*1.15f,w->ar*.8f);if(d<.06f){V a=nrm(sub(w->B,w->A));V q=sub(p,w->A);float l=dot(q,a);V n=W[k].f[0].n;V r=sub(q,mul(a,l));float th=atan2f(dot(r,crs(a,n)),dot(r,n));float id,t,wd;float dd=shingle(th,l*9+20,9,&id,&t,&wd);d-=dd*.022f;take(&h,d*.8f,M_FEA,t,wd,id+300,t);}else take(&h,d*.8f,M_FEA,0,0,0,0);}
  }
  // --- pernas
  float lb=len(sub(p,v(0,.2f,.1f)))-.62f;
  if(lb<h.d){for(int s=-1;s<=1;s+=2){V hip=v(s*.2f,.42f,.05f),an=v(s*.21f,.045f,.06f);float d=cap(p,hip,an,.042f,.034f);
      d-=.004f*sinf(p.y*90)*ss(.0f,.1f,p.y)*0.6f;
      V tt[4]={v(s*.21f,.03f,.36f),v(s*.21f+.15f,.03f,.29f),v(s*.21f-.15f,.03f,.29f),v(s*.21f,.03f,-.16f)};
      for(int i=0;i<4;i++){V m=mixv(an,tt[i],.5f);m.y+=.045f;d=smin(d,cap(p,an,m,.033f,.028f),.03f);d=smin(d,cap(p,m,tt[i],.028f,.024f),.02f);
        V cd=nrm(sub(tt[i],an));V cl1=add(tt[i],mul(v(cd.x,-.25f,cd.z),.075f));float c=cap(p,tt[i],cl1,.02f,.004f);take(&h,c,M_BEAK,0,0,0,.5f);}
      take(&h,d*.9f,M_LEG,p.y,0,0,0);}}
  // --- objetos
  if(prop==1){book(&h,p,v(0,-.095f,.05f),.18f,v(.72f,.095f,.50f),M_COVER);book(&h,p,v(.04f,-.30f,.04f),-.12f,v(.80f,.110f,.56f),M_COVER2);book(&h,p,v(-.03f,-.50f,.05f),.07f,v(.76f,.088f,.54f),M_COVER3);}
  if(prop==2){ // livro aberto apoiado diante do corvo
    V q=rx(sub(p,v(0,.20f,.86f)),-.62f);float bb=rbox(q,v(.95f,.3f,.6f),.02f);if(bb<h.d){
      float x=fabsf(q.x);float curve=.085f*expf(-x*7.f)*-1+.055f*sinf(cl(x/.70f,0,1)*PI*.9f);
      float yy=q.y-curve;float d=rbox(sub(v(x,yy,q.z),v(.35f,.0f,0)),v(.35f,.045f,.44f),.012f)*.7f;
      int txt=0;float lx=x-.09f,lz=q.z+.34f;if(yy>.03f&&lx>0&&lx<.52f&&lz>0&&lz<.68f){float r=lz/.068f;float fr=r-floorf(r);float e=(fmodf(floorf(r),5)==4)?.30f:.52f;if(fr>.30f&&fr<.62f&&lx<e&&hash(floorf(lx*36)+floorf(r)*3.7f+(q.x>0?50:0))>.14f)txt=1;}
      take(&h,d,txt?M_TEXT:M_PAGE,q.y*170,q.x,0,yy>.035f?1:0);
      float c=rbox(sub(v(x,q.y-.02f*x,q.z),v(.37f,-.062f,0)),v(.38f,.018f,.475f),.012f)*.8f;take(&h,c,M_COVER,q.x,q.z,0,0);}
    book(&h,p,v(0,-.095f,.35f),.06f,v(.86f,.095f,.80f),M_COVER2);
  }
  return h;
}
static float D(V p){return scene(p).d;}
static V normal(V p,float e){V a=v(1,-1,-1),b=v(-1,-1,1),c=v(-1,1,-1),d=v(1,1,1);
  return nrm(add(add(mul(a,D(add(p,mul(a,e)))),mul(b,D(add(p,mul(b,e))))),add(mul(c,D(add(p,mul(c,e)))),mul(d,D(add(p,mul(d,e)))))));}
I float box(V d,V c,float w0,float w1){return ss(w0,w1,dot(d,c));}
static V KEY,RIMA,RIMB,FILL;
static V env(V d,float ro){float s=ro*.35f;V c=mixv(v(.035f,.035f,.05f),v(.30f,.33f,.45f),ss(-.4f,1,d.y));
  c=add(c,mul(v(1.f,.95f,.9f),3.4f*box(d,KEY,.80f-s,.93f+s*.2f)));
  c=add(c,mul(v(.55f,.80f,1.25f),3.2f*box(d,RIMA,.70f-s,.92f)));
  c=add(c,mul(v(1.05f,.55f,1.2f),3.0f*box(d,RIMB,.70f-s,.92f)));
  c=add(c,mul(v(.8f,.85f,1.f),.55f*box(d,FILL,.70f-s,.95f)));return c;}
static float shadow(V p,V l){float r=1,t=.03f;for(int i=0;i<26;i++){float d=D(add(p,mul(l,t)));r=mn(r,9*d/t);if(r<.02f)return 0;t+=cl(d,.025f,.22f);if(t>3)break;}return cl(r,0,1);}
static float ao(V p,V n){float o=0,s=1;for(int i=1;i<=4;i++){float h=.035f*i*i*.55f+.01f;o+=(h-D(add(p,mul(n,h))))*s;s*=.62f;}return cl(1-2.4f*o,0,1);}
I float ggx(V n,V vv,V l,float a){V h=nrm(add(vv,l));float nh=mx(dot(n,h),0),nl=mx(dot(n,l),0),nv=mx(dot(n,vv),.05f);float a2=a*a*a*a;float d=nh*nh*(a2-1)+1;float k=a*a*.5f;return a2/(PI*d*d)*nl/(4*(nl*(1-k)+k)*(nv*(1-k)+k));}
static V shade(V p,V rd,H h){
  V n=normal(p,.0022f);V vv=mul(rd,-1);float sh=shadow(add(p,mul(n,.012f)),KEY),occ=ao(p,n);
  V al=v(.02f,.02f,.026f),spc=v(.04f,.04f,.04f);float ro=.42f,envk=1;V emi=v(0,0,0);float irid=0;
  switch(h.m){
  case M_FEA:{ // barbas diagonais + raque
    float r=hash(h.id);float b=sinf((h.t*46+fabsf(h.w)*16+r*6))*.5f+.5f;float rac=ss(.09f,.0f,fabsf(h.w));
    float edge=ss(.70f,1.f,h.t);al=mul(v(.0068f,.0070f,.0100f),.7f+.6f*r+.4f*b);al=add(al,mul(v(.010f,.011f,.017f),edge*.6f+rac*.4f));spc=v(.024f,.025f,.030f);
    ro=.40f+.10f*r-.07f*b;irid=.85f+.4f*b;n=nrm(add(n,mul(v(r-.5f,hash(h.id+3)-.5f,hash(h.id+7)-.5f),.16f)));break;}
  case M_BEAK:al=v(.012f,.012f,.015f);ro=.27f+.12f*hash(floorf(h.t*60));ro=mixf(ro,.36f,.8f);spc=v(.032f,.032f,.035f);break;
  case M_MOUTH:al=v(.30f,.07f,.09f);ro=.4f;break;
  case M_LID:al=mixv(v(.010f,.0105f,.015f),v(.10f,.095f,.125f),ss(.13f,.0f,fabsf(h.w)));ro=.78f;spc=v(.02f,.02f,.024f);if(lid>.9f){float yl=h.u+.18f+.34f*(1-h.t*h.t);al=mixv(mul(al,1.5f),v(.34f,.31f,.42f),ss(.085f,.045f,fabsf(yl))*ss(.98f,.8f,fabsf(h.t)));}break;
  case M_LEG:al=v(.020f,.020f,.026f);ro=.38f;break;
  case M_EYE:{float x=h.u-lookx,y=h.w-looky;float r=sqrtf(x*x+y*y);float a=atan2f(y,x);float fib=.5f+.5f*sinf(a*37)*sinf(a*23+1);
    V iris=mixv(v(1.0f,.60f,.13f),v(.55f,.19f,.02f),ss(.45f,.80f,r));iris=mul(iris,.72f+.45f*fib);iris=mul(iris,.65f+.7f*ss(.6f,-.7f,y));
    al=mixv(iris,v(.03f,.012f,.01f),ss(.74f,.84f,r));al=mixv(v(.004f,.004f,.006f),al,ss(.42f,.47f,r));
    emi=mul(al,.30f*ss(.44f,.5f,r)*ss(.8f,.7f,r));ro=.09f;spc=v(.05f,.05f,.05f);break;}
  case M_COVER:al=v(.070f,.006f,.014f);goto bk;case M_COVER2:al=v(.007f,.013f,.040f);goto bk;case M_COVER3:al=v(.006f,.030f,.027f);
  bk:ro=.55f;spc=v(.02f,.02f,.02f);{float g=0;if(fabsf(h.w)<=1.05f&&prop!=2){float z=fabsf(h.w);if((z>.66f&&z<.71f)||(z>.75f&&z<.77f))g=1;}if(g){al=v(.75f,.48f,.16f);ro=.28f;spc=v(.75f,.5f,.2f);}}break;
  case M_PAGE:al=mul(v(.80f,.72f,.58f),h.t>.5f?1:.72f+.28f*(sinf(h.u)*.5f+.5f));ro=.8f;break;
  case M_TEXT:al=v(.16f,.13f,.12f);ro=.8f;break;
  case M_GOLD:al=v(.30f,.19f,.06f);spc=v(1.f,.70f,.30f);ro=.22f;break;}
  float ndv=mx(dot(n,vv),0),kd=mx(dot(n,KEY),0);
  V dif=v(0,0,0);dif=add(dif,mul(v(3.1f,2.95f,2.8f),kd*sh));
  dif=add(dif,mul(v(.42f,.45f,.62f),(.55f+.45f*n.y)*occ));dif=add(dif,mul(v(.55f,.55f,.65f),mx(dot(n,FILL),0)*occ));
  dif=add(dif,mul(v(.6f,.85f,1.4f),mx(dot(n,RIMA),0)*.7f*occ));dif=add(dif,mul(v(1.1f,.6f,1.3f),mx(dot(n,RIMB),0)*.6f*occ));
  V c=had(al,dif);
  float fr=powf(1-ndv,5);V F=add(spc,mul(sub(v(1,1,1),spc),fr*(h.m==M_PAGE||h.m==M_TEXT?.1f:.55f)));
  V r=sub(rd,mul(n,2*dot(rd,n)));V sp=mul(env(r,ro),occ*(1.05f-ro)*envk);
  sp=add(sp,mul(v(3.1f,2.95f,2.8f),ggx(n,vv,KEY,ro)*sh*3));
  if(h.m==M_FEA){float ph=ndv*1.25f+.25f*hash(h.id+1)+.25f*n.y;V t1=v(.16f,.30f,1.0f),t2=v(.56f,.20f,1.0f),t3=v(.05f,.62f,.75f);
    V tint=ph<.6f?mixv(t2,t1,ss(.1f,.6f,ph)):mixv(t1,t3,ss(.6f,1.35f,ph));
    c=add(c,had(mul(tint,.034f*irid),sp));}
  if(h.m==M_BEAK)sp=had(sp,v(.62f,.72f,.66f));
  c=add(c,had(F,sp));
  if(h.m==M_EYE){V r2=r;float g=box(r2,nrm(v(-.45f,.62f,.64f)),.955f,.972f)*5+box(r2,nrm(v(.55f,-.25f,.8f)),.975f,.985f)*1.3f;c=add(c,v(g,g,g));}
  return add(c,emi);
}
I float aces(float x){x*=.95f;return cl((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f),0,1);}
I float srgb(float x){return x<.0031308f?12.92f*x:1.055f*powf(x,1/2.4f)-.055f;}
static void foldwing(int k,int s,float lift){folded=1;V sh=v(s*.50f,1.12f,-.16f),wr=v(s*.545f,.84f,.20f);
  // plano quase sagital; penas apontam para trás/baixo
  mkwing(&W[k],sh,wr,v(s*1.f,.10f,.12f),s*.95f,s*1.10f,.78f,.92f,k*100);W[k].ar=.03f;}
static void openwing(int k,int s,float up){V sh=v(s*.36f,1.30f,.0f);V d=v(s*cosf(up),sinf(up),.10f);V wr=add(sh,mul(nrm(d),.50f));
  mkwing(&W[k],sh,wr,v(s*.10f,.0f,1),-s*1.6f,-s*.05f,.46f,.74f,k*100);}
int main(int c,char**a){
  const char*pose=a[1];int fr=atoi(a[2]),w=atoi(a[3]),hh=atoi(a[4]),aa=atoi(a[5]);
  // quadros: 0 neutro, 1 pálpebra meia, 2 fechada, 3..6 movimento
  float m=fr>=3?(fr-2)/6.f:0;m=m*m*(3-2*m);lid=fr==1?.55f:fr==2?1:0.0f;
  float camyaw=.46f;brow=.12f;bpitch=.10f;V sc=v(0,0,0);
  hdrop=0;
  if(!strcmp(pose,"ola")){prop=1;hyaw=.05f-.20f*m;hroll=.04f+.20f*m;hpitch=.02f;foldwing(0,1,0);foldwing(1,-1,0);lookx=.02f;}
  else if(!strcmp(pose,"lendo")){prop=2;glasses=1;hyaw=.16f-.34f*m;hpitch=.40f;hroll=.02f;brow=-.1f;looky=-.22f;hdrop=.09f;foldwing(0,1,0);foldwing(1,-1,0);if(fr==0||fr>2)lid=.14f;}
  else if(!strcmp(pose,"curioso")){prop=0;hyaw=.10f;hroll=.36f-.62f*m;hpitch=-.04f;brow=-.7f;foldwing(0,1,0);foldwing(1,-1,0);lid=fr==0||fr>2?0:lid;}
  else if(!strcmp(pose,"feliz")){prop=0;hyaw=.08f;hroll=-.06f+.12f*m;hpitch=-.16f;brow=-.5f;beakOpen=.30f-.10f*m;lowlid=.55f;openwing(0,1,.55f+.38f*m);openwing(1,-1,.55f+.38f*m);bpitch=.02f;}
  HC=v(0,1.86f-hdrop,.12f+hdrop*.9f);
  // cauda
  T.n=0;for(int i=0;i<7;i++){float t=(i-3)/3.f;mkfe(&T.f[T.n++],v(t*.10f,.74f+.012f*(3-abs(i-3)),-.46f),v(t*.20f,-.42f,-1),v(0,1,-.35f),.74f-.05f*fabsf(t),.085f,.10f,500+i);}
  T.c=v(0,.58f,-.8f);T.r=.62f;
  for(int i=0;i<9;i++){float t=(i-4)/4.f;mkfe(&NB[i],v(t*.10f,.075f-.055f*t*t,.315f),v(t*.17f,-.12f-.18f*fabsf(t),1),v(t*.8f,1,0.1f),.27f-.05f*fabsf(t),.040f,.25f,700+i);}
  V tgt=v(.02f,.88f,.10f);float dist=7.4f,fov=.435f;
  if(!strcmp(pose,"ola"))tgt.y=.80f;if(prop==1||prop==2)fov=.445f;
  if(!strcmp(pose,"busto")){hyaw=.02f-.16f*m;hroll=.05f+.16f*m;foldwing(0,1,0);foldwing(1,-1,0);tgt=v(.06f,1.66f,.12f);fov=.235f;}
  V ro=add(tgt,v(sinf(camyaw)*dist,.55f,cosf(camyaw)*dist));V f=nrm(sub(tgt,ro)),r=nrm(crs(f,v(0,1,0))),u=crs(r,f);
  KEY=nrm(add(add(mul(r,-.55f),mul(u,.75f)),mul(f,-.65f)));FILL=nrm(add(add(mul(r,.7f),mul(u,.05f)),mul(f,-.8f)));
  RIMA=nrm(add(add(mul(r,-.85f),mul(u,.30f)),mul(f,.62f)));RIMB=nrm(add(add(mul(r,.85f),mul(u,.42f)),mul(f,.55f)));
  unsigned char*o=malloc(w*hh*4);
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<hh;y++)for(int x=0;x<w;x++){float R=0,G=0,B=0,A=0;
    for(int k=0;k<aa*aa;k++){float px=((x+(k%aa+.5f)/aa)-w*.5f)/(hh*.5f)*fov*.5f,py=-((y+(k/aa+.5f)/aa)-hh*.5f)/(hh*.5f)*fov*.5f;
      V rd=nrm(add(f,add(mul(r,px),mul(u,py))));float t=dist-2.0f;int hit=0;H h;
      for(int i=0;i<150;i++){V p=add(ro,mul(rd,t));h=scene(p);if(h.d<.0012f){hit=1;break;}t+=h.d*.72f;if(t>dist+2.4f)break;}
      if(hit){V col=shade(add(ro,mul(rd,t)),rd,h);R+=aces(col.x);G+=aces(col.y);B+=aces(col.z);A+=1;}}
    unsigned char*q=o+(y*w+x)*4;if(A>0){q[0]=255*srgb(R/A)+.5f;q[1]=255*srgb(G/A)+.5f;q[2]=255*srgb(B/A)+.5f;q[3]=255*A/(aa*aa)+.5f;}else q[0]=q[1]=q[2]=q[3]=0;}
  FILE*fo=fopen(a[6],"wb");fwrite(o,1,w*hh*4,fo);fclose(fo);return 0;}
