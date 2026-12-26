// The sky the block hangs in: the game's square clouds, but as a thing light goes into and not a lid it falls on. Every
// cloud is a column of mist on a square of its own; a ray is followed through them, and at each step it is asked how much
// of the sun, the sky and the lava has come that far. So an edge is thin and bright, a thick one is dark at its foot, one
// cloud lays its shadow on the next and on the sea far under them all. Three lights in one go, as ljos.c.
// gcc -O3 -march=native -ffast-math -fopenmp himinn.c -o himinn -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef struct{int n;float cell,x,z,lo,hi,sig;float*b,*t,*h1,*h2;}Lag; // a layer: n by n squares from x,z; each from b to t, and how high it is round about, near and far
static Lag L[4];static int nl;static float W0;
static float SD[3][3],SC[3][3],SR[3],ZE[3][3],HZ[3][3],SJ[3][3],HAZ[3][3],HV[3][3],EX[3],FOG[3];
static float KASSI[6];static int nk;static float LV[8][4];static float lavak[3];static float lavac[3]={1.f,.33f,.03f};
static inline uint32_t mix(uint32_t h){h^=h>>16;h*=0x7feb352d;h^=h>>15;h*=0x846ca68b;h^=h>>16;return h;}
static inline float rf(uint32_t*s){uint32_t x=*s;x^=x<<13;x^=x>>17;x^=x<<5;*s=x;return (x>>8)*(1.f/16777216);}
static inline float mn(float a,float b){return a<b?a:b;}static inline float mx(float a,float b){return a>b?a:b;}static inline float sat(float a){return a<0?0:a>1?1:a;}
static inline void norm(float*a){float l=1/sqrtf(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);a[0]*=l;a[1]*=l;a[2]*=l;}
// how much mist lies along a ray in one layer, up to `most`
static float mist(const Lag*g,const float*o,const float*d,float tmax,float most){
  float dy=d[1],t0=0,t1=tmax;if(fabsf(dy)<1e-5f)dy=dy<0?-1e-5f:1e-5f;float a=(g->lo-o[1])/dy,b=(g->hi-o[1])/dy;if(a>b){float c=a;a=b;b=c;}t0=mx(t0,a);t1=mn(t1,b);if(t0>=t1)return 0;
  float ic=1/g->cell,px=(o[0]+d[0]*(t0+1e-3f)-g->x)*ic,pz=(o[2]+d[2]*(t0+1e-3f)-g->z)*ic;int x=floorf(px),z=floorf(pz);
  float dx=fabsf(d[0])<1e-6f?1e-6f:d[0],dz=fabsf(d[2])<1e-6f?1e-6f:d[2];int sx=dx>0?1:-1,sz=dz>0?1:-1;float tx=((x+(dx>0))*g->cell+g->x-o[0])/dx,tz=((z+(dz>0))*g->cell+g->z-o[2])/dz,ax=g->cell/fabsf(dx),az=g->cell/fabsf(dz),t=t0,s=0;
  for(int i=0;i<400;i++){float e=mn(mn(tx,tz),t1);if((unsigned)x<(unsigned)g->n&&(unsigned)z<(unsigned)g->n){int c=z*g->n+x;if(g->t[c]>g->b[c]){float u=(g->b[c]-o[1])/dy,v=(g->t[c]-o[1])/dy;if(u>v){float w=u;u=v;v=w;}u=mx(u,t);v=mn(v,e);if(v>u){s+=(v-u)*g->sig;if(s>most)return s;}}}
    if(e>=t1)break;t=e;if(tx<tz){x+=sx;tx+=ax;}else{z+=sz;tz+=az;}}
  return s;}
// what stands between a point and the sun: the clouds over it and the block itself
static float skuggi(const float*o,const float*d){float s=0;for(int i=0;i<nl;i++){if(L[i].hi<o[1]&&d[1]>0)continue;s+=mist(L+i,o,d,1e6f,9-s);if(s>8)return s;}
  if(nk){float t0=0,t1=1e6f;for(int k=0;k<3;k++){float id=1/(fabsf(d[k])<1e-7f?1e-7f:d[k]),a=(KASSI[k]-o[k])*id,b=(KASSI[3+k]-o[k])*id;if(a>b){float c=a;a=b;b=c;}t0=mx(t0,a);t1=mn(t1,b);}if(t0<t1)s+=3;}
  return s;}
static float bil(const Lag*g,const float*m,float x,float z){float u=(x-g->x)/g->cell-.5f,v=(z-g->z)/g->cell-.5f;int a=floorf(u),b=floorf(v);u-=a;v-=b;if(a<0||b<0||a>=g->n-1||b>=g->n-1)return g->lo;const float*p=m+(size_t)b*g->n+a;return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[g->n]*(1-u)+p[g->n+1]*u)*v;}
static inline void um(const float*d,float r,float r1,float r2,float*o){float a[3]={d[2],0,-d[0]},b[3];if(fabsf(a[0])+fabsf(a[2])<1e-4f)a[0]=1;norm(a);b[0]=d[1]*a[2]-d[2]*a[1];b[1]=d[2]*a[0]-d[0]*a[2];b[2]=d[0]*a[1]-d[1]*a[0];float q=r*sqrtf(r1),p=6.2831853f*r2;for(int c=0;c<3;c++)o[c]=d[c]+a[c]*q*cosf(p)+b[c]*q*sinf(p);norm(o);}
static void hraun(const float*p,float*o,uint32_t*sd){o[0]=o[1]=o[2]=0;float w=0;for(int i=0;i<nk;i++){float d[3]={LV[i][0]-p[0],LV[i][1]-p[1],LV[i][2]-p[2]},r2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],r=sqrtf(r2);if(r>1300)continue;for(int c=0;c<3;c++)d[c]/=r;float s=0;for(int k=0;k<nl&&s<5;k++)s+=mist(L+k,p,d,r,5);w+=LV[i][3]/(r2+6500)*(.7f*expf(-s*.7f)+.3f*expf(-s*.16f));}for(int c=0;c<3;c++)o[c]=w*lavac[c];}
static void tone(float*v){ // the same as the block is seen through (ljos.c)
  float a[3]={.842479062f*v[0]+.0784335999f*v[1]+.0792237451f*v[2],.0423282422f*v[0]+.878468636f*v[1]+.0791661274f*v[2],.0423756549f*v[0]+.0784336f*v[1]+.879142973f*v[2]};
  for(int c=0;c<3;c++){float x=log2f(a[c]>1e-10f?a[c]:1e-10f);x=x<-12.47393f?-12.47393f:x>4.026069f?4.026069f:x;x=(x+12.47393f)/16.500002f;float x2=x*x,x4=x2*x2;a[c]=15.5f*x4*x2-40.14f*x4*x+31.96f*x4-6.868f*x2*x+.4298f*x2+.1191f*x-.00232f;a[c]=a[c]<0?0:powf(a[c],1.34f);}
  float l=.2126f*a[0]+.7152f*a[1]+.0722f*a[2];for(int c=0;c<3;c++)a[c]=l+1.34f*(a[c]-l);
  v[0]=1.19687900f*a[0]-.0980208811f*a[1]-.0990297441f*a[2];v[1]=-.0528968518f*a[0]+1.15190313f*a[1]-.0989611768f*a[2];v[2]=-.0529716355f*a[0]-.0980434501f*a[1]+1.15107367f*a[2];}
static uint32_t hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float vn(float x,float z,int s){int a=floorf(x),c=floorf(z);float u=x-a,w=z-c;u=u*u*(3-2*u);w=w*w*(3-2*w);
  #define R_(i,j) ((hsh(a+i,s,c+j)&0xffff)/65535.f)
  return (R_(0,0)*(1-u)+R_(1,0)*u)*(1-w)+(R_(0,1)*(1-u)+R_(1,1)*u)*w;}
int main(int ac,char**av){
  FILE*f=fopen(av[1],"rb");fread(&nl,4,1,f);for(int i=0;i<nl;i++){Lag*g=L+i;fread(&g->n,4,1,f);fread(&g->cell,4,6,f);size_t m=(size_t)g->n*g->n;float**q[4]={&g->b,&g->t,&g->h1,&g->h2};for(int k=0;k<4;k++){*q[k]=malloc(m*4);fread(*q[k],4,m,f);}}
  fread(&W0,4,1,f);fread(SD,4,9,f);fread(SC,4,9,f);fread(SR,4,3,f);fread(ZE,4,9,f);fread(HZ,4,9,f);fread(SJ,4,9,f);fread(HAZ,4,9,f);fread(HV,4,9,f);fread(EX,4,3,f);fread(FOG,4,3,f);fread(lavak,4,3,f);fread(KASSI,4,6,f);fread(&nk,4,1,f);fread(LV,4,nk*4,f);
  float eye[3],F[3],R[3],U[3],k;float reg[4];fread(eye,4,3,f);fread(F,4,3,f);fread(R,4,3,f);fread(U,4,3,f);fread(&k,4,1,f);fread(reg,4,4,f);fclose(f); // k: how long the lens is, in units; reg: the piece of the picture, from its middle: left, top, width, height
  int w=atoi(av[3]),h=atoi(av[4]),ss=atoi(av[5]);for(int l=0;l<3;l++)norm(SD[l]);uint8_t*O[3];for(int l=0;l<3;l++)O[l]=malloc((size_t)w*h*3);
  static const float OA[4]={1,.34f,.10f,.03f},OW[4]={.52f,.27f,.13f,.08f};int done=0;
  #pragma omp parallel for schedule(dynamic,8)
  for(int y=0;y<h;y++){for(int x=0;x<w;x++){uint32_t sd=mix(x*73856093u^y*19349663u)|1;float C[3][3]={{0}};float r1=rf(&sd),r2=rf(&sd),r3=rf(&sd);
      for(int s=0;s<ss*ss;s++){float jx=(s%ss+.5f)/ss,jy=(s/ss+.5f)/ss,a=(reg[0]+(x+jx)/w*reg[2])/k,b=-(reg[1]+(y+jy)/h*reg[3])/k,d[3];for(int c=0;c<3;c++)d[c]=F[c]+R[c]*a+U[c]*b;norm(d);
        float q1=fmodf(r1+s*.7548777f,1),q2=fmodf(r2+s*.5698403f,1),q3=fmodf(r3+s*.6180340f,1);float sl[3][3];for(int l=0;l<3;l++)um(SD[l],SR[l],q1,q2,sl[l]);
        float T=1,A[3][3]={{0}};float dd=0,dw=0; // T: what is still seen through; dd: how far off what has been seen is
        float up=d[1]<0?-d[1]:0,nid=sat((up-.24f)/.36f),HA[3][3];for(int l=0;l<3;l++)for(int c=0;c<3;c++)HA[l][c]=HAZ[l][c]*(1-nid)+SJ[l][c]*1.7f*nid;
        for(int i=0;i<nl&&T>.015f;i++){Lag*g=L+i;int yf=g->lo>eye[1];if(yf!=(d[1]>0))continue;float dy=yf?mx(d[1],1e-4f):mn(d[1],-1e-4f),t0=((yf?g->lo:g->hi)-eye[1])/dy,t1=((yf?g->hi:g->lo)-eye[1])/dy;if(t0<0||t0>60000)continue;t1=mn(t1,60000);
          float px=(eye[0]+d[0]*(t0+1e-3f)-g->x)/g->cell,pz=(eye[2]+d[2]*(t0+1e-3f)-g->z)/g->cell;int cx=floorf(px),cz=floorf(pz),sx=d[0]>0?1:-1,sz=d[2]>0?1:-1;float tx=((cx+(d[0]>0))*g->cell+g->x-eye[0])/d[0],tz=((cz+(d[2]>0))*g->cell+g->z-eye[2])/d[2],ax=g->cell/fabsf(d[0]),az=g->cell/fabsf(d[2]),t=t0;int ax_=1;
          for(int n=0;n<900&&T>.015f;n++){float e=mn(mn(tx,tz),t1);if((unsigned)cx<(unsigned)g->n&&(unsigned)cz<(unsigned)g->n){int c=cz*g->n+cx;float B=g->b[c],H=g->t[c];if(H>B){float u0=((yf?B:H)-eye[1])/dy,u=mx(u0,t),v=mn(((yf?H:B)-eye[1])/dy,e);int fl=u0>t?1:ax_;float nl_[3];for(int l=0;l<3;l++){float q=fl==1?SD[l][1]:fl==0?-sx*SD[l][0]:-sz*SD[l][2];nl_[l]=.42f+.95f*mx(q,0);}float fa=fl==1?1.f:fl==0?.80f:.70f;
                while(v>u+1e-3f&&T>.015f){float st=mn(v-u,(T>.5f?.55f:1.1f)/g->sig),o_=st*g->sig,tr=expf(-o_);float z_=-logf(1-(1-tr)*(.15f+.7f*q3))/g->sig,m=u+z_;float p[3]={eye[0]+d[0]*m,eye[1]+d[1]*m,eye[2]+d[2]*m};
                  float h1=bil(g,g->h1,p[0],p[2]),h2=bil(g,g->h2,p[0],p[2]);
                  float ov=mx(H-p[1],0)*g->sig,occ=(1-.45f*sat((h1-p[1])/30.f))*(1-.40f*sat((h2-p[1])/60.f)),aU=(.40f+.60f*expf(-ov*.22f))*occ,aS=occ*(.5f+.5f*expf(-ov*.1f)),aD=.30f+.70f*(1-sat((p[1]-B)/40.f));
                  float lv[3]={0};if(nk)hraun(p,lv,&sd);
                  for(int l=0;l<3;l++){float q=skuggi(p,sl[l]),su=0;for(int j=0;j<4;j++)su+=OW[j]*expf(-q*OA[j]);su*=nl_[l];
                    for(int c_=0;c_<3;c_++)A[l][c_]+=T*(1-tr)*(SC[l][c_]*su+ZE[l][c_]*aU*fa*.62f+HZ[l][c_]*aS*.30f+SJ[l][c_]*aD*.55f+lv[c_]*lavak[l]);}
                  dd+=T*(1-tr)*m;dw+=T*(1-tr);T*=tr;u+=st;}}}
            if(e>=t1)break;t=e;if(tx<tz){cx+=sx;tx+=ax;ax_=0;}else{cz+=sz;tz+=az;ax_=2;}}
          // the air between this layer and the eye
          if(dw>0){float m=dd/dw;for(int l=0;l<3;l++){float fk=1-expf(-FOG[l]*mx(m-560,0)-.0014f*mx(yf?0:L[0].lo-g->hi,0));for(int c=0;c<3;c++)A[l][c]=A[l][c]*(1-fk)+HA[l][c]*fk*dw;for(int c=0;c<3;c++)C[l][c]+=A[l][c];}memset(A,0,36);dd=dw=0;}}
        if(T>.015f&&d[1]>0){ // over the horizon: the air thins upwards, and at night the game's square stars stand in it
          float kv=1-expf(-d[1]*11.f),st=0;{float az=atan2f(d[0],d[2])*92,el=asinf(d[1])*92;int a=floorf(az),b=floorf(el);uint32_t q=hsh(a,911,b);if((q&15)<3){float r=.05f+.07f*((q>>8&255)/255.f),cx=.2f+.6f*((q>>16&255)/255.f),cz=.2f+.6f*((q>>4&255)/255.f);if(fabsf(az-a-cx)<r&&fabsf(el-b-cz)<r)st=(.25f+.75f*((q>>20&255)/255.f))*sat(d[1]*7-.25f);}}
          for(int l=0;l<3;l++){for(int c=0;c<3;c++)C[l][c]+=T*(HAZ[l][c]*(1-kv)+HV[l][c]*kv+(l==2?st*(c==2?1.5f:1.25f):0));}}
        else if(T>.015f){float dy=mn(d[1],-1e-3f),m=mn((W0-eye[1])/dy,60000),p[3]={eye[0]+d[0]*m,W0+.5f,eye[2]+d[2]*m};
          float g1=vn(p[0]/210,p[2]/90,5)*.6f+vn(p[0]/60,p[2]/34,6)*.4f;float lv[3]={0};if(nk)hraun(p,lv,&sd);
          for(int l=0;l<3;l++){float q=skuggi(p,sl[l]),su=expf(-q*.8f)*.85f+.15f*expf(-q*.12f),fk=1-expf(-FOG[l]*mx(m-560,0));for(int c=0;c<3;c++){float v=SJ[l][c]*(.40f+.60f*su)*(.90f+.20f*g1)+lv[c]*lavak[l]*.05f;C[l][c]+=T*(v*(1-fk)+HA[l][c]*fk);}}}
        }
      for(int l=0;l<3;l++){float v[3];for(int c=0;c<3;c++)v[c]=C[l][c]/(ss*ss)*EX[l];tone(v);uint32_t n=mix(x*2654435761u^y*40503u^l*77u);for(int c=0;c<3;c++){float g=((n>>(c*8)&255)/255.f+(mix(n+c)&255)/255.f-1)*.5f,q=v[c]*255+.5f+g;O[l][((size_t)y*w+x)*3+c]=q<=0?0:q>=255?255:(uint8_t)q;}}}
    #pragma omp critical
    {if(++done%400==0)fprintf(stderr,"%d/%d ",done,h);}}
  for(int l=0;l<3;l++){char nm[400];snprintf(nm,400,"%s-%d.raw",av[2],l);FILE*g=fopen(nm,"wb");fwrite(O[l],1,(size_t)w*h*3,g);fclose(g);}
  fprintf(stderr,"\n");return 0;}
