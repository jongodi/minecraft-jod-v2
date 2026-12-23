// The shape of the land seen from any camera: how far each pixel's ray goes. As a library for filma.py.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC geisli.c -o geisli.so -lm
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#define N 1000
#define RX 476
#define RZ 430
#define TW 396
#define TD 286
#define NY 262
#define CY0 56
#define X0 (-7500.0)
#define Z0 (-9500.0)
static int16_t H[N*N], TOP[N*N]; static uint8_t *S; // heights of the land, and inside the town every block of it
void land(const int16_t*h,const uint8_t*carve,const int32_t*g){ // g: the ground under the town's roofs
  for(int i=0;i<N*N;i++)TOP[i]=H[i]=h[i]; S=malloc((size_t)TW*TD*NY);
  for(int z=0;z<TD;z++)for(int x=0;x<TW;x++){int t=z*TW+x,top=g[t];for(int y=0;y<NY;y++){int s=carve[((size_t)t*NY+y)*4+3]!=0||y+CY0<=g[t];S[(size_t)t*NY+y]=s;if(s&&y+CY0>top)top=y+CY0;}TOP[(z+RZ)*N+x+RX]=top;}
}
static inline int solid(int x,int y,int z){int t=TOP[z*N+x];if(y>t)return 0;int tx=x-RX,tz=z-RZ;if(tx>=0&&tz>=0&&tx<TW&&tz<TD){if(y<CY0)return 1;return S[((size_t)tz*TW+tx)*NY+y-CY0];}return y<=t;}
// inv: from the screen to the world, row-major; out: distance along the ray in blocks, 0 for the sky
void dypt(const double*inv,const double*eye,int w,int h,float*out){
  #pragma omp parallel for schedule(dynamic,8)
  for(int py=0;py<h;py++)for(int px=0;px<w;px++){
    double nx=(px+.5)/w*2-1,ny=1-(py+.5)/h*2,q[4];for(int r=0;r<4;r++)q[r]=inv[r*4]*nx+inv[r*4+1]*ny+inv[r*4+2]*.5+inv[r*4+3];
    double d[3]={q[0]/q[3]-eye[0],q[1]/q[3]-eye[1],q[2]/q[3]-eye[2]},l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);for(int k=0;k<3;k++){d[k]/=l;if(fabs(d[k])<1e-9)d[k]=1e-9;}
    double o[3]={eye[0]-X0,eye[1],eye[2]-Z0},t0=0,t1=4000;int ax=1;
    const double lo[3]={0,40,0},hi[3]={N,320,N};
    double sea=d[1]<0?(62.9-o[1])/d[1]:0; // past the edge of what is known there is the sea
    int ok=1;for(int k=0;k<3;k++){double a=(lo[k]-o[k])/d[k],b=(hi[k]-o[k])/d[k];if(a>b){double s=a;a=b;b=s;}if(a>t0){t0=a;ax=k;}if(b<t1)t1=b;}
    double t=0;if(t0<t1){t0+=1e-6;int ip[3],st[3];double tm[3],td[3];for(int k=0;k<3;k++){double p=o[k]+d[k]*t0;ip[k]=(int)floor(p);st[k]=d[k]>0?1:-1;td[k]=fabs(1/d[k]);tm[k]=((ip[k]+(d[k]>0))-o[k])/d[k];}
      if(ip[0]<0)ip[0]=0;if(ip[2]<0)ip[2]=0;if(ip[0]>=N)ip[0]=N-1;if(ip[2]>=N)ip[2]=N-1;double c=t0;
      while(c<t1){if(ip[0]>=0&&ip[2]>=0&&ip[0]<N&&ip[2]<N&&solid(ip[0],ip[1],ip[2])){t=c;break;}
        int k=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);c=tm[k];ip[k]+=st[k];tm[k]+=td[k];if(ip[0]<0||ip[2]<0||ip[0]>=N||ip[2]>=N||ip[1]<40)break;}}
    if(t<=0&&sea>0)t=sea;
    out[(size_t)py*w+px]=t;}
}
