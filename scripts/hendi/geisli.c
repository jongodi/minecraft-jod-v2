/* A small ray caster for scripts/hendi/teikna.py: voxel grids, each under a
   transform of its own, seen by a camera at the origin looking down -z. */
#include <stdio.h>
#ifndef AMB
#define AMB .60f
#endif
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
typedef struct{int n[3];float inv[12],nrm[9];uint8_t*v;}Obj;
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int w=atoi(a[3]),h=atoi(a[4]);float foc=atof(a[5]),cx=atof(a[6]),cy=atof(a[7]);int ss=atoi(a[8]);
 int no;fread(&no,4,1,f);Obj*o=calloc(no,sizeof(Obj));for(int i=0;i<no;i++){fread(o[i].n,4,3,f);fread(o[i].inv,4,12,f);fread(o[i].nrm,4,9,f);size_t s=(size_t)o[i].n[0]*o[i].n[1]*o[i].n[2]*4;o[i].v=malloc(s);fread(o[i].v,1,s,f);}fclose(f);
 uint8_t*O=calloc((size_t)w*h,4);
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){float R=0,G=0,B=0,A=0;for(int s=0;s<ss*ss;s++){float dx=(x+(s%ss+.5f)/ss-cx)/foc,dy=-(y+(s/ss+.5f)/ss-cy)/foc,dz=-1;float best=1e9;float col[3];int hit=0;
   for(int k=0;k<no;k++){float*m=o[k].inv;float p[3],d[3];for(int j=0;j<3;j++){p[j]=m[j*4+3];d[j]=m[j*4]*dx+m[j*4+1]*dy+m[j*4+2]*dz;}
     float t0=0.02f,t1=best;int ax=-1;for(int j=0;j<3;j++){float dj=d[j]==0?1e-9f:d[j];float i0=(0-p[j])/dj,i1=(o[k].n[j]-p[j])/dj;if(i0>i1){float t=i0;i0=i1;i1=t;}if(i0>t0){t0=i0;ax=j;}if(i1<t1)t1=i1;}if(t0>=t1)continue;
     int q[3],st[3];float tm[3],td[3];for(int j=0;j<3;j++){float dj=d[j]==0?1e-9f:d[j];float e=p[j]+dj*(t0+1e-5f);q[j]=(int)floorf(e);if(q[j]<0)q[j]=0;if(q[j]>=o[k].n[j])q[j]=o[k].n[j]-1;st[j]=dj>0?1:-1;td[j]=fabsf(1/dj);tm[j]=((q[j]+(dj>0))-p[j])/dj;}
     float t=t0;for(int g=0;g<400;g++){uint8_t*v=o[k].v+(((size_t)q[2]*o[k].n[1]+q[1])*o[k].n[0]+q[0])*4;if(v[3]){if(t<best&&ax>=0){best=t;hit=1;float nx=0,ny=0,nz=0;float sg=-st[ax];nx=o[k].nrm[ax]*sg;ny=o[k].nrm[3+ax]*sg;nz=o[k].nrm[6+ax]*sg;float l=sqrtf(nx*nx+ny*ny+nz*nz);nx/=l;ny/=l;nz/=l;
           // two soft lights from above, as the game lights what is held
           float l1=nx*.16f+ny*.81f+nz*.57f,l2=nx*-.43f+ny*.72f+nz*-.54f;float li=AMB+.42f*(l1>0?l1:0)+.22f*(l2>0?l2:0);if(li>1)li=1;for(int j=0;j<3;j++)col[j]=v[j]*li;}break;}
       ax=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[ax];if(t>best)break;q[ax]+=st[ax];tm[ax]+=td[ax];if(q[ax]<0||q[ax]>=o[k].n[ax])break;}}
   if(hit){R+=col[0];G+=col[1];B+=col[2];A++;}}
  if(A>0){uint8_t*p=O+((size_t)y*w+x)*4;p[0]=R/A;p[1]=G/A;p[2]=B/A;p[3]=A/(ss*ss)*255;}}
 f=fopen(a[2],"wb");fwrite(O,1,(size_t)w*h*4,f);fclose(f);return 0;}
