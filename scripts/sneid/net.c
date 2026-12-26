// the grid the rays walk, and which cells the open air reaches
#include <stdint.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define CELL(x,y,z) (((size_t)(z)*GX+(x))*GY+(y))
static int span(const float*o,const float*a,const float*b,int tri,int*lo,int*hi,const int*G){float n[3]={a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};float l=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);if(l<1e-9f)return 0;
  for(int k=0;k<3;k++){float v[4]={o[k],o[k]+a[k],o[k]+b[k],o[k]+a[k]+b[k]};int m=tri?3:4;float A=v[0],B=v[0];for(int i=1;i<m;i++){if(v[i]<A)A=v[i];if(v[i]>B)B=v[i];}
    if(B-A<1e-4f){float c=(A+B)/2-n[k]/l*1e-3f;lo[k]=hi[k]=(int)floorf(c);}else{lo[k]=(int)floorf(A+1e-4f);hi[k]=(int)floorf(B-1e-4f);}
    if(hi[k]<0||lo[k]>=G[k])return 0;if(lo[k]<0)lo[k]=0;if(hi[k]>=G[k])hi[k]=G[k]-1;}
  return 1;}
static int cuts(const float*o,const float*a,const float*b,int x,int y,int z){float n[3]={a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};float c[3]={x+.5f-o[0],y+.5f-o[1],z+.5f-o[2]};float d=n[0]*c[0]+n[1]*c[1]+n[2]*c[2],r=.502f*(fabsf(n[0])+fabsf(n[1])+fabsf(n[2]));return fabsf(d)<=r;}
int64_t grid(const float*P,const uint8_t*T,int64_t n,int GX,int GY,int GZ,uint32_t*cs,uint32_t*ref,int64_t cap){int G[3]={GX,GY,GZ};size_t nc=(size_t)GX*GY*GZ;
  for(int pass=0;pass<2;pass++){if(pass){uint32_t s=0;for(size_t i=0;i<=nc;i++){uint32_t c=cs[i];cs[i]=s;s+=c;}if(s>cap)return -(int64_t)s;}else memset(cs,0,4*(nc+1));
    for(int64_t i=0;i<n;i++){const float*o=P+i*9;int lo[3],hi[3];if(!span(o,o+3,o+6,T[i],lo,hi,G))continue;int flat=0;for(int k=0;k<3;k++)flat+=lo[k]==hi[k];
      for(int z=lo[2];z<=hi[2];z++)for(int x=lo[0];x<=hi[0];x++)for(int y=lo[1];y<=hi[1];y++){if(flat==0||(flat<2&&!cuts(o,o+3,o+6,x,y,z)))if(!cuts(o,o+3,o+6,x,y,z))continue;size_t c=CELL(x,y,z);if(pass)ref[cs[c]++]=i;else cs[c]++;}}
    if(pass){for(size_t i=nc;i>0;i--)cs[i]=cs[i-1];cs[0]=0;}}
  return cs[nc];}
// air: everything reached from above without passing through a whole face. wall bits: 1 towards -x, 2 -y, 4 -z
void flood(const uint8_t*wall,uint8_t*air,int GX,int GY,int GZ){size_t nc=(size_t)GX*GY*GZ;uint32_t*st=malloc(4*nc);size_t n=0;for(int z=0;z<GZ;z++)for(int x=0;x<GX;x++){size_t c=CELL(x,GY-1,z);air[c]=1;st[n++]=c;}
  while(n){size_t c=st[--n];int y=c%GY,xz=c/GY,x=xz%GX,z=xz/GX;
    #define GO(X,Y,Z,W) {size_t e=CELL(X,Y,Z);if(!air[e]&&!(W)){air[e]=1;st[n++]=e;}}
    if(x>0)GO(x-1,y,z,wall[c]&1) if(x<GX-1)GO(x+1,y,z,wall[CELL(x+1,y,z)]&1) if(y>0)GO(x,y-1,z,wall[c]&2) if(y<GY-1)GO(x,y+1,z,wall[CELL(x,y+1,z)]&2) if(z>0)GO(x,y,z-1,wall[c]&4) if(z<GZ-1)GO(x,y,z+1,wall[CELL(x,y,z+1)]&4)}
  free(st);}
