// 3. Carves the town out of its height map and colours its walls, from the stills of the real 3D map
// (voxel colouring): a block the stills see sky through, or disagree on the colour of, is not there.
// Far stills, where a block is under two pixels wide, lend their colour and no opinion on the shape.
// gcc -O3 -march=native -ffast-math -fopenmp rista.c -o rista -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#define X0 476
#define Z0 430
#define W 396
#define D 286
#define HH 300
#define YB (-64)
#define Y0 56            // lowest voxel looked at (world y)
#define NY 262
#define IX(x,y,z) (((size_t)(z)*W+(x))*NY+(y))
typedef struct{int w,h;double M[16],I[16],e[3];uint8_t*p;float gain[16][3];double foc;}Fr;
static uint8_t *S; // 0 empty 1 solid 2 fixed
static int32_t *wh; static uint8_t *wl,*wc; static int32_t *H,*G,*B; static uint8_t *K,*L,*C; static int16_t top[D][W];
static float *st; // per voxel: w, m[3], M2, rgb[3], nf, sky
#define NS 10
static void lut(float*o,const float*c){float l=.3f*c[0]+.59f*c[1]+.11f*c[2];float k=1/(l+.05f);o[0]=.30f*logf(l+.06f);o[1]=1.1f*(c[0]-l)*k;o[2]=.9f*(c[2]-l)*k;}
static int trace(const double*e,const double*d,int*face){ // returns voxel index or -1 none, -2 blocked
  double t=0; // start where the ray first comes under the highest top
  double ox=e[0]+7500,oy=e[1],oz=e[2]+9500;
  double ymax=Y0+NY; if(oy>ymax){if(d[1]>=0)return -1;t=(ymax-oy)/d[1]+1e-6;}
  int p[3],s[3];double tm[3],td[3];double o[3]={ox,oy,oz};
  for(int k=0;k<3;k++){double q=o[k]+d[k]*t;p[k]=(int)floor(q);s[k]=d[k]>0?1:-1;double dk=fabs(d[k])<1e-12?1e-12:d[k];td[k]=fabs(1/dk);tm[k]=((p[k]+(dk>0))-o[k])/dk;}
  int ax=1;
  for(int n=0;n<3000;n++){
    int x=p[0]-X0,z=p[2]-Z0,y=p[1]-Y0;
    if(y<0)return -1;
    if(x>=0&&z>=0&&x<W&&z<D){ if(y<top[z][x]&&S[IX(x,y,z)]){*face=ax;return (int)IX(x,y,z);} }
    else { if(p[0]>=0&&p[2]>=0&&p[0]<1000&&p[2]<1000){ if(p[1]<=wh[p[2]*1000+p[0]])return -2; }
      if(p[0]>X0+W&&d[0]>0)return -1; if(p[2]<Z0&&d[2]<0)return -1; if(p[2]>=Z0+D&&d[2]>0)return -1; if(p[0]<X0&&d[0]<0)return -1; }
    int k=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);p[k]+=s[k];tm[k]+=td[k];ax=k;
  }
  return -1;}
static int cmpf(const void*a,const void*b){float x=*(float*)a,y=*(float*)b;return x<y?-1:x>y;}
int main(int ac,char**av){
  int iters=atoi(av[1]);float T0=atof(av[2]),T1=atof(av[3]);
  size_t N=(size_t)W*D*NY;S=calloc(N,1);st=malloc(N*NS*4);
  wh=malloc(4000000);wl=malloc(1000000);wc=malloc(3000000);FILE*f=fopen("rista/heimur.bin","rb");fread(wh,4,1000000,f);fread(wl,1,1000000,f);fread(wc,1,3000000,f);fclose(f);
  f=fopen("town.bin","rb");int hd[2];fread(hd,4,2,f);size_t n=W*D;H=malloc(n*4);G=malloc(n*4);B=malloc(n*4);K=malloc(n);L=malloc(n);C=malloc(n*3);
  fread(H,4,n,f);fread(G,4,n,f);fread(B,4,n,f);fread(K,1,n,f);fread(L,1,n,f);fread(C,1,n*3,f);fclose(f);
  for(int z=0;z<D;z++)for(int x=0;x<W;x++){int h=wh[(z+Z0)*1000+x+X0];if(h>=Y0+NY)h=Y0+NY-1;int g=G[z*W+x],k=K[z*W+x];if(k==1)g=62;if(k==0)g=h;if(g>h)g=h;int lo=(k==4||k==5)?B[z*W+x]:g; if(H[z*W+x]<h){h=H[z*W+x];if(g>h)g=h;}
    for(int y=0;y+Y0<=h;y++)S[IX(x,y,z)]=(y+Y0<=g||y+Y0==h)?2:(y+Y0>=lo?1:0); top[z][x]=h-Y0+1;}
  f=fopen("rista/myndir.bin","rb");int nf;fread(&nf,4,1,f);Fr*F=calloc(nf,sizeof(Fr));
  for(int i=0;i<nf;i++){fread(&F[i].w,4,1,f);fread(&F[i].h,4,1,f);fread(F[i].M,8,16,f);fread(F[i].I,8,16,f);fread(F[i].e,8,3,f);{double*M=F[i].M;double A[3][4];int rr[3]={0,1,3};for(int r=0;r<3;r++)for(int k=0;k<4;k++)A[r][k]=k<3?M[rr[r]*4+k]:-M[rr[r]*4+3];for(int c=0;c<3;c++){int p=c;for(int r=c;r<3;r++)if(fabs(A[r][c])>fabs(A[p][c]))p=r;for(int k=0;k<4;k++){double t=A[c][k];A[c][k]=A[p][k];A[p][k]=t;}for(int r=0;r<3;r++)if(r!=c){double m=A[r][c]/A[c][c];for(int k=0;k<4;k++)A[r][k]-=m*A[c][k];}}double e2[3];for(int k=0;k<3;k++)e2[k]=A[k][3]/A[k][k];if(i%13==0)printf("eye %.3f %.3f %.3f was %.3f %.3f %.3f\n",e2[0],e2[1],e2[2],F[i].e[0],F[i].e[1],F[i].e[2]);for(int k=0;k<3;k++)F[i].e[k]=e2[k];}F[i].foc=sqrt(F[i].M[4]*F[i].M[4]+F[i].M[5]*F[i].M[5]+F[i].M[6]*F[i].M[6])*F[i].h/2;F[i].p=malloc(F[i].w*F[i].h*4);fread(F[i].p,1,F[i].w*F[i].h*4,f);}
  fclose(f);
  // sky seen where a block would stand: there is no block
  {size_t gone=0;
   #pragma omp parallel for schedule(dynamic,4) reduction(+:gone)
   for(int z=0;z<D;z++)for(int x=0;x<W;x++)for(int y=0;y<top[z][x];y++){size_t v=IX(x,y,z);if(S[v]!=1)continue;int sky=0;
     for(int i=0;i<nf&&sky<2;i++){Fr*q=&F[i];double X=x+X0-7500+.5,Y=y+Y0+.5,Z=z+Z0-9500+.5;double*M=q->M;double c=M[12]*X+M[13]*Y+M[14]*Z+M[15];if(c<4)continue;int px=(int)(((M[0]*X+M[1]*Y+M[2]*Z+M[3])/c+1)/2*q->w),py=(int)((1-(M[4]*X+M[5]*Y+M[6]*Z+M[7])/c)/2*q->h);if(px<1||py<1||px>=q->w-1||py>=q->h-1)continue;
       int a=0;for(int k=0;k<9;k++)a+=q->p[((py+k/3-1)*q->w+px+k%3-1)*4+3]<100;if(a>=8)sky++;}
     if(sky>=2){S[v]=0;gone++;}}
   printf("sky cleared %zu\n",gone);}
  float *tmp=calloc(N,16);int *touch=malloc(4*1300*1300);
  for(int it=0;it<iters;it++){
    memset(st,0,N*NS*4);
    for(int i=0;i<nf;i++){Fr*q=&F[i];int last=it==iters-1;if(it>0&&!last&&(i+it)%2)continue;int st_=(it==0||last)?1:((i%40)>=16?2:1);int w=q->w,h=q->h;static int hit[1280*1280];static uint8_t hf[1280*1280];
      #pragma omp parallel for schedule(dynamic,8)
      for(int py=0;py<h;py++)for(int px=0;px<w;px++){if(st_>1&&((py+it)%st_||(px+it/2)%st_)){hit[py*w+px]=-1;continue;}double nx=(px+.5)/w*2-1,ny=1-(py+.5)/h*2;double a[3];const double*I=q->I;double wq=I[12]*nx+I[13]*ny+I[14]*.9999+I[15];for(int k=0;k<3;k++)a[k]=(I[k*4]*nx+I[k*4+1]*ny+I[k*4+2]*.9999+I[k*4+3])/wq-q->e[k];
        double l=sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]);for(int k=0;k<3;k++)a[k]/=l; // forward: towards what is in front
        double cw=q->M[12]*(q->e[0]+a[0])+q->M[13]*(q->e[1]+a[1])+q->M[14]*(q->e[2]+a[2])+q->M[15];if(cw<0)for(int k=0;k<3;k++)a[k]=-a[k];
        int fc=0;hit[py*w+px]=trace(q->e,a,&fc);hf[py*w+px]=fc;}
      if(it==0){ // the still's light against the map's own colours, for each block light level
        float *r[16][3];int c[16]={0};for(int l=0;l<16;l++)for(int k=0;k<3;k++)r[l][k]=malloc(4*200000);
        for(int j=0;j<w*h;j+=3){int v=hit[j];if(v<0||hf[j]!=1||q->p[j*4+3]<250)continue;int y=v%NY,xz=v/NY,x=xz%W,z=xz/W;if(K[xz]!=0||y!=top[z][x]-1)continue;int l=L[xz];if(c[l]>=200000)continue;uint8_t*m=wc+((z+Z0)*1000+x+X0)*3;int ok=1;for(int k=0;k<3;k++){if(m[k]<24)ok=0;}if(!ok)continue;for(int k=0;k<3;k++)r[l][k][c[l]]=q->p[j*4+k]/(float)m[k];c[l]++;}
        for(int l=0;l<16;l++)for(int k=0;k<3;k++){float g=0;if(c[l]>150){qsort(r[l][k],c[l],4,cmpf);g=r[l][k][c[l]/2];}q->gain[l][k]=g;}
        for(int k=0;k<3;k++){float last=0;for(int l=0;l<16;l++){if(q->gain[l][k]>0)last=q->gain[l][k];else q->gain[l][k]=last;}for(int l=15;l>=0;l--){if(q->gain[l][k]>0)last=q->gain[l][k];else q->gain[l][k]=last;}}
        for(int l=0;l<16;l++)for(int k=0;k<3;k++)free(r[l][k]);
        if(i%10==0)printf("still %d gain dark %.2f %.2f %.2f lit %.2f %.2f %.2f\n",i,q->gain[1][0],q->gain[1][1],q->gain[1][2],q->gain[13][0],q->gain[13][1],q->gain[13][2]);}
      int nt=0;for(int j=0;j<w*h;j++){int v=hit[j];if(v<0)continue;float*t=tmp+(size_t)v*4;if(t[3]==0&&t[0]==0)touch[nt++]=v;uint8_t*p=q->p+j*4;if(p[3]<100){t[0]+=1e-6f;continue;}
        t[0]+=p[0];t[1]+=p[1];t[2]+=p[2];t[3]+=1;}
      for(int j=0;j<nt;j++){int v=touch[j];float*t=tmp+(size_t)v*4;if(t[3]>0){int y=v%NY,xz=v/NY,x=xz%W,z=xz/W;
          int l=L[xz];if(K[xz]!=0){l=0;for(int dz=-2;dz<=2;dz++)for(int dx=-2;dx<=2;dx++){int X=x+dx,Z=z+dz;if(X<0||Z<0||X>=W||Z>=D)continue;int hh=top[Z][X]-1;if(hh>y+3)continue;int ll=L[Z*W+X]-(abs(dx)+abs(dz))-(y>hh?(y-hh)*3/4:0);if(ll>l)l=ll;}}
          float c[3];for(int k=0;k<3;k++){float g=q->gain[l][k];c[k]=t[k]/t[3]/255.f/(g>.02f?g:.02f);if(c[k]>1.3f)c[k]=1.3f;}
          float u[3];lut(u,c);double cw=q->M[12]*(x+X0-7500+.5)+q->M[13]*(y+Y0+.5)+q->M[14]*(z+Z0-9500+.5)+q->M[15];float bs=q->foc/cw;float wg=t[3]>16?16:t[3];wg=sqrtf(wg)*(bs<1.2f?.15f:bs<2.2f?.5f:1.f);float*s=st+(size_t)v*NS;for(int k=0;k<3;k++)s[5+k]+=wg*(c[k]>1?1:c[k]);s[9]+=wg;s[8]+=1;if(bs<2.2f){t[0]=t[1]=t[2]=t[3]=0;continue;}float nw=s[0]+wg;float dd=0;for(int k=0;k<3;k++){float d=u[k]-s[1+k];s[1+k]+=d*wg/nw;dd+=d*(u[k]-s[1+k])*wg;}s[4]+=dd;s[0]=nw;}
        t[0]=t[1]=t[2]=t[3]=0;}
    }
    float T=T0+(T1-T0)*it/(iters>1?iters-1:1);size_t cv=0,sk=0,seen=0;
    if(it<iters-1)for(size_t v=0;v<N;v++){float*s=st+v*NS;if(S[v]!=1)continue;if(s[8]>0||s[9]>0)seen++;float px=s[0];
      (void)px;
      if(s[0]>6&&sqrtf(s[4]/s[0])>T){S[v]=0;cv++;}}
    for(int z=0;z<D;z++)for(int x=0;x<W;x++){int t=top[z][x];while(t>0&&!S[IX(x,t-1,z)])t--;top[z][x]=t;}
    {int hs[12]={0};if(it==0){for(size_t v=0;v<N;v++){float*q=st+v*NS;if(S[v]==1&&q[0]>6){int b=sqrtf(q[4]/q[0])/.05f;hs[b>11?11:b]++;}}printf("spread by .05:");for(int b=0;b<12;b++)printf(" %d",hs[b]);printf("\n");}}printf("round %d T %.3f seen %zu carved %zu sky %zu\n",it,T,seen,cv,sk);fflush(stdout);
  }
  f=fopen("rista/ut.bin","wb");fwrite(S,1,N,f);for(size_t v=0;v<N;v++){float*s=st+v*NS;uint8_t o[4]={0,0,0,0};if(s[9]>0&&S[v]){for(int k=0;k<3;k++){float c=s[5+k]/s[9];o[k]=c>1?255:c*255;}o[3]=s[8]>255?255:s[8];}fwrite(o,1,4,f);}fclose(f);return 0;}
