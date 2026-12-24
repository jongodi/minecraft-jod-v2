// A small path tracer for Minecraft geometry: faces in a grid of blocks, textures with holes, a sun with
// a width, a sky that lights, light that bounces, water one sees into, lamps. Three lights in one go.
// gcc -O3 -march=native -ffast-math -fopenmp ljos.c -o ljos -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef float f3[3];
typedef struct{float n[3],dn,a[3],da,b[3],db,uv[6];uint16_t tex;uint8_t tri,fl,col[3],bl;}Q; // plane, the two ways across it, uv; fl: 1 no light from the map
typedef struct{int off;uint16_t w,h;uint8_t kind,emit,pad[2];}Tx; // kind: 0 full, 1 holes, 2 see-through, 3 water, 4 leaves, 5 polished, 6 metal, 7 lava
typedef struct{float p[3],r,c[3],lo[3],hi[3];}Lamp;
static Q*q;static int nq;static Tx*tx;static int nt;static uint32_t*texel;static Lamp*lamp;static int nl;
static int GX,GY,GZ;static uint32_t*cs,*ref;static uint8_t*co;static int CX,CY,CZ;static uint8_t*BL;
static float lin[256];
#define CELL(x,y,z) (((size_t)(z)*GX+(x))*GY+(y))
static inline uint32_t rng(uint32_t*s){uint32_t x=*s;x^=x<<13;x^=x>>17;x^=x<<5;return *s=x;}
static inline float rf(uint32_t*s){return (rng(s)>>8)*(1.f/16777216);}
static inline uint32_t mix(uint32_t h){h^=h>>16;h*=0x7feb352d;h^=h>>15;h*=0x846ca68b;h^=h>>16;return h;}
static inline float dot(const float*a,const float*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
static inline void norm(float*a){float l=1/sqrtf(dot(a,a)+1e-20f);a[0]*=l;a[1]*=l;a[2]*=l;}
typedef struct{int i;float t,s,u;}Hit;
static inline uint32_t tap(const Q*k,float s,float u){const Tx*x=tx+k->tex;float U=k->uv[0]+s*k->uv[2]+u*k->uv[4],V=k->uv[1]+s*k->uv[3]+u*k->uv[5];int a=(int)floorf(U*x->w),b=(int)floorf(V*x->h);a%=x->w;b%=x->h;if(a<0)a+=x->w;if(b<0)b+=x->h;return texel[x->off+b*x->w+a];}
// nearest face along a ray. shadow: what light is let through goes into thr, and the first full face ends it
static int trace(const float*o,const float*d,float tmin,float tmax,Hit*H,float*thr){
  float id[3];for(int k=0;k<3;k++)id[k]=1/(fabsf(d[k])<1e-9f?(d[k]<0?-1e-9f:1e-9f):d[k]);const float hi[3]={GX,GY,GZ};float t0=tmin,t1=tmax;
  for(int k=0;k<3;k++){float a=(0-o[k])*id[k],b=(hi[k]-o[k])*id[k];if(a>b){float c=a;a=b;b=c;}if(a>t0)t0=a;if(b<t1)t1=b;}
  if(t0>=t1)return 0;int p[3],st[3];float tm[3],td[3];float te=t0+1e-4f;
  #define PUT(T) for(int k=0;k<3;k++){float v=o[k]+d[k]*(T);int c=(int)floorf(v);p[k]=c<0?0:c>=(int)hi[k]?(int)hi[k]-1:c;st[k]=d[k]>0?1:-1;td[k]=fabsf(id[k]);tm[k]=((p[k]+(d[k]>0))-o[k])*id[k];}
  PUT(te)
  float t=t0,best=t1;int bi=-1;float bs=0,bu=0;
  for(int g=0;g<6000;g++){
    if(!co[((size_t)(p[2]>>3)*CX+(p[0]>>3))*CY+(p[1]>>3)]){ // eight blocks each way with nothing in them
      float e=1e9f;int m=0;for(int k=0;k<3;k++){float v=((d[k]>0?((p[k]>>3)+1)<<3:(p[k]>>3)<<3)-o[k])*id[k];if(v<e){e=v;m=k;}}
      int to=d[m]>0?((p[m]>>3)+1)<<3:((p[m]>>3)<<3)-1; // stepped over by hand: a ray almost along the others hardly moves across this one, and would be found on the same side again
      t=e;if(t>=t1||to<0||to>=(int)hi[m])break;te=t+2e-4f;PUT(te) p[m]=to;tm[m]=((to+(d[m]>0))-o[m])*id[m];for(int k=0;k<3;k++){float v=o[k]+d[k]*te;if(k!=m&&(v<0||v>=hi[k]))goto ut;}continue;}
    size_t c=CELL(p[0],p[1],p[2]);int ax=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);float ex=tm[ax]+2e-4f;
    for(uint32_t r=cs[c];r<cs[c+1];r++){const Q*k=q+ref[r];float dd=dot(k->n,d);if(fabsf(dd)<1e-8f)continue;float h=(k->dn-dot(k->n,o))/dd;if(h<=tmin||h>=best||h>ex)continue;
      float x=o[0]+d[0]*h,y=o[1]+d[1]*h,z=o[2]+d[2]*h,s=k->a[0]*x+k->a[1]*y+k->a[2]*z+k->da;if(s<-1e-5f||s>1.00001f)continue;float u=k->b[0]*x+k->b[1]*y+k->b[2]*z+k->db;if(u<-1e-5f||u>1.00001f||(k->tri&&s+u>1.00001f))continue;
      s=s<1e-5f?1e-5f:s>.99999f?.99999f:s;u=u<1e-5f?1e-5f:u>.99999f?.99999f:u;int kd=tx[k->tex].kind;
      if(kd){uint32_t v=tap(k,s,u);int A=v>>24;if(kd==1||kd==4){if(A<100)continue;}else if(kd==2&&A<8)continue;
        if(thr&&(kd==2||kd==3)){if(kd==3){thr[0]*=.72f;thr[1]*=.86f;thr[2]*=.94f;}else{float w=A/255.f;for(int m=0;m<3;m++)thr[m]*=1-w*.75f*(1-((v>>(8*m))&255)/255.f)-.06f;}if(thr[1]<.02f)return 1;continue;}}
      if(thr)return 1;best=h;bi=ref[r];bs=s;bu=u;}
    if(bi>=0&&best<=tm[ax]+2e-4f)break;
    t=tm[ax];if(t>=best)break;p[ax]+=st[ax];if(p[ax]<0||p[ax]>=(int)hi[ax])break;tm[ax]+=td[ax];}
  ut:if(bi<0)return 0;H->i=bi;H->t=best;H->s=bs;H->u=bu;return 1;}
static uint32_t hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float vn(float x,float z,int s){int a=floorf(x),c=floorf(z);float u=x-a,w=z-c;u=u*u*(3-2*u);w=w*w*(3-2*w);
  #define R_(i,j) ((hsh(a+i,s,c+j)&0xffff)/65535.f)
  return (R_(0,0)*(1-u)+R_(1,0)*u)*(1-w)+(R_(0,1)*(1-u)+R_(1,1)*u)*w;}
// ---- the three lights ----
static float SD[3][3]={{-.66f,.60f,.46f},{-.86f,.27f,.44f},{-.40f,.80f,.46f}};static const float SR[3]={.022f,.045f,.05f};
static const float SC[3][3]={{4.30f,3.55f,2.60f},{5.0f,2.35f,.95f},{.13f,.18f,.33f}};
static int nosky;
static void sky(int l,const float*d,float*o){if(nosky){o[0]=o[1]=o[2]=0;return;}float y=d[1]<0?0:d[1],k=powf(1-y,3),s=dot(d,SD[l]);s=s<0?0:s;
  static const float Z[3][3]={{.50f,.76f,1.30f},{.36f,.40f,.74f},{.055f,.085f,.200f}},Hz[3][3]={{.92f,1.10f,1.34f},{1.25f,.74f,.56f},{.100f,.130f,.250f}},G[3][3]={{.5f,.42f,.28f},{1.7f,.70f,.22f},{.02f,.03f,.05f}};
  float g=powf(s,5);for(int c=0;c<3;c++)o[c]=Z[l][c]*(1-k)+Hz[l][c]*k+G[l][c]*g;if(d[1]<0)for(int c=0;c<3;c++)o[c]*=.55f;}
static const float LW[3]={.05f,.42f,.80f};static const float LC[3]={2.0f,1.02f,.40f};
static float blk(const float*p,const float*n){float gx=p[0]+n[0]*.5f-.5f,gy=p[1]+n[1]*.5f-.5f,gz=p[2]+n[2]*.5f-.5f;int x=floorf(gx),y=floorf(gy),z=floorf(gz);float u=gx-x,v=gy-y,w=gz-z,s=0,ws=0;
  for(int i=0;i<8;i++){int a=x+(i&1),b=y+(i>>1&1),c=z+(i>>2);if(a<0||b<0||c<0||a>=GX||b>=GY||c>=GZ)continue;uint8_t e=BL[CELL(a,b,c)];if(!e)continue;float k=((i&1)?u:1-u)*((i>>1&1)?v:1-v)*((i>>2)?w:1-w);s+=(e-1)*k;ws+=k;}
  if(ws<.02f)return 0;s/=ws*15;return s*s*s*(.35f+.65f*s);}
typedef struct{float p[3],n[3],alb[3],em[3];int kd,q;}Sf;
static void surf(const float*o,const float*d,const Hit*h,Sf*s){const Q*k=q+h->i;for(int c=0;c<3;c++)s->p[c]=o[c]+d[c]*h->t;float f=dot(k->n,d)>0?-1:1;for(int c=0;c<3;c++)s->n[c]=k->n[c]*f;
  uint32_t v=tap(k,h->s,h->u);const Tx*x=tx+k->tex;s->kd=x->kind;s->q=h->i;for(int c=0;c<3;c++){int e=((v>>(8*c))&255)*k->col[c]/255;s->alb[c]=lin[e]*.92f;}
  if(x->pad[0]==1)for(int c=0;c<3;c++)s->alb[c]*=1.45f; // grass, which the map tints darker than daylight has it
  if(s->kd==4){static const float V[3]={1.75f,1.55f,1.2f};for(int c=0;c<3;c++){float a=s->alb[c]*V[c];s->alb[c]=a>.8f?.8f:a;}}
  float e=0;if(x->emit){float l=.3f*(v&255)+.55f*((v>>8)&255)+.15f*((v>>16)&255);e=x->emit==201?.085f:x->emit==202?.06f:x->emit==204?.22f:x->emit==205?.85f:x->emit==206?1.f:x->emit==207?.075f:x->emit>=200?1:l>x->emit?(l-x->emit)/(256.f-x->emit):0;}for(int c=0;c<3;c++){s->em[c]=e*s->alb[c];if(x->emit==208){s->em[c]=s->alb[c]*.62f;s->alb[c]=0;}}} // 208: a flame, which shines and takes no light
static void basis(const float*n,float*a,float*b){float s=n[2]>=0?1:-1,k=-1/(s+n[2]),m=n[0]*n[1]*k;a[0]=1+s*n[0]*n[0]*k;a[1]=s*m;a[2]=-s*n[0];b[0]=m;b[1]=s+n[1]*n[1]*k;b[2]=-n[1];}
static void cosd(const float*n,float u,float v,float*d){float a[3],b[3];basis(n,a,b);float r=sqrtf(u),p=6.2831853f*v,x=r*cosf(p),y=r*sinf(p),z=sqrtf(1-u);for(int c=0;c<3;c++)d[c]=a[c]*x+b[c]*y+n[c]*z;norm(d);}
// sunlight on a point: leaves pass some of what falls on their backs
static void sunon(int l,const Sf*s,float r1,float r2,float*o){o[0]=o[1]=o[2]=0;if(nosky)return;float nd=dot(s->n,SD[l]),w=s->kd==4?.50f+.60f*fabsf(nd):nd;if(w<=0)return;
  float a[3],b[3],d[3];basis(SD[l],a,b);float r=SR[l]*sqrtf(r1),p=6.2831853f*r2;for(int c=0;c<3;c++)d[c]=SD[l][c]+a[c]*r*cosf(p)+b[c]*r*sinf(p);norm(d);float side=dot(s->n,d)<0?-1:1;float e[3];for(int c=0;c<3;c++)e[c]=s->p[c]+s->n[c]*.003f*side;float th[3]={1,1,1};Hit h;if(trace(e,d,.002f,900,&h,th))return;for(int c=0;c<3;c++)o[c]=SC[l][c]*w*th[c];}
static uint32_t*ls;static uint16_t*lr;static int LX,LY,LZ;
static void lampcells(void){LX=(GX+15)/16;LY=(GY+15)/16;LZ=(GZ+15)/16;size_t n=(size_t)LX*LY*LZ;ls=calloc(n+1,4);for(int go=0;go<2;go++){uint32_t at=0;for(int z=0;z<LZ;z++)for(int x=0;x<LX;x++)for(int y=0;y<LY;y++){ls[((size_t)z*LX+x)*LY+y]=at;float a[3]={x*16.f,y*16.f,z*16.f};for(int i=0;i<nl;i++){int k=1;for(int c=0;c<3;c++)if(lamp[i].hi[c]<a[c]||lamp[i].lo[c]>a[c]+16)k=0;if(k){if(go)lr[at]=i;at++;}}}ls[n]=at;if(!go)lr=malloc(2*(size_t)at+2);}}
#define ML 200
static void lampon(const Sf*s,uint32_t*sd,float*o){o[0]=o[1]=o[2]=0;if(!nl)return;int lx=(int)s->p[0]>>4,ly=(int)s->p[1]>>4,lz=(int)s->p[2]>>4;if(lx<0||ly<0||lz<0||lx>=LX||ly>=LY||lz>=LZ)return;size_t lc=((size_t)lz*LX+lx)*LY+ly;int in[ML],m=0;float w[ML],W=0;for(uint32_t q_=ls[lc];q_<ls[lc+1]&&m<ML;q_++){int i=lr[q_];const Lamp*L=lamp+i;int k=1;for(int c=0;c<3;c++)if(s->p[c]<L->lo[c]||s->p[c]>L->hi[c])k=0;if(!k)continue;float v[3]={L->p[0]-s->p[0],L->p[1]-s->p[1],L->p[2]-s->p[2]},r2=dot(v,v);in[m]=i;w[m]=(L->c[0]+L->c[1]+L->c[2])/(r2+L->r*L->r*4);{float a=dot(s->n,v);if(s->kd!=4&&a<-L->r)continue;}W+=w[m++];}
  if(!m)return;float x=rf(sd)*W;int k=0;while(k<m-1&&x>w[k])x-=w[k++];const Lamp*L=lamp+in[k];float z=1-2*rf(sd),p=6.2831853f*rf(sd),r=sqrtf(1-z*z),t[3]={L->p[0]+L->r*r*cosf(p),L->p[1]+L->r*z,L->p[2]+L->r*r*sinf(p)},d[3]={t[0]-s->p[0],t[1]-s->p[1],t[2]-s->p[2]};float r2=dot(d,d),l=sqrtf(r2);for(int c=0;c<3;c++)d[c]/=l;float nd=dot(s->n,d);if(s->kd==4)nd=.3f+.5f*fabsf(nd);if(nd<=0)return;
  float e[3];for(int c=0;c<3;c++)e[c]=s->p[c]+s->n[c]*.003f;float th[3]={1,1,1};Hit h;float far=l-L->r*1.75f;if(far>.01f&&trace(e,d,.002f,far,&h,th))return;float g=nd/(r2+.35f*L->r*L->r)*W/w[k];for(int c=0;c<3;c++)o[c]=L->c[c]*g*th[c];}
// what comes back from a direction, one bounce on, and the rest guessed at from the sky and the lamps there
static void from(const float*o,const float*d,uint32_t*sd,float L[3][3]){Hit h;float oo[3]={o[0],o[1],o[2]},w[3]={1,1,1};float t=.002f;
  for(int g=0;g<5;g++){if(!trace(oo,d,t,900,&h,0)){for(int l=0;l<3;l++){float s[3];sky(l,d,s);for(int c=0;c<3;c++)L[l][c]=s[c]*w[c];}return;}
    Sf s;surf(oo,d,&h,&s);if(s.kd==2){uint32_t v=tap(q+h.i,h.s,h.u);float A=(v>>24)/255.f;for(int c=0;c<3;c++)w[c]*=1-A*.75f*(1-s.alb[c])-.06f;t=h.t+.002f;continue;}
    float b=blk(s.p,s.n),lp[3];lampon(&s,sd,lp);for(int l=0;l<3;l++){float sn[3],am[3],up[3]={s.n[0]*.5f,.6f+s.n[1]*.5f,s.n[2]*.5f};norm(up);sunon(l,&s,rf(sd),rf(sd),sn);sky(l,up,am);for(int c=0;c<3;c++)L[l][c]=w[c]*(s.alb[c]*(sn[c]+am[c]*.42f+LC[c]*b*LW[l]*1.5f+lp[c])+(s.kd==7?0:s.em[c]*(l==0?.6f:l==1?1.6f:2.6f)));}
    return;}
  memset(L,0,36);}
static void tone(float*v){ // AgX (Troy Sobotka), as fitted by Benjamin Wrensch, a little more contrast than its plain look
  float a[3]={.842479062f*v[0]+.0784335999f*v[1]+.0792237451f*v[2],.0423282422f*v[0]+.878468636f*v[1]+.0791661274f*v[2],.0423756549f*v[0]+.0784336f*v[1]+.879142973f*v[2]};
  for(int c=0;c<3;c++){float x=log2f(a[c]>1e-10f?a[c]:1e-10f);x=x<-12.47393f?-12.47393f:x>4.026069f?4.026069f:x;x=(x+12.47393f)/16.500002f;float x2=x*x,x4=x2*x2;a[c]=15.5f*x4*x2-40.14f*x4*x+31.96f*x4-6.868f*x2*x+.4298f*x2+.1191f*x-.00232f;a[c]=a[c]<0?0:powf(a[c],1.34f);}
  float l=.2126f*a[0]+.7152f*a[1]+.0722f*a[2];for(int c=0;c<3;c++)a[c]=l+1.34f*(a[c]-l);
  v[0]=1.19687900f*a[0]-.0980208811f*a[1]-.0990297441f*a[2];v[1]=-.0528968518f*a[0]+1.15190313f*a[1]-.0989611768f*a[2];v[2]=-.0529716355f*a[0]-.0980434501f*a[1]+1.15107367f*a[2];}
static inline uint8_t out8(float x){return x<=0?0:x>=1?255:(uint8_t)(x*255+.5f);}
int main(int ac,char**av){
  // scene out w h ppb ox oy ss | with a camera: scene out w h -fov ex ey ez  tx ty tz ss
  FILE*f=fopen(av[1],"rb");int hd[8];fread(hd,4,8,f);GX=hd[0];GY=hd[1];GZ=hd[2];nq=hd[3];nt=hd[4];int ntx=hd[5];nl=hd[6];nosky=hd[7];
  q=malloc(sizeof(Q)*(size_t)nq);fread(q,sizeof(Q),nq,f);tx=malloc(sizeof(Tx)*nt);fread(tx,sizeof(Tx),nt,f);texel=malloc(4*(size_t)ntx);fread(texel,4,ntx,f);lamp=malloc(sizeof(Lamp)*(nl+1));fread(lamp,sizeof(Lamp),nl,f);
  size_t nc=(size_t)GX*GY*GZ;BL=malloc(nc);fread(BL,1,nc,f);cs=malloc(4*(nc+2));fread(cs,4,nc+1,f);ref=malloc(4*(size_t)cs[nc]);fread(ref,4,cs[nc],f);fclose(f);
  CX=(GX+7)/8;CY=(GY+7)/8;CZ=(GZ+7)/8;co=calloc((size_t)CX*CY*CZ,1);for(int z=0;z<GZ;z++)for(int x=0;x<GX;x++)for(int y=0;y<GY;y++){size_t c=CELL(x,y,z);if(cs[c+1]>cs[c])co[((size_t)(z>>3)*CX+(x>>3))*CY+(y>>3)]=1;}
  lampcells();for(int i=0;i<256;i++){float s=i/255.f;lin[i]=s<=.04045f?s/12.92f:powf((s+.055f)/1.055f,2.4f);}
  for(int l=0;l<3;l++)norm(SD[l]);
  int w=atoi(av[3]),h=atoi(av[4]);float ppb=atof(av[5]);int persp=ppb<0;float ox=0,oy=0,eye[3],F[3],R[3],U[3];int ss;float fov=0,fgd=0,fgy=0;float ccx=0,ccy=0,ccz=0;
  if(persp){fov=tanf(-ppb*M_PI/360);for(int c=0;c<3;c++){eye[c]=atof(av[6+c]);F[c]=atof(av[9+c])-eye[c];}norm(F);float up[3]={0,1,0};R[0]=F[1]*up[2]-F[2]*up[1];R[1]=F[2]*up[0]-F[0]*up[2];R[2]=F[0]*up[1]-F[1]*up[0];norm(R);U[0]=R[1]*F[2]-R[2]*F[1];U[1]=R[2]*F[0]-R[0]*F[2];U[2]=R[0]*F[1]-R[1]*F[0];ss=atoi(av[12]);if(ac>13){fgd=atof(av[13]);fgy=atof(av[14]);}}
  else{ox=atof(av[6]);oy=atof(av[7]);ss=atoi(av[8]);ccx=atof(av[9]);ccy=atof(av[10]);ccz=atof(av[11]);float yaw=M_PI/4,pit=33*M_PI/180;F[0]=sinf(yaw)*cosf(pit);F[1]=-sinf(pit);F[2]=-cosf(yaw)*cosf(pit);R[0]=cosf(yaw);R[1]=0;R[2]=sinf(yaw);U[0]=sinf(yaw)*sinf(pit);U[1]=cosf(pit);U[2]=-cosf(yaw)*sinf(pit);}
  int nn=ss*ss;uint8_t*Hr=getenv("HRAUN")?calloc((size_t)w*h,1):0; // where lava is seen on the west face, for the page to let it move there
  uint8_t*O[3],*Mk=fgd>0?calloc((size_t)w*h,1):0;int L0=0,L1=nosky?1:3;float*Gl[3]={0};for(int l=L0;l<L1;l++){O[l]=calloc((size_t)w*h,4);Gl[l]=calloc((size_t)((w+3)/4)*((h+3)/4)*3,4);}
  int botn=getenv("BOTN")!=0;float cx0=0,cy0=0,fw=w,fh=h;if(getenv("PART"))sscanf(getenv("PART"),"%f %f %f %f",&cx0,&cy0,&fw,&fh); // a part of a larger picture
  float fog=getenv("FOG")?atof(getenv("FOG")):0,fog0=getenv("FOG0")?atof(getenv("FOG0")):0;
  const int TS=512,PD=20;int tw=(w+TS-1)/TS,th=(h+TS-1)/TS,done=0;
  #pragma omp parallel for schedule(dynamic,1)
  for(int tl=0;tl<tw*th;tl++){int X0=tl%tw*TS-PD,Y0=tl/tw*TS-PD,B=TS+2*PD;size_t n=(size_t)B*B;
    float*D=calloc(n*9,4),*I=calloc(n*9,4),*A=calloc(n*3,4),*N=calloc(n*4,4),*Pz=calloc(n*3,4),*Cv=calloc(n,4),*Fg=calloc(n,4),*G_=calloc(n*9,4),*Lv=calloc(n,4),*dist=calloc(n,4);int any=0;
    for(int py=0;py<B;py++)for(int px=0;px<B;px++){int gx=X0+px,gy=Y0+py;if(gx<0||gy<0||gx>=w||gy>=h)continue;size_t i=(size_t)py*B+px;uint32_t sd=mix(gx*73856093u^gy*19349663u)|1;float r1=rf(&sd),r2=rf(&sd),r3=rf(&sd),r4=rf(&sd);
      for(int s=0;s<nn;s++){float jx=(s%ss+.5f)/ss,jy=(s/ss+.5f)/ss;float o[3],d[3];
        if(persp){float a=((gx+cx0+jx)/fw*2-1)*fov*fw/fh,b=(1-(gy+cy0+jy)/fh*2)*fov;for(int c=0;c<3;c++){o[c]=eye[c];d[c]=F[c]+R[c]*a+U[c]*b;}norm(d);}
        else{float a=((gx+jx)-w/2.f)/ppb-ox,b=-(((gy+jy)-h/2.f)/ppb-oy);o[0]=ccx+R[0]*a+U[0]*b-F[0]*900;o[1]=ccy+U[1]*b-F[1]*900;o[2]=ccz+R[2]*a+U[2]*b-F[2]*900;for(int c=0;c<3;c++)d[c]=F[c];}
        float T[3]={1,1,1},tm=.001f,wet=-1;Hit H;Sf S;int hit=0;float add[3][3]={{0}};
        for(int g=0;g<14;g++){
          if(!trace(o,d,tm,3000,&H,0)){hit=g?2:0;if(botn&&!g){hit=3;static const float DP[3][3]={{.16f,.42f,.92f},{.34f,.26f,.52f},{.010f,.018f,.055f}},FC_[3][3]={{.95f,1.22f,1.60f},{1.65f,.98f,.74f},{.05f,.075f,.17f}};float y=d[1]<0?-d[1]:0,k=expf(-y*3.1f);for(int l=L0;l<L1;l++)for(int c=0;c<3;c++)add[l][c]=DP[l][c]*(1-k)+FC_[l][c]*k;}break;}
          surf(o,d,&H,&S);
          if(wet>=0){float k=H.t-wet;T[0]*=expf(-k*.52f);T[1]*=expf(-k*.20f);T[2]*=expf(-k*.115f);wet=S.kd==3?-1:H.t;}
          if(S.kd==3){int in=dot(q[H.i].n,d)<0; // the water's face: some sky, or what stands on the shore, and the bed through it
            if(in){float nn_[3]={S.n[0],S.n[1],S.n[2]};if(S.n[1]>.5f){float x=S.p[0],z=S.p[2],e=.06f;
                #define WV(x,z) (vn((x)*.55f,(z)*1.35f,1)+.5f*vn((x)*1.5f+4,(z)*3.1f,2)+.22f*vn((x)*4.3f,(z)*7.7f,3))
                float a=WV(x,z);nn_[0]-=(WV(x+e,z)-a)/e*.050f;nn_[2]-=(WV(x,z+e)-a)/e*.040f;norm(nn_);}
              float cs_=-dot(nn_,d);cs_=cs_<0?0:cs_;float fr=.03f+.97f*powf(1-cs_,5);fr=S.n[1]>.5f?.05f+fr*1.5f:.05f;float rd[3];for(int c=0;c<3;c++)rd[c]=d[c]+2*cs_*nn_[c];norm(rd);if(rd[1]<.02f&&S.n[1]>.5f)rd[1]=.02f;float e[3];for(int c=0;c<3;c++)e[c]=S.p[c]+S.n[c]*.004f;float L[3][3];from(e,rd,&sd,L);
              for(int l=L0;l<L1;l++){float sp=dot(rd,SD[l]);sp=sp>0?powf(sp,420)*(l==2?26.f:9.f):0;float sn[3]={0};if(sp>.01f)sunon(l,&S,.3f,.3f,sn);for(int c=0;c<3;c++)add[l][c]+=T[c]*(fr*L[l][c]+sp*sn[c]*fr*3);}
              // light scattered in the water itself
              float up[3]={0,1,0};static const float W_[3]={.040f,.165f,.300f};for(int l=L0;l<L1;l++){float s1[3],s2[3];Sf t=S;t.n[0]=0;t.n[1]=1;t.n[2]=0;t.kd=0;if(S.n[1]<=.5f){t.p[1]+=.0f;s2[0]=s2[1]=s2[2]=0;for(int c=0;c<3;c++)s2[c]=SC[l][c]*.35f;}else sunon(l,&t,rf(&sd),rf(&sd),s2);sky(l,up,s1);float b=blk(S.p,S.n);for(int c=0;c<3;c++)add[l][c]+=T[c]*(1-fr)*W_[c]*(s2[c]*.42f+s1[c]*.75f+LC[c]*b*LW[l]*.8f);}
              for(int c=0;c<3;c++)T[c]*=(1-fr)*.62f;wet=H.t;}else wet=-1;
            tm=H.t+.002f;continue;}
          if(S.kd==2){uint32_t v=tap(q+H.i,H.s,H.u);float a=(v>>24)/255.f;float L[3][3];float cs_=fabsf(dot(S.n,d)),fr=.04f+.96f*powf(1-cs_,5);float rd[3];for(int c=0;c<3;c++)rd[c]=d[c]-2*dot(d,S.n)*S.n[c];float e[3];for(int c=0;c<3;c++)e[c]=S.p[c]+S.n[c]*.004f;from(e,rd,&sd,L);
            Sf t=S;t.kd=4;float b=blk(S.p,S.n);for(int l=L0;l<L1;l++){float sn[3],am[3];sunon(l,&t,rf(&sd),rf(&sd),sn);sky(l,S.n,am);for(int c=0;c<3;c++)add[l][c]+=T[c]*(fr*L[l][c]+a*.55f*S.alb[c]*(sn[c]*.6f+am[c]*.6f+LC[c]*b*LW[l]*2.2f));}
            for(int c=0;c<3;c++)T[c]*=(1-fr)*(1-a*.55f)*(1-a*.8f*(1-S.alb[c]));tm=H.t+.002f;continue;}
          hit=1;break;}
        any|=hit;if(!hit)continue;Cv[i]+=1;if(fgd>0){float v=(S.p[0]-eye[0])*F[0]+(S.p[1]-eye[1])*F[1]+(S.p[2]-eye[2])*F[2];if(v<fgd||S.p[1]<fgy)Fg[i]+=1;}
        if(hit>=2){for(int l=L0;l<L1;l++)for(int c=0;c<3;c++)D[i*9+l*3+c]+=add[l][c];continue;}
        float g1=fmodf(r1+s*.7548777f,1),g2=fmodf(r2+s*.5698403f,1),h1=fmodf(r3+s*.7548777f,1),h2=fmodf(r4+s*.5698403f,1);
        float b=blk(S.p,S.n),lp[3];lampon(&S,&sd,lp);
        // under the water what light there is has come through it
        float wa[3]={1,1,1};
        for(int l=L0;l<L1;l++){float sn[3];sunon(l,&S,g1,g2,sn);float ek=S.kd==7?(l==0?3.2f:l==1?2.7f:1.75f):nosky?2.1f:l==0?1.0f:l==1?2.6f:4.2f;for(int c=0;c<3;c++){float e_=T[c]*S.em[c]*ek;D[i*9+l*3+c]+=add[l][c]+(S.kd==7?0:T[c]*S.alb[c]*sn[c]*wa[c])+e_;G_[i*9+l*3+c]+=e_;}}
        if(S.kd==7){dist[i]+=H.t;if(fabsf(S.n[0])>.5f)Lv[i]+=1;continue;}dist[i]+=H.t;
        float dd[3],e[3],L[3][3];cosd(S.n,h1,h2,dd);for(int c=0;c<3;c++)e[c]=S.p[c]+S.n[c]*.003f;from(e,dd,&sd,L);
        if(S.kd==5||S.kd==6){float cs_=-dot(S.n,d),rd[3],M[3][3],fr=S.kd==6?.55f:.05f+.5f*powf(1-cs_,5),ro=S.kd==6?.16f:.05f;for(int c=0;c<3;c++)rd[c]=d[c]+2*cs_*S.n[c]+(rf(&sd)-.5f)*ro*2;norm(rd);from(e,rd,&sd,M);for(int l=L0;l<L1;l++)for(int c=0;c<3;c++)D[i*9+l*3+c]+=T[c]*fr*M[l][c]*(S.kd==6?S.alb[c]*1.6f:1);}
        for(int l=L0;l<L1;l++)for(int c=0;c<3;c++)I[i*9+l*3+c]+=L[l][c]+LC[c]*b*LW[l]+lp[c];
        for(int c=0;c<3;c++){A[i*3+c]+=T[c]*S.alb[c];N[i*4+c]+=S.n[c];Pz[i*3+c]+=S.p[c];}N[i*4+3]+=1;}
      if(N[i*4+3]>0){float k=1/N[i*4+3];for(int c=0;c<9;c++)I[i*9+c]*=k;for(int c=0;c<3;c++){N[i*4+c]*=k;Pz[i*3+c]*=k;}}}
    if(any){ // the bounced light is even over a face: smoothed there, and the pictures on the faces left sharp
      float*J=malloc(n*36);for(int it=0,st=1;it<4;it++,st*=2){static const float K[3]={1,.66f,.17f};
        for(int py=0;py<B;py++)for(int px=0;px<B;px++){size_t i=(size_t)py*B+px;if(N[i*4+3]<=0){memcpy(J+i*9,I+i*9,36);continue;}float s[9]={0},W=0;const float*ni=N+i*4,*pi=Pz+i*3;float nl_=dot(ni,ni);
          float fw=1/(.10f*st+.10f);
          for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){int a=px+x*st,c_=py+y*st;if(a<0||c_<0||a>=B||c_>=B)continue;size_t j=(size_t)c_*B+a;if(N[j*4+3]<=0)continue;const float*nj=N+j*4,*pj=Pz+j*3;float nd=dot(ni,nj)/(nl_+1e-6f);if(nd<.75f)continue;float v[3]={pj[0]-pi[0],pj[1]-pi[1],pj[2]-pi[2]};float pd=fabsf(dot(v,ni))*fw,r2=dot(v,v);float k=K[abs(x)]*K[abs(y)]*expf(-pd*pd*8)*(nd>1?1:nd*nd*nd*nd)*N[j*4+3]/(1+r2*.35f);for(int c=0;c<9;c++)s[c]+=I[j*9+c]*k;W+=k;}
          for(int c=0;c<9;c++)J[i*9+c]=W>0?s[c]/W:I[i*9+c];}
        float*t=I;I=J;J=t;}
      free(J);
      for(int py=PD;py<PD+TS;py++)for(int px=PD;px<PD+TS;px++){int gx=X0+px,gy=Y0+py;if(gx>=w||gy>=h)continue;size_t i=(size_t)py*B+px;if(Cv[i]<=0)continue;float k=1/Cv[i];
        for(int l=L0;l<L1;l++){static const float EX[3]={.88f,.80f,1.35f},FC[3][3]={{.95f,1.22f,1.60f},{1.65f,.98f,.74f},{.05f,.075f,.17f}};float ex=nosky?1.12f:EX[l]*(botn?(l==0?1.22f:l==1?1.05f:.42f):1);uint8_t*p=O[l]+((size_t)gy*w+gx)*4;float v[3],fk=fog>0?1-expf(-fog*(dist[i]*k>fog0?dist[i]*k-fog0:0)):0;for(int c=0;c<3;c++){v[c]=(D[i*9+l*3+c]*k+A[i*3+c]*k*I[i*9+l*3+c]);v[c]=(v[c]*(1-fk)+FC[l][c]*fk)*ex;}
          if(Gl[l]){float*g=Gl[l]+((size_t)(gy/4)*((w+3)/4)+gx/4)*3;for(int c=0;c<3;c++){float a=G_[i*9+l*3+c]*k*Cv[i]/nn*ex/16;
            #pragma omp atomic
            g[c]+=a;}}
          tone(v);for(int c=0;c<3;c++)p[c]=out8(v[c]);p[3]=(uint8_t)(Cv[i]/nn*255+.5f);}if(Hr)Hr[(size_t)gy*w+gx]=(uint8_t)(Lv[i]/nn*255+.5f);if(Mk)Mk[(size_t)gy*w+gx]=(uint8_t)(Fg[i]/nn*255+.5f);}}
    free(D);free(I);free(A);free(N);free(Pz);free(Cv);free(Fg);free(G_);free(Lv);free(dist);
    #pragma omp critical
    {done++;if(done%20==0){fprintf(stderr,"%d/%d ",done,tw*th);}}}
  for(int l=L0;l<L1;l++){char nm[400];snprintf(nm,400,"%s-%d.raw",av[2],l);FILE*g=fopen(nm,"wb");fwrite(O[l],1,(size_t)w*h*4,g);fclose(g);snprintf(nm,400,"%s-g%d.raw",av[2],l);g=fopen(nm,"wb");fwrite(Gl[l],4,(size_t)((w+3)/4)*((h+3)/4)*3,g);fclose(g);} // and what shines by itself, for the glow round it
  if(Hr){char nm[400];snprintf(nm,400,"%s-h.raw",av[2]);FILE*g=fopen(nm,"wb");fwrite(Hr,1,(size_t)w*h,g);fclose(g);}
  if(Mk){char nm[400];snprintf(nm,400,"%s-m.raw",av[2]);FILE*g=fopen(nm,"wb");fwrite(Mk,1,(size_t)w*h,g);fclose(g);}
  fprintf(stderr,"\n");return 0;}
