// 6. Draws the block the front page stands on: the town, cut out of the world down to bedrock, with the
// site's rooms dug into its side. Orthographic voxel ray tracer with sun, sky and block light, and the
// materials' own pictures on every face (aferd.py). By day, at sunset and at night in one go.
// gcc -O3 -march=native -ffast-math -fopenmp sneid.c -o sneid -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#define IX(...) I(__VA_ARGS__)
#define YB (-64)
static int W,D,HH=300,EX=0; // EX: columns of air west of the cut, where only the balloons hang
 static uint32_t *V; static uint8_t *E,*M; static int16_t *top; static float *BL,*BP;
#define I(x,y,z) (((size_t)(z)*W+(x))*HH+(y))
static inline uint32_t rgb(float r,float g,float b){int R=r*255,G=g*255,B=b*255;R=R<0?0:R>255?255:R;G=G<0?0:G>255?255:G;B=B<0?0:B>255?255:B;return 0xff000000u|R|(G<<8)|(B<<16);}
static inline uint32_t hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline float rnd(int x,int y,int z){return (hsh(x,y,z)&0xffff)/65535.f;}
static float vn(float x,float y,float z){int a=floorf(x),b=floorf(y),c=floorf(z);float u=x-a,v=y-b,w=z-c;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;for(int i=0;i<8;i++)r+=rnd(a+(i&1),b+((i>>1)&1),c+(i>>2))*((i&1)?u:1-u)*((i>>1&1)?v:1-v)*((i>>2)?w:1-w);return r;}
static inline uint32_t tint(uint32_t c,float k){return rgb((c&255)/255.f*k,((c>>8)&255)/255.f*k,((c>>16)&255)/255.f*k);}
static inline int solid(int x,int y,int z){return x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH&&V[I(x,y,z)];}
enum{PLAIN=1,GRASS,DIRT,STONE,DEEP,BEDROCK,ORE,SAND,COBBLE,PLANK,LOG,LEAF,SBRICK,BRICK,SMOOTH,WOOL,COPPER,WATER,TILE,PANE,PATH,TUFT,BLOOM,POST,LANTERN,PETALS,WILD,SHROOM,MOSS,MUD,GOLD,OREDEEP,NM};
static int mt=PLAIN; // what set() builds of
static void set(int x,int y,int z,uint32_t c){if(x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH){V[I(x,y,z)]=c;M[I(x,y,z)]=mt;}}
static void setE(int x,int y,int z,uint32_t c,int e){if(x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH){V[I(x,y,z)]=c;E[I(x,y,z)]=e;M[I(x,y,z)]=mt;}}
static int gu=9,go,gy_; // the big letters' blocks: their size, and where they start
static int bare; // no ore: beside the words a speck of it reads as a full stop
static int rm; // what the rock just asked for is made of
static uint32_t rock(int x,int y,int z,int gy){ // y in voxel space, world y = y+YB
  int wy=y+YB; float n=.96f+.08f*rnd(x,y,z), big=vn(x*.09f,wy*.13f,z*.09f);
  int d=gy-wy;
  if(wy<=-61+(int)(4*rnd(x,7,z))){rm=BEDROCK;return rgb(.36f*n,.36f*n,.37f*n);}
  if(d<4+(int)(2.5f*vn(x*.12f,3,z*.12f))){rm=DIRT;return rgb(.56f*n,.40f*n,.27f*n);}
  float deep=-2+9*vn(x*.05f,1,z*.05f)+3*rnd(x,y,z); int dp=wy<deep;
  float r,g,b;rm=dp?DEEP:STONE; if(dp){r=.285f;g=.285f;b=.32f;} else {r=.52f;g=.52f;b=.525f;if(big>.66f){r=.61f;g=.60f;b=.59f;}else if(big<.3f){r=.575f;g=.455f;b=.395f;}}
  // ore veins
  float o=vn(x*.42f+9,wy*.42f,z*.42f+5);
  if(!bare&&o>.862f&&rnd(x,y+9,z)>.25f){rm=dp?OREDEEP:ORE;float t=vn(x*.06f,9,z*.06f+wy*.05f); if(dp)return t>.42f?rgb(.40f,.93f,.92f):rgb(.90f,.16f,.13f); return t<.42f?rgb(.17f,.17f,.18f):t<.6f?rgb(.90f,.70f,.56f):t<.72f?rgb(1,.84f,.32f):rgb(.88f,.50f,.35f);}
  return rgb(r*n,g*n,b*n);
}
static void setR(int x,int y,int z,uint32_t c){int k=mt;mt=rm;set(x,y,z,c);mt=k;}
static const char*JOD[3][7]={{"....##","....##","....##","....##","##..##","######",".####."},{".####.","######","##..##","##..##","##..##","######",".####."},{"..####..","..#####.","..##..##","#####.##","..##..##","..#####.","..####.."}};

#define TW 396
#define TD 286
#define NY 262
#define CY0 56
#define CS 16
#define NA 28
#define OCN 262144
static int16_t coarse[64][64]; static float ao[NA][3];
typedef struct{size_t k;float v[9];}Oc;
typedef struct{int p[3],ax,m;float sg,h[3],c[3],tx;}Hit;
// what fills its whole block; leaves let some light by, the thin things all of it
static const uint8_t FULL[256]={[PLAIN...WATER]=1,[TILE]=1,[PANE]=1,[PATH]=1,[PETALS...OREDEEP]=1,[LEAF]=0};
#define SOLID(x,y,z) (V[I(x,y,z)]&&FULL[M[I(x,y,z)]])
typedef uint8_t Tex[3][4][16][16][4];
static inline int texel(const Tex*TX,int m,int f,int v,float u,float t,uint32_t c,float*o,float*k){
  int a=(int)(u*16)&15,b=(int)(t*16)&15;const uint8_t*p=TX[m][f][v][b][a];if(!p[3])return 0;float r=(c&255)/255.f,g=((c>>8)&255)/255.f,bb=((c>>16)&255)/255.f;
  if(p[3]==255){o[0]=r*p[0]/100;o[1]=g*p[1]/100;o[2]=bb*p[2]/100;}else if(p[3]==254){o[0]=p[0]/100.f;o[1]=p[1]/100.f;o[2]=p[2]/100.f;}else{float s=m==OREDEEP?1:0;o[0]=(s?.285f:.52f)*p[0]/100;o[1]=(s?.285f:.52f)*p[1]/100;o[2]=(s?.32f:.525f)*p[2]/100;}
  *k=p[0]/100.f;return 1;}
// the ripples on the water: slow, and drawn in the texels of the rest
static float ripple(float x,float z){float a=floorf(x*16)/16,b=floorf(z*16)/16;float n=vn(a*.55f+7,1,b*1.5f)+.5f*vn(a*1.3f,5,b*3.1f+3)+.25f*vn(a*3.7f,9,b*5.3f);n/=1.75f;return n>.745f?1.13f:n>.62f?1.05f:n>.40f?1.f:n>.30f?.965f:.93f;}
static int box(const float*o,const float*d,const float*lo,const float*hi,float*t,int*ax){float t0=-1e9,t1=1e9;int a=1;for(int k=0;k<3;k++){float q=1/(d[k]==0?1e-7f:d[k]),u=(lo[k]-o[k])*q,v=(hi[k]-o[k])*q;if(u>v){float s=u;u=v;v=s;}if(u>t0){t0=u;a=k;}if(v<t1)t1=v;}if(t0>=t1||t1<0)return 0;*t=t0;*ax=a;return 1;}
static int trace(const float*o,const float*d,const Tex*TX,Hit*H,int shadow){
  int hi[3]={W,HH,D},ax=1;float t0=0,t1=1e9;
  for(int k=0;k<3;k++){float q=1/(d[k]==0?1e-7f:d[k]),i0=(0-o[k])*q,i1=(hi[k]-o[k])*q;if(i0>i1){float t=i0;i0=i1;i1=t;}if(i0>t0){t0=i0;ax=k;}if(i1<t1)t1=i1;}
  if(t0>=t1)return 0;if(t0>0)t0+=1e-3f;
  int ip[3],st[3];float tm[3],td[3];for(int k=0;k<3;k++){float dk=d[k]==0?1e-7f:d[k],p=o[k]+dk*t0;ip[k]=(int)floorf(p);if(ip[k]<0)ip[k]=0;if(ip[k]>=hi[k])ip[k]=hi[k]-1;st[k]=dk>0?1:-1;td[k]=fabsf(1/dk);tm[k]=((ip[k]+(dk>0))-o[k])/dk;}
  float t=t0;int first=shadow;
  for(int g=0;g<1400;g++){
    int cm=coarse[ip[2]/CS][ip[0]/CS];
    if(ip[1]>=cm){ // nothing this high for a while: on to where this square ends, or its top is reached
      float q=1e9;int qa=0;for(int k=0;k<3;k+=2){float e=((d[k]>0?(ip[k]/CS+1)*CS:ip[k]/CS*CS)-o[k])/(d[k]==0?1e-7f:d[k]);if(e<q){q=e;qa=k;}}
      if(d[1]<0){float e=(cm-o[1])/d[1];if(e<q){q=e;qa=1;}}
      if(q>t+2){t=q;for(int k=0;k<3;k++){float p=o[k]+d[k]*t;int n=k==qa?(d[k]>0?(int)lroundf(p):(int)lroundf(p)-1):(int)floorf(p);ip[k]=n;if(ip[k]<0||ip[k]>=hi[k])return 0;tm[k]=((ip[k]+(d[k]>0))-o[k])/(d[k]==0?1e-7f:d[k]);}ax=qa;first=0;if(ip[1]>=HH)return 0;}
    }
    uint32_t v;size_t vi;
    if(ip[1]<top[(size_t)ip[2]*W+ip[0]]&&(v=V[vi=I(ip[0],ip[1],ip[2])])){int m=M[vi];
      if(FULL[m]){if(shadow&&!first)return 1;if(!shadow){
          float x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t;H->h[0]=x;H->h[1]=y;H->h[2]=z;int f=ax==1?(st[1]<0?0:2):1;float u=ax==0?z-ip[2]:x-ip[0],w_=ax==1?z-ip[2]:1-(y-ip[1]);u=u<0?0:u>.9999f?.9999f:u;w_=w_<0?0:w_>.9999f?.9999f:w_;
          if(m==GOLD){int c=ax==0||ax==1?ip[2]:ip[0];u=(((c-go)%gu+gu)%gu+u)/gu;w_=1-((((ip[1]-gy_)%gu+gu)%gu)+(ax==1?.5f:1-w_))/gu;if(w_<0)w_=0;}
          if(m==WATER&&ax==1){float k=ripple(x,z);H->c[0]=(v&255)/255.f*k;H->c[1]=((v>>8)&255)/255.f*k;H->c[2]=((v>>16)&255)/255.f*k;H->tx=k;}
          else texel(TX,m,f,hsh(ip[0],ip[1],ip[2])>>7&3,u,w_,v,H->c,&H->tx);
          for(int k=0;k<3;k++)H->p[k]=ip[k];H->ax=ax;H->m=m;H->sg=-st[ax];return 1;}}
      else if(!first||m!=LEAF){ // leaves with their holes, and what is thinner than a block
        float lo[3]={ip[0],ip[1],ip[2]},c[3],k=1,tt=t;int hit=0,ha=ax;float sg=-st[ax];
        if(m==LEAF){float x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t,u=ax==0?z-ip[2]:x-ip[0],w_=ax==1?z-ip[2]:1-(y-ip[1]);u=u<0?0:u>.9999f?.9999f:u;w_=w_<0?0:w_>.9999f?.9999f:w_;hit=texel(TX,m,1,hsh(ip[0],ip[1],ip[2])>>7&3,u,w_,v,c,&k);}
        else if(m==TUFT||m==BLOOM){if(!shadow)for(int q=0;q<2;q++){float den=q?d[0]+d[2]:d[0]-d[2];if(fabsf(den)<1e-5f)continue;float e=q?(lo[0]+lo[2]+1-o[0]-o[2])/den:(lo[0]-lo[2]-o[0]+o[2])/den;float x=o[0]+d[0]*e-lo[0],y=o[1]+d[1]*e-lo[1],z=o[2]+d[2]*e-lo[2];if(e<t-1e-3f||x<0||x>=1||y<0||y>=1||z<0||z>=1||(hit&&e>tt))continue;float c2[3],k2;if(texel(TX,m,1,hsh(ip[0],ip[1],ip[2])>>7&3,x,1-y,v,c2,&k2)){hit=1;tt=e;ha=1;sg=1;memcpy(c,c2,12);k=k2;}}}
        else{float l2[3],h2[3];int an=m==LANTERN;float a=an?.28f:.375f;l2[0]=lo[0]+a;h2[0]=lo[0]+1-a;l2[2]=lo[2]+a;h2[2]=lo[2]+1-a;l2[1]=lo[1]+(an?.12f:0);h2[1]=lo[1]+(an?.72f:1);
          if(box(o,d,l2,h2,&tt,&ha)&&tt>=(shadow?1e-3f:t-1e-2f)){hit=1;sg=d[ha]>0?-1:1;float x=o[0]+d[0]*tt-lo[0],y=o[1]+d[1]*tt-lo[1],z=o[2]+d[2]*tt-lo[2],u=ha==0?z:x,w_=ha==1?z:1-y;u=u<0?0:u>.9999f?.9999f:u;w_=w_<0?0:w_>.9999f?.9999f:w_;texel(TX,m,1,hsh(ip[0],ip[1],ip[2])>>7&3,u,w_,v,c,&k);}}
        if(hit){if(shadow)return 1;for(int q=0;q<3;q++){H->h[q]=o[q]+d[q]*tt;H->c[q]=c[q];H->p[q]=ip[q];}H->ax=ha;H->m=m;H->sg=sg;H->tx=k;return 1;}}
    }
    first=0;ax=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[ax];ip[ax]+=st[ax];tm[ax]+=td[ax];if(ip[ax]<0||ip[ax]>=hi[ax])return 0;}
  return 0;}
// a bright thing nears white and never quite gets there, so its picture still shows
static inline float tone(float x){x*=1.06f;return x<.62f?x:.62f+.38f*(1-expf(-(x-.62f)/.52f));}
// how open the sky is over a point on a face
static float open_(const float*b0,int ax,float sg){float n[3]={0,0,0},tx[3]={0,0,0},ty[3]={0,0,0},occ=0;n[ax]=sg;if(ax==1){tx[0]=1;ty[2]=1;}else if(ax==0){tx[1]=1;ty[2]=1;}else{tx[0]=1;ty[1]=1;}
  for(int i=0;i<NA;i++){float d[3];for(int k=0;k<3;k++)d[k]=n[k]*ao[i][2]+tx[k]*ao[i][0]+ty[k]*ao[i][1];float left=1;for(float g=.5f;g<15;g*=1.36f){int x=floorf(b0[0]+d[0]*g),y=floorf(b0[1]+d[1]*g),z=floorf(b0[2]+d[2]*g);if(x<0||z<0||x>=W||z>=D||y>=HH||y<0)break;if(y<top[(size_t)z*W+x]&&V[I(x,y,z)]){int m=M[I(x,y,z)];if(FULL[m]){occ+=left*(1-g/19);break;}if(m==LEAF){occ+=left*.42f*(1-g/19);left*=.58f;}}}}
  return 1-occ/NA*.95f;}
int main(int c_,char**a){
  // town.bin kubbar.bin x0,z0,w,d,ex plan out w h ppb ox oy ss: out-0.raw by day, -1 at sunset, -2 at night
  FILE*f=fopen(a[1],"rb"); int hd[2]; fread(hd,4,2,f); size_t tn=(size_t)hd[0]*hd[1];int cx0,cz0;sscanf(a[3],"%d,%d,%d,%d,%d",&cx0,&cz0,&W,&D,&EX);size_t n=(size_t)W*D;
  int32_t*tH=malloc(tn*4),*tG=malloc(tn*4),*tB=malloc(tn*4);uint8_t*tK=malloc(tn),*tL=malloc(tn),*tC=malloc(tn*3);
  fread(tH,4,tn,f);fread(tG,4,tn,f);fread(tB,4,tn,f);fread(tK,1,tn,f);fread(tL,1,tn,f);fread(tC,1,tn*3,f);fclose(f);
  size_t cn=(size_t)TW*TD*NY;uint8_t*CV=malloc(cn*4);f=fopen(a[2],"rb");fread(CV,4,cn,f);fclose(f); // rgb + material, 255: the rock's own
  int32_t*tJ=malloc(tn*4);f=fopen("jord.bin","rb");fread(tJ,4,tn,f);fclose(f); static uint8_t TX[NM][3][4][16][16][4];f=fopen("aferd.bin","rb");if(fread(TX,1,sizeof TX,f)!=sizeof TX){fprintf(stderr,"aferd.bin\n");return 1;}fclose(f);
  int w=atoi(a[6]),h=atoi(a[7]);float ppb=atof(a[8]),yaw=M_PI/4,pit=33*M_PI/180,ox=atof(a[9]),oy=atof(a[10]);int ss=atoi(a[11]);
  uint8_t*K=malloc(n),*L=malloc(n);
  V=calloc((size_t)W*D*HH,4);E=calloc((size_t)W*D*HH,1);M=calloc((size_t)W*D*HH,1);top=calloc(n,2);
  for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x,t=(size_t)(z+cz0)*TW+x+cx0;int hy=tH[t],k=tK[t];K[i]=k;L[i]=tL[t];if(x<EX&&k!=4)continue;
    int wat=k==1||k==5,gy=wat?62:tJ[t],bed=gy;float r=0,gg=0,b=0;
    if(wat){int nw=0,in=0;for(int j=-6;j<=6;j+=2)for(int q=-6;q<=6;q+=2){int X=x+cx0+q,Z=z+cz0+j;if(X<0||Z<0||X>=TW||Z>=TD){nw++;continue;}size_t c=(size_t)Z*TW+X;if(tK[c]==1||tK[c]==5)nw++;if(tK[c]==1){r+=tC[c*3];gg+=tC[c*3+1];b+=tC[c*3+2];in++;}}
      if(in){r/=in*255;gg/=in*255;b/=in*255;}else{r=.29f;gg=.47f;b=.78f;}float dp=5+9*vn(x*.05f,2,z*.05f),m=1+nw*.42f;bed=62-(int)(dp<m?dp:m);
      // over a shallow bed the water is lighter and greener
      float s=1-(62-bed)/9.f;s=s<0?0:s*s*.55f;r=r*.92f*(1-s)+.36f*s;gg=gg*(1-s)+.70f*s;b=b*1.02f*(1-s)+.80f*s;}
    if(x>=EX)for(int y=YB;y<=gy;y++){uint32_t c;uint8_t*p=y>=CY0?CV+(t*NY+(y-CY0))*4:0;
      if(wat&&y>bed){float d=(62-y)/14.f;mt=WATER;set(x,y-YB,z,y==62?rgb(r,gg,b):rgb(.20f-.08f*d,.42f-.16f*d,.82f-.24f*d));}
      else if(wat&&y>bed-3){mt=SAND;set(x,y-YB,z,rgb(.86f,.79f,.59f));}
      else if(p&&p[3]&&p[3]<255){mt=p[3];set(x,y-YB,z,rgb(p[0]/255.f,p[1]/255.f,p[2]/255.f));}
      else{c=rock(x+cx0,y-YB,z+cz0,wat?bed-3:gy);setR(x,y-YB,z,c);}}
    for(int y=gy+1>CY0?gy+1:CY0;y-YB<HH&&y-CY0<NY;y++){uint8_t*p=CV+(t*NY+(y-CY0))*4;if(!p[3]||p[3]==255||(x<EX&&k!=4))continue;mt=p[3];
      int e=mt==PANE?((hsh(x/3,y/5,z/3)>>9)%100<70?2:0):mt==SHROOM?8:mt==LANTERN?9:0;setE(x,y-YB,z,rgb(p[0]/255.f,p[1]/255.f,p[2]/255.f),e);}
    if(x>=EX&&!wat&&M[I(x,gy-YB,z)]==SHROOM)E[I(x,gy-YB,z)]=8;
  }
  mt=PLAIN;
  #define P(u_,y_,d_) (face?(u_)+EX:(d_)+EX),(y_),(face?(D-1-(d_)):(u_))
  FILE*pl=fopen(a[4],"r");char kindw[16];int face,A0,A1,A2,A3,A4;
  while(pl&&fscanf(pl,"%15s %d %d %d %d %d %d",kindw,&face,&A0,&A1,&A2,&A3,&A4)==7){
   if(!strcmp(kindw,"letters")){int u=A2,cx=A0,ytop=A1-YB; // u0 ytop scale raised: the name, built of gold blocks that stand out of the face
    for(int k=0;k<3;k++){int lw=strlen(JOD[k][0]);for(int r=0;r<7;r++)for(int q=0;q<lw;q++)if(JOD[k][r][q]=='#')for(int p=0;p<u*u;p++){int pu=p%u,pv=p/u,U=cx+q*u+pu,y=ytop-1-r*u-pv;
        mt=GOLD;gu=u;go=(U-pu)%u;gy_=(y+1+pv)%u; // one block of gold, its picture over all of it
        for(int d=-A3;d<2;d++)setE(P(U,y,d),rgb(.93f,.585f,.125f),6);mt=PLAIN;}
      cx+=(lw+1)*u;}
    continue;}
   if(!strcmp(kindw,"ord")){int u=A2,n=A4,lw=0;static char wb[16][200];FILE*wf=fopen("stafir.txt","r");int cnt;fscanf(wf,"%d",&cnt); // u0, top of the capitals, scale, raised, which word
    for(int i=0;i<=n;i++){fscanf(wf,"%d",&lw);for(int r=0;r<16;r++)fscanf(wf,"%199s",wb[r]);}fclose(wf);
    for(int y=-6;y<=16*u+6;y++)for(int x=-10;x<=lw*u+10;x++)for(int d=0;d<3;d++){int U=A0+x,Y=A1-YB-1-(y-4*u),px,py,pz;{int q[3]={P(U,Y,d)};px=q[0];py=q[1];pz=q[2];}
      if(px<EX||px>=W||pz<0||pz>=D||py<0||py>=HH)continue;uint32_t was=V[I(px,py,pz)];if(was&&(M[I(px,py,pz)]==ORE||M[I(px,py,pz)]==OREDEEP)){bare=1;setR(px,py,pz,rock(px+cx0,py,pz+cz0,62));bare=0;}}
    #define WB(r_,q_) ((r_)>=0&&(r_)<16&&(q_)>=0&&(q_)<lw&&wb[r_][q_]=='#')
    for(int y=0;y<17*u;y++)for(int x=0;x<(lw+1)*u;x++){int r=y/u,q=x/u,U=A0+x,Y=A1-YB-1-(y-4*u);
      if(WB(r,q)){mt=SMOOTH;for(int d=-A3;d<2;d++)setE(P(U,Y,d),A3?rgb(.95f,.92f,.84f):rgb(.98f,.95f,.87f),A3?6:7);mt=PLAIN;continue;}
      // the game's own shadow under its letters, one drawn pixel down and to the right, cut into the rock
      if(y>=u&&x>=u&&WB((y-u)/u,(x-u)/u)){set(P(U,Y,0),0);float q=.8f+.4f*rnd(U,Y,9);set(P(U,Y,1),rgb(.13f*q,.13f*q,.16f*q));}}
    continue;}
   int rt=!strcmp(kindw,"taflan")?0:!strcmp(kindw,"eftirlyst")?1:!strcmp(kindw,"hillan")?2:!strcmp(kindw,"kvold")?3:!strcmp(kindw,"myndir")?4:!strcmp(kindw,"einvigi")?5:6; int u0=A0,rw=A1,ry=A2-YB,rh=A3,rd=A4;
   static const float WL[7][3]={{.66f,.50f,.31f},{.50f,.50f,.51f},{.50f,.345f,.21f},{0},{.80f,.77f,.71f},{.66f,.40f,.31f},{0}};static const int WM[7]={PLANK,SBRICK,PLANK,0,SMOOTH,BRICK,0};
   if(rt==3||rt==6){ // a natural cave, with the fire or the portal in it
    for(int u=u0-4;u<u0+rw+4;u++)for(int y=ry-3;y<ry+rh+3;y++)for(int d=0;d<rd+4;d++){float e=powf((u-u0-rw/2.f)/(rw/2.f),2)+powf((d-1)/(float)rd,2)*.9f+powf((y-ry)/(float)rh,2)*(y<ry?9:1);e+=.45f*(vn(u*.16f,y*.16f,d*.16f+40)-.5f);if(e<.92f&&y>=ry)set(P(u,y,d),0);}
    int c=u0+rw/2;
    if(rt==3){int fd=rd/2-1;
     mt=LOG;for(int q=-1;q<=1;q+=2)for(int i=0;i<12;i++)for(int j=0;j<3;j++)for(int m=0;m<3;m++)if(!((j==0||j==2)&&(m==0||m==2)))set(P(c-6+i,ry+j,fd+q*4-1+m),i<1||i>10?rgb(.68f,.53f,.32f):rgb(.36f*(.9f+.2f*rnd(i,j,m)),.25f,.15f));
     mt=PLAIN;static const char*FI[9]={"...#...","..##...","..##.#.",".####..",".#####.","#######","#######",".#####.",".#####."};for(int r=0;r<9;r++)for(int q=0;q<7;q++)if(FI[r][q]=='#')for(int d=0;d<3;d++)setE(P(c-3+q,ry+11-r,fd-1+d),(r>4&&q>1&&q<5)?rgb(1,.95f,.62f):(r>2&&q>0&&q<6)?rgb(1,.72f,.22f):rgb(1,.50f,.12f),3);
     mt=LOG;for(int s=0;s<4;s++){int sg=s%2?1:-1,far=s/2;int uu=c+sg*(far?26:15);for(int i=0;i<(far?5:12);i++)for(int h2=0;h2<4;h2++)for(int b=0;b<4;b++)if(!((h2==3||h2==0)&&(b==0||b==3)))set(P(uu+(far?i:b),ry+h2,fd-6+(far?b:i)),rgb(.45f*(.9f+.2f*rnd(i,h2,b)),.32f,.19f));}
     mt=PLAIN;
    }else{int fw=20,fh=25,x0=c-fw/2,dd=rd/2+1,t=4;for(int u=0;u<fw;u++)for(int y=0;y<fh;y++){int fr=u<t||u>=fw-t||y<t||y>=fh-t;for(int d=0;d<(fr?4:2);d++){int U=x0+u,Yy=ry+y;if(fr){float q=.8f+.5f*vn(U*.5f,Yy*.5f,d);set(P(U,Yy,dd-2+d),rnd(U,Yy,d+3)>.86f?rgb(.32f,.18f,.50f):rgb(.10f*q,.07f*q,.17f*q));}else{float s=.5f+.5f*sinf(u*.9f+3*vn(u*.35f,y*.35f,1)*3+y*.35f);setE(P(U,Yy,dd-1+d),rgb(.42f+.34f*s,.12f+.22f*s,.78f+.20f*s),4);}}}
     for(int s=0;s<26;s++){int u=c-24+hsh(s,1,1)%48,y=ry+2+hsh(s,2,1)%(rh-4),d=1+hsh(s,3,1)%4;setE(P(u,y,d),rgb(.72f,.36f,.95f),4);}
     for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){int U=c+s*(15+i*5);for(int p=0;p<64;p++)set(P(U+p%4,ry+(p/4)%4,dd-2+p/16),rgb(.45f*(.8f+.3f*rnd(p,s,i)),.20f*(.8f+.3f*rnd(p,s,i)),.19f));}}
    continue;}
   for(int u=u0-2;u<u0+rw+2;u++)for(int y=ry-2;y<ry+rh+2;y++)for(int d=0;d<rd+2;d++){
      int in=u>=u0&&u<u0+rw&&y>=ry&&y<ry+rh&&d<rd;float q=.97f+.06f*rnd(u,y,d+rt*77);
      if(in){set(P(u,y,d),0);continue;}
      float r=WL[rt][0],g=WL[rt][1],b=WL[rt][2];mt=WM[rt];
      if(y<ry){if(rt==1){float m=((u/4+d/4)%2)?.72f:1.f;r=g=b=.62f*m;mt=SMOOTH;}else if(rt==5){r=.86f;g=.78f;b=.57f;mt=SAND;}else{mt=PLANK;if(rt==4){r=.42f;g=.28f;b=.17f;}r*=.80f;g*=.80f;b*=.80f;}}
      else if(rt==4&&y<ry+4){r=.42f;g=.28f;b=.17f;mt=PLANK;}
      if(d==0&&(u<u0||u>=u0+rw||y>=ry+rh||y<ry)){r=.34f;g=.23f;b=.14f;mt=PLANK;}
      set(P(u,y,d),rgb(r*q,g*q,b*q));mt=PLAIN;}
   if(rt==1){ // the wanted posters: a face in sepia on a sheet of paper
      static const uint8_t FC[4][8]={{0xFF,0xFF,0xC3,0x81,0xA5,0x81,0x99,0xC3},{0xFF,0xBD,0x81,0x81,0xA5,0x99,0xBD,0xFF},{0x7E,0xFF,0xFF,0xDB,0x81,0x99,0x81,0xC3},{0xFF,0xE7,0xC3,0x81,0xA5,0x81,0xA5,0x99}};
      int per=rw/17,gap=(rw-per*12)/(per+1),x0=u0+(rw-per*12-(per-1)*gap)/2;for(int k=0;k<per;k++){int kx=x0+k*(12+gap),ph=rh<24?15:17,ky=ry+(rh-ph)/2-1+(k%2);for(int yy=0;yy<ph;yy++)for(int xx=0;xx<12;xx++){float q=.96f+.08f*rnd(kx+xx,yy,k);uint32_t c=rgb(.90f*q,.80f*q,.60f*q);
          if(yy==1&&xx>1&&xx<10)c=rgb(.40f,.16f,.10f);if(yy>=3&&yy<11&&xx>=2&&xx<10)c=(FC[k%4][yy-3]>>(9-xx)&1)?rgb(.36f,.25f,.16f):rgb(.74f*q,.56f*q,.38f*q);if(yy==12&&xx>2&&xx<9)c=rgb(.45f,.34f,.22f);if(ph>15&&yy==14&&xx>3&&xx<8)c=rgb(.45f,.34f,.22f);
          set(P(kx+xx,ky+ph-1-yy,rd-1),c);}}}
   if(rt==0){for(int u=u0+3;u<u0+rw-3;u++)for(int y=ry+2;y<ry+rh-6;y++){int ed=u==u0+3||u==u0+rw-4||y==ry+2||y==ry+rh-7;float q=.94f+.12f*rnd(u,y,1);set(P(u,y,rd-1),ed?rgb(.28f*q,.18f*q,.10f*q):rgb(.52f*q,.36f*q,.22f*q));}
      int u=u0+6,s=1;while(u<u0+rw-13){int ww=7+hsh(u,1,1)%6,hh2=7+hsh(u,2,1)%5,sp=rh-11-hh2,yy=ry+4+hsh(u,3,1)%(sp>1?sp:1);int ph=(s%3)!=1;for(int p=0;p<ww*hh2;p++){int a_=p%ww,b=p/ww;float q=.97f+.05f*rnd(u+a_,yy+b,5);uint32_t c=rgb(.93f*q,.87f*q,.72f*q);if(ph&&a_>0&&a_<ww-1&&b>0&&b<hh2-1){float hz=hh2*.45f+1.3f*vn(a_*.5f,s,1);c=(b<hz)?(s%2?rgb(.27f,.50f,.25f):rgb(.22f,.36f,.62f)):(s%4==0?rgb(.95f,.62f,.40f):rgb(.52f,.74f,.95f));}else if(!ph&&b%2==1&&a_>0&&a_<ww-1-(b%3))c=rgb(.42f,.34f,.26f);set(P(u+a_,yy+b,rd-2),c);}u+=ww+2+s%2;s++;}}
   if(rt==4){ // the album: the crew's own screenshots, one block to a pixel
      FILE*ff=fopen("ljosm.bin","rb");int per=rw/33,gap=(rw-per*28)/(per+1);if(ff){for(int k=0;k<per;k++){static uint8_t im[28*16*3];if(fread(im,1,sizeof im,ff)!=sizeof im)break;int kx=u0+gap+k*(28+gap),ky=ry+(rh-16)/2+1;for(int yy=-1;yy<=16;yy++)for(int xx=-1;xx<=28;xx++){int ed=yy<0||yy>15||xx<0||xx>27;uint8_t*p=im+(yy*28+xx)*3;if(ed)set(P(kx+xx,ky+15-yy,rd-1),rgb(.27f,.18f,.10f));else setE(P(kx+xx,ky+15-yy,rd-1),rgb(p[0]/255.f,p[1]/255.f,p[2]/255.f),5);}}fclose(ff);}}
   if(rt==5){int per=rw>80?3:2;for(int k=0;k<per;k++){int cx=u0+rw*(2*k+1)/(2*per),cy=ry+rh/2+1+(k%2?3:0);for(int yy=-6;yy<=6;yy++)for(int xx=-6;xx<=6;xx++){int m=abs(xx)>abs(yy)?abs(xx):abs(yy);float rr=sqrtf(xx*xx+yy*yy);uint32_t c=rr<1.6f?rgb(.95f,.80f,.30f):rr<3.6f?rgb(.80f,.20f,.17f):rr<5.f?rgb(.95f,.92f,.86f):m<6?rgb(.80f,.20f,.17f):rgb(.92f,.88f,.80f);for(int d=0;d<3;d++)set(P(cx+xx,cy+yy,rd-1-d),c);}for(int y=ry;y<cy-6;y++)for(int xx=-1;xx<=1;xx++)set(P(cx+xx,y,rd-2),rgb(.33f,.22f,.14f));}
      for(int k=0;k*9+4<rw-4;k++){int U=u0+4+k*9;for(int y=0;y<6;y++)set(P(U,ry+y,3),rgb(.44f,.31f,.18f));for(int q=1;q<9&&U+q<u0+rw-3;q++){set(P(U+q,ry+2,3),rgb(.50f,.36f,.21f));set(P(U+q,ry+4,3),rgb(.50f,.36f,.21f));}}}
   if(rt==2)for(int u=u0+2;u+9<=u0+rw-1;u+=10)for(int lv=0;lv<2;lv++)for(int p=0;p<9*7*8;p++){int xx=p%9,yy=(p/9)%7,dd=p/63;float q=.92f+.16f*rnd(u+xx,yy,dd);uint32_t c=rgb(.70f*q,.47f*q,.19f*q);if(yy==4||xx==0||xx==8||yy==0||yy==6)c=rgb(.42f*q,.265f*q,.11f*q);if(dd==0&&xx==4&&(yy==3||yy==4))c=rgb(.92f,.90f,.82f);int dep=rd-1-(7-dd);if(dep>=0)set(P(u+xx,ry+lv*7+yy,dep),c);}
   for(int u=u0+rw/8;u<u0+rw-3;u+=(rw>70?rw/4:rw/3))for(int p=0;p<27;p++){set(P(u+1,ry+rh-1,2),rgb(.2f,.2f,.22f));setE(P(u+p%3,ry+rh-4+(p/3)%3,1+p/9),rgb(1,.78f,.40f),3);}
  }
  for(int z=0;z<D;z++)for(int x=0;x<W;x++){int t=0;for(int y=HH-1;y>=0;y--)if(V[I(x,y,z)]){t=y+1;break;}top[(size_t)z*W+x]=t;}
  for(int z=0;z<D;z+=CS)for(int x=0;x<W;x+=CS){int m=0;for(int j=0;j<CS;j++)for(int i=0;i<CS;i++)if(x+i<W&&z+j<D&&top[(size_t)(z+j)*W+x+i]>m)m=top[(size_t)(z+j)*W+x+i];coarse[z/CS][x/CS]=m;}
  float*BLL[2];for(int light=0;light<2;light++){BL=calloc((size_t)W*D*HH,4);if(!light)BP=calloc((size_t)W*D*HH,4);BLL[light]=BL;
  // ---- block light: flood from the real light map and from what glows ----
  {typedef struct{int16_t x,y,z;float l;}Q;size_t cap=60000000;Q*q=malloc(sizeof(Q)*cap);size_t qh=0,qt=0;
   for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x;int y=top[i];if(L[i]>3&&K[i]!=4&&y<HH-1){float v=K[i]==1?L[i]*.72f:L[i];if(v>BL[I(x,y,z)]){BL[I(x,y,z)]=v;q[qt++]=(Q){x,y,z,v};}}
     for(int yy=0;yy<top[i];yy++){int e=E[I(x,yy,z)];if((e&&e<4)||(e>=6&&(e>7||light)))for(int k=0;k<6;k++){int X=x+(k==0)-(k==1),Y=yy+(k==2)-(k==3),Z=z+(k==4)-(k==5);if(X<EX-6||Y<0||Z<0||X>=W||Z>=D||Y>=HH||SOLID(X,Y,Z))continue;float v=e>=8?15:e>=6?10:e==3?(yy>62-YB?16:30):9;if(v>BL[I(X,Y,Z)]){BL[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}}
   while(qh<qt&&qt<cap-8){Q p=q[qh++];if(p.l<BL[I(p.x,p.y,p.z)]-.01f)continue;for(int k=0;k<6;k++){int X=p.x+(k==0)-(k==1),Y=p.y+(k==2)-(k==3),Z=p.z+(k==4)-(k==5);if(X<EX-6||Y<0||Z<0||X>=W||Z>=D||Y>=HH||SOLID(X,Y,Z))continue;float v=p.l-1.f;if(v>1&&v>BL[I(X,Y,Z)]){BL[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}
   fprintf(stderr,"light cells %zu\n",qt);free(q);}
  if(!light){typedef struct{int16_t x,y,z;float l;}Q;size_t cap=60000000;Q*q=malloc(sizeof(Q)*cap);size_t qh=0,qt=0;
   for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x;
     for(int yy=0;yy<top[i];yy++){int e=E[I(x,yy,z)];if(e==4)for(int k=0;k<6;k++){int X=x+(k==0)-(k==1),Y=yy+(k==2)-(k==3),Z=z+(k==4)-(k==5);if(X<EX||Y<0||Z<0||X>=W||Z>=D||Y>=HH||SOLID(X,Y,Z))continue;float v=20;if(v>BP[I(X,Y,Z)]){BP[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}}
   while(qh<qt&&qt<cap-8){Q p=q[qh++];if(p.l<BP[I(p.x,p.y,p.z)]-.01f)continue;for(int k=0;k<6;k++){int X=p.x+(k==0)-(k==1),Y=p.y+(k==2)-(k==3),Z=p.z+(k==4)-(k==5);if(X<EX||Y<0||Z<0||X>=W||Z>=D||Y>=HH||SOLID(X,Y,Z))continue;float v=p.l-1.f;if(v>1&&v>BP[I(X,Y,Z)]){BP[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}
   free(q);}
  }
  // ---- camera: forward f, right r, up u. yaw 45 looks to the north-east from the south-west ----
  float fx=sinf(yaw)*cosf(pit),fy=-sinf(pit),fz=-cosf(yaw)*cosf(pit);
  float rx=cosf(yaw),rz=sinf(yaw);float ux=sinf(yaw)*sinf(pit),uy=cosf(pit),uz=-cosf(yaw)*sinf(pit);
  float S[3][3]={{-.62f,.66f,.18f},{-.80f,.34f,.42f},{-.50f,.80f,.30f}};for(int l=0;l<3;l++){float q=sqrtf(S[l][0]*S[l][0]+S[l][1]*S[l][1]+S[l][2]*S[l][2]);for(int k=0;k<3;k++)S[l][k]/=q;}
  float ccx=(W+EX)/2.f,ccy=62-YB,ccz=D/2.f; uint8_t*O[3];for(int l=0;l<3;l++)O[l]=calloc((size_t)w*h,4);
  // sun and sky for each light, and how much the lamps count for out in the open
  static const float SUNC[3][3]={{1.36f,1.24f,1.04f},{1.66f,.96f,.50f},{.15f,.19f,.31f}},SKYC[3][3]={{.50f,.58f,.72f},{.42f,.40f,.55f},{.165f,.21f,.37f}};static const float LAMP[3]={.40f,.85f,1.25f};
  for(int i=0;i<NA;i++){float t=(i+.5f)/NA,p=i*2.399963f,r=sqrtf(t);ao[i][0]=r*cosf(p);ao[i][1]=r*sinf(p);ao[i][2]=sqrtf(1-t);}
  const int TS=64;int tw=(w+TS-1)/TS,th=(h+TS-1)/TS;
  #pragma omp parallel
  {Oc*oc=calloc(OCN,sizeof(Oc));
  #pragma omp for schedule(dynamic,1)
  for(int tile=0;tile<tw*th;tile++)for(int py=tile/tw*TS;py<(tile/tw+1)*TS&&py<h;py++)for(int px=tile%tw*TS;px<(tile%tw+1)*TS&&px<w;px++){float C[3][3]={{0}},A=0;
    for(int s=0;s<ss*ss;s++){float qx=((px+(s%ss+.5f)/ss)-w/2.f)/ppb-ox,qy=-(((py+(s/ss+.5f)/ss)-h/2.f)/ppb-oy);
      float o[3]={ccx+rx*qx+ux*qy-fx*1200,ccy+uy*qy-fy*1200,ccz+rz*qx+uz*qy-fz*1200},d[3]={fx,fy,fz};Hit H;
      if(!trace(o,d,TX,&H,0))continue;
      int*ip=H.p,ax=H.ax,m=H.m,em=E[I(ip[0],ip[1],ip[2])];float nn[3]={0,0,0};nn[ax]=H.sg;float cr=H.c[0],cg=H.c[1],cb=H.c[2];
      float b0[3]={H.h[0]+nn[0]*.012f,H.h[1]+nn[1]*.012f,H.h[2]+nn[2]*.012f};
      int thin=m==TUFT||m==BLOOM; float occ;
      if(thin||m==POST||m==LANTERN)occ=open_(b0,1,1.f)*.9f+.1f;
      else{ // the light in a corner is worked out nine times a face, and kept
        size_t key=I(ip[0],ip[1],ip[2])*3+ax+1;Oc*q=oc+(key*2654435761u%OCN);if(q->k!=key){q->k=key;int a1=ax==0?2:0,a2=ax==1?2:1;for(int j=0;j<9;j++){float b[3];b[ax]=b0[ax];b[a1]=ip[a1]+.03f+.47f*(j%3);b[a2]=ip[a2]+.03f+.47f*(j/3);q->v[j]=open_(b,ax,H.sg);}}
        int a1=ax==0?2:0,a2=ax==1?2:1;float u=(H.h[a1]-ip[a1])*2,v=(H.h[a2]-ip[a2])*2;int i=u>=1,j=v>=1;u-=i;v-=j;u=u<0?0:u>1?1:u;v=v<0?0:v>1?1:v;occ=(q->v[j*3+i]*(1-u)+q->v[j*3+i+1]*u)*(1-v)+(q->v[j*3+3+i]*(1-u)+q->v[j*3+4+i]*u)*v;}
      float bl2[2];for(int l=0;l<2;l++){float bl=0;float*BL_=BLL[l];float gx=b0[0]+nn[0]*.5f-.5f,gy=b0[1]+nn[1]*.5f-.5f,gz=b0[2]+nn[2]*.5f-.5f;int x=floorf(gx),y=floorf(gy),z=floorf(gz);float u=gx-x,vv=gy-y,ww=gz-z,ws=0;for(int i=0;i<8;i++){int xx=x+(i&1),yy=y+(i>>1&1),zz=z+(i>>2);if(xx<0||yy<0||zz<0||xx>=W||yy>=HH||zz>=D)continue;if(SOLID(xx,yy,zz))continue;float k=((i&1)?u:1-u)*((i>>1&1)?vv:1-vv)*((i>>2)?ww:1-ww);bl+=BL_[I(xx,yy,zz)]*k;ws+=k;}if(ws>.001f)bl/=ws;bl/=15;bl2[l]=bl>1.7f?1.7f:bl;}
      float bp=0;{int x=ip[0]+(int)nn[0],y=ip[1]+(int)nn[1],z=ip[2]+(int)nn[2];if(x>=0&&y>=0&&z>=0&&x<W&&y<HH&&z<D)bp=BP[I(x,y,z)]/15;}bp=bp*bp*(.55f+.45f*occ);
      float face=thin?.95f:ax==1?1.f:(ax==0?.86f:.74f);
      for(int light=0;light<3;light++){const float*sunc=SUNC[light],*skyc=SKYC[light];float r0=cr,g0=cg,b_0=cb;
        float nl=thin?.72f*S[light][1]+.2f:nn[0]*S[light][0]+nn[1]*S[light][1]+nn[2]*S[light][2],sh=0;Hit q;if(nl>0)sh=!trace(b0,S[light],TX,&q,1);
        float bl=bl2[light>0],sk=occ*face,sun=sh*nl;float lr=skyc[0]*sk+sunc[0]*sun,lg=skyc[1]*sk+sunc[1]*sun,lb=skyc[2]*sk+sunc[2]*sun;
        int inr=H.h[1]<62-YB&&sh<.5f; // inside the rock the lamps lead by day too
        float bb=bl*bl*(.35f+.65f*bl)*(inr&&light<2?1.05f:LAMP[light])*(.55f+.45f*occ);lr+=bb*1.10f+bp*.62f;lg+=bb*.76f+bp*.24f;lb+=bb*.40f+bp*1.05f;
        if(em==5){lr=.96f;lg=.93f;lb=.88f;}else if(em==3||em==4){lr=1.12f;lg=1.08f;lb=1.0f;}else if(em==8||em==9){float k=light==0?.55f:1.f;lr=lr*(1-k)+1.16f*k;lg=lg*(1-k)+1.02f*k;lb=lb*(1-k)+.90f*k;}
        else if(em==6||em==7){if(em==7&&light==0){lr=lr*.35f+.62f;lg=lg*.35f+.61f;lb=lb*.35f+.58f;}else if(light==2){lr=lg=lb=.97f;}else if(light==1){lr=lr*.6f+.45f;lg=lg*.6f+.40f;lb=lb*.6f+.36f;}}
        else if(m==PANE){float k=H.tx;if(em==2&&light){float a=light==2?1.f:.62f;r0=r0*(1-a)+1.08f*k*a;g0=g0*(1-a)+.80f*k*a;b_0=b_0*(1-a)+.42f*k*a;lr=lr*(1-a)+a;lg=lg*(1-a)+a;lb=lb*(1-a)+a;}else{lr=lr*.8f+skyc[0]*.35f;lg=lg*.8f+skyc[1]*.35f;lb=lb*.8f+skyc[2]*.35f;}}
        // the low sun and the moon lie on the water as a sheen
        if(m==WATER&&ax==1&&H.tx>1.12f){float k=(sh>.5f?.13f:.04f)*(light==2?.6f:1);r0+=k*sunc[0]*.5f;g0+=k*sunc[1]*.5f;b_0+=k*sunc[2]*.5f;}
        float r=r0*lr,g=g0*lg,b=b_0*lb; r=tone(r);g=tone(g);b=tone(b);
        C[light][0]+=r>1?1:r;C[light][1]+=g>1?1:g;C[light][2]+=b>1?1:b;}
      A+=1;}
    if(A>0)for(int l=0;l<3;l++){uint8_t*p=O[l]+((size_t)py*w+px)*4;for(int k=0;k<3;k++)p[k]=C[l][k]/A*255+.5f;p[3]=A/(ss*ss)*255+.5f;}}
  free(oc);}
  for(int l=0;l<3;l++){char nm[300];snprintf(nm,300,"%s-%d.raw",a[5],l);FILE*g=fopen(nm,"wb");fwrite(O[l],1,(size_t)w*h*4,g);fclose(g);}return 0;}
