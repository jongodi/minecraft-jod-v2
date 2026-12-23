// 5. Draws the block the front page stands on: the town, cut out of the world down to bedrock, with the
// site's rooms dug into its side. Orthographic voxel ray tracer with sun, sky and block light.
// gcc -O3 -march=native -ffast-math -fopenmp sneid.c -o sneid -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#define IX(...) I(__VA_ARGS__)
#define YB (-64)
static int W,D,HH=300,EX=0; // EX: columns of air west of the cut, where only the balloons hang
 static uint32_t *V; static uint8_t *E; static int16_t *top; static float *BL,*BP;
#define I(x,y,z) (((size_t)(z)*W+(x))*HH+(y))
static inline uint32_t rgb(float r,float g,float b){int R=r*255,G=g*255,B=b*255;R=R<0?0:R>255?255:R;G=G<0?0:G>255?255:G;B=B<0?0:B>255?255:B;return 0xff000000u|R|(G<<8)|(B<<16);}
static inline uint32_t hsh(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline float rnd(int x,int y,int z){return (hsh(x,y,z)&0xffff)/65535.f;}
static float vn(float x,float y,float z){int a=floorf(x),b=floorf(y),c=floorf(z);float u=x-a,v=y-b,w=z-c;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;for(int i=0;i<8;i++)r+=rnd(a+(i&1),b+((i>>1)&1),c+(i>>2))*((i&1)?u:1-u)*((i>>1&1)?v:1-v)*((i>>2)?w:1-w);return r;}
static inline uint32_t tint(uint32_t c,float k){return rgb((c&255)/255.f*k,((c>>8)&255)/255.f*k,((c>>16)&255)/255.f*k);}
static inline int solid(int x,int y,int z){return x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH&&V[I(x,y,z)];}
static void set(int x,int y,int z,uint32_t c){if(x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH)V[I(x,y,z)]=c;}
static void setE(int x,int y,int z,uint32_t c,int e){if(x>=0&&z>=0&&y>=0&&x<W&&z<D&&y<HH){V[I(x,y,z)]=c;E[I(x,y,z)]=e;}}
static int bare; // no ore: beside the words a speck of it reads as a full stop
static uint32_t rock(int x,int y,int z,int gy){ // y in voxel space, world y = y+YB
  int wy=y+YB; float n=.9f+.2f*rnd(x,y,z), big=vn(x*.09f,wy*.13f,z*.09f);
  int d=gy-wy;
  if(wy<=-61+(int)(4*rnd(x,7,z))) {float k=.12f+.42f*rnd(x,y,z);return rgb(k,k,k*1.02f);}
  if(d<4+(int)(2.5f*vn(x*.12f,3,z*.12f))) return rgb(.53f*n,.375f*n,.255f*n);
  float deep=-2+9*vn(x*.05f,1,z*.05f);
  float r,g,b; if(wy<deep){r=.265f;g=.265f;b=.30f;n=.84f+.3f*rnd(x,y,z);if((wy%3)==0)n*=.93f;} else {r=.50f;g=.50f;b=.505f;if(big>.66f){r=.60f;g=.59f;b=.58f;}else if(big<.3f){r=.555f;g=.455f;b=.40f;}}
  // ore veins
  float o=vn(x*.42f+9,wy*.42f,z*.42f+5);
  if(!bare&&o>.888f&&rnd(x,y+9,z)>.25f){float t=vn(x*.06f,9,z*.06f+wy*.05f); if(wy<deep){ if(t>.42f)return rgb(.36f,.88f,.88f); return rgb(.80f,.16f,.13f);} if(t<.42f)return rgb(.15f,.15f,.16f); if(t<.6f)return rgb(.86f,.66f,.52f); if(t<.72f) return rgb(.98f,.80f,.28f); return rgb(.80f,.45f,.31f);}
  return rgb(r*n,g*n,b*n);
}
static const char*JOD[3][7]={{"....##","....##","....##","....##","##..##","######",".####."},{".####.","######","##..##","##..##","##..##","######",".####."},{"..####..","..#####.","..##..##","#####.##","..##..##","..#####.","..####.."}};

#define TW 396
#define TD 286
#define NY 262
#define CY0 56
int main(int c_,char**a){
  // town.bin carve.bin x0,z0,w,d plan out w h ppb ox oy ss light(0 day 1 sunset 2 night)
  FILE*f=fopen(a[1],"rb"); int hd[2]; fread(hd,4,2,f); size_t tn=(size_t)hd[0]*hd[1];int cx0,cz0;sscanf(a[3],"%d,%d,%d,%d,%d",&cx0,&cz0,&W,&D,&EX);size_t n=(size_t)W*D;
  int32_t*tH=malloc(tn*4),*tG=malloc(tn*4),*tB=malloc(tn*4);uint8_t*tK=malloc(tn),*tL=malloc(tn),*tC=malloc(tn*3);
  fread(tH,4,tn,f);fread(tG,4,tn,f);fread(tB,4,tn,f);fread(tK,1,tn,f);fread(tL,1,tn,f);fread(tC,1,tn*3,f);fclose(f);
  size_t cn=(size_t)TW*TD*NY;uint8_t*CV=malloc(cn*4);f=fopen(a[2],"rb");fread(CV,4,cn,f);fclose(f); // rgb + kind: 0 air, 1 solid, 2 lit pane
  int w=atoi(a[6]),h=atoi(a[7]);float ppb=atof(a[8]),yaw=M_PI/4,pit=33*M_PI/180,ox=atof(a[9]),oy=atof(a[10]);int ss=atoi(a[11]),light=atoi(a[12]);
  uint8_t*K=malloc(n),*L=malloc(n);
  V=calloc((size_t)W*D*HH,4);E=calloc((size_t)W*D*HH,1);top=calloc(n,2);BL=calloc((size_t)W*D*HH,4);BP=calloc((size_t)W*D*HH,4);
  #pragma omp parallel for schedule(dynamic,4)
  for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x,t=(size_t)(z+cz0)*TW+x+cx0;int hy=tH[t],k=tK[t],gg0=tG[t];K[i]=k;L[i]=tL[t];if(x<EX&&k!=4)continue;float r=tC[t*3]/255.f,gg=tC[t*3+1]/255.f,b=tC[t*3+2]/255.f;
    int wat=k==1||k==5;if(k==5){size_t q=t;while(tK[q]!=1&&q>0)q--;r=tC[q*3]/255.f;gg=tC[q*3+1]/255.f;b=tC[q*3+2]/255.f;}
    int gy=wat?62:(k==0?hy:gg0);if(gy>hy&&k!=1)gy=hy;
    int bed=gy;if(wat){int nw=0;for(int j=-6;j<=6;j+=2)for(int i=-6;i<=6;i+=2){int X=x+cx0+i,Z=z+cz0+j;if(X<0||Z<0||X>=TW||Z>=TD){nw++;continue;}int q=tK[(size_t)Z*TW+X];nw+=q==1||q==5;}float dp=5+9*vn(x*.05f,2,z*.05f),m=1+nw*.42f;bed=62-(int)(dp<m?dp:m);}
    if(x>=EX)for(int y=YB;y<=gy;y++){uint32_t c;
      if(wat&&y>bed){float q=.94f+.12f*rnd(x/2,y/2,z/2),d=(62-y)/14.f;c=y==62?rgb(r*(.97f+.06f*rnd(x,1,z)),gg*(.97f+.06f*rnd(x,1,z)),b*(.98f+.04f*rnd(x,1,z))):rgb((.20f-.08f*d)*q,(.40f-.16f*d)*q,(.80f-.24f*d)*q);}
      else if(wat&&y>bed-3)c=rgb(.80f*(.93f+.14f*rnd(x,y,z)),.73f,.54f);
      else if(y==gy&&k==0){float q=.96f+.08f*rnd(x,y,z);c=rgb(r*q,gg*q,b*q);}
      else c=rock(x+cx0,y-YB,z+cz0,wat?bed-3:gy);
      if(y>=CY0&&k>1&&!wat){uint8_t*p=CV+((t)*NY+(y-CY0))*4;if(p[3])c=rgb(p[0]/255.f,p[1]/255.f,p[2]/255.f);}
      set(x,y-YB,z,c);}
    if(k>1)for(int y=gy+1;y<=hy&&y-YB<HH&&y-CY0<NY;y++){uint8_t*p=CV+(t*NY+(y-CY0))*4;if(!p[3])continue;float q=.97f+.06f*rnd(x,y,z);
      if(p[3]==2)setE(x,y-YB,z,rgb(p[0]/255.f,p[1]/255.f,p[2]/255.f),2);else set(x,y-YB,z,rgb(p[0]/255.f*q,p[1]/255.f*q,p[2]/255.f*q));}
  }
  #define P(u_,y_,d_) (face?(u_)+EX:(d_)+EX),(y_),(face?(D-1-(d_)):(u_))
  FILE*pl=fopen(a[4],"r");char kindw[16];int face,A0,A1,A2,A3,A4;
  while(pl&&fscanf(pl,"%15s %d %d %d %d %d %d",kindw,&face,&A0,&A1,&A2,&A3,&A4)==7){
   if(!strcmp(kindw,"letters")){int u=A2,cx=A0,ytop=A1-YB; // u0 ytop scale raised: the name, built of gold blocks that stand out of the face
    for(int k=0;k<3;k++){int lw=strlen(JOD[k][0]);for(int r=0;r<7;r++)for(int q=0;q<lw;q++)if(JOD[k][r][q]=='#')for(int p=0;p<u*u;p++){int pu=p%u,pv=p/u,U=cx+q*u+pu,y=ytop-1-r*u-pv;
        // each block is bevelled: a bright edge above and to the left, a dark one below and to the right, a few scratches between
        float g=(pv==0||pu==0)?1.13f:(pv==u-1||pu==u-1)?.80f:(.95f+.10f*rnd(U,y,3));if(pu>1&&pv>1&&pu<u-2&&pv<u-2&&(pu+pv+q*3+r*5)%7==0)g=1.12f;
        for(int d=-A3;d<2;d++)setE(P(U,y,d),rgb(.86f*g,.56f*g,.13f*g),6);}
      cx+=(lw+1)*u;}
    continue;}
   if(!strcmp(kindw,"ord")){int u=A2,n=A4,lw=0;static char wb[16][200];FILE*wf=fopen("stafir.txt","r");int cnt;fscanf(wf,"%d",&cnt); // u0, top of the capitals, scale, raised, which word
    for(int i=0;i<=n;i++){fscanf(wf,"%d",&lw);for(int r=0;r<16;r++)fscanf(wf,"%199s",wb[r]);}fclose(wf);
    for(int y=-6;y<=16*u+6;y++)for(int x=-10;x<=lw*u+10;x++)for(int d=0;d<3;d++){int U=A0+x,Y=A1-YB-1-(y-4*u),px,py,pz;{int q[3]={P(U,Y,d)};px=q[0];py=q[1];pz=q[2];}
      if(px<EX||px>=W||pz<0||pz>=D||py<0||py>=HH)continue;uint32_t was=V[I(px,py,pz)];if(was&&was==rock(px+cx0,py,pz+cz0,62)){bare=1;V[I(px,py,pz)]=rock(px+cx0,py,pz+cz0,62);bare=0;}}
    #define WB(r_,q_) ((r_)>=0&&(r_)<16&&(q_)>=0&&(q_)<lw&&wb[r_][q_]=='#')
    for(int y=0;y<17*u;y++)for(int x=0;x<(lw+1)*u;x++){int r=y/u,q=x/u,U=A0+x,Y=A1-YB-1-(y-4*u);
      if(WB(r,q)){float g=.965f+.06f*rnd(U,Y,3);for(int d=-A3;d<2;d++)setE(P(U,Y,d),A3?rgb(.94f*g,.91f*g,.83f*g):rgb(.98f*g,.95f*g,.87f*g),A3?6:7);continue;}
      // the game's own shadow under its letters, one drawn pixel down and to the right, cut into the rock
      if(y>=u&&x>=u&&WB((y-u)/u,(x-u)/u)){set(P(U,Y,0),0);float q=.8f+.4f*rnd(U,Y,9);set(P(U,Y,1),rgb(.13f*q,.13f*q,.16f*q));}}
    continue;}
   int rt=!strcmp(kindw,"taflan")?0:!strcmp(kindw,"eftirlyst")?1:!strcmp(kindw,"hillan")?2:!strcmp(kindw,"kvold")?3:!strcmp(kindw,"myndir")?4:!strcmp(kindw,"einvigi")?5:6; int u0=A0,rw=A1,ry=A2-YB,rh=A3,rd=A4;
   static const float WL[7][3]={{.62f,.46f,.29f},{.47f,.47f,.49f},{.50f,.345f,.21f},{0},{.60f,.58f,.55f},{.62f,.36f,.27f},{0}};
   if(rt==3||rt==6){ // a natural cave, with the fire or the portal in it
    for(int u=u0-4;u<u0+rw+4;u++)for(int y=ry-3;y<ry+rh+3;y++)for(int d=0;d<rd+4;d++){float e=powf((u-u0-rw/2.f)/(rw/2.f),2)+powf((d-1)/(float)rd,2)*.9f+powf((y-ry)/(float)rh,2)*(y<ry?9:1);e+=.45f*(vn(u*.16f,y*.16f,d*.16f+40)-.5f);if(e<.92f&&y>=ry)set(P(u,y,d),0);}
    int c=u0+rw/2;
    if(rt==3){int fd=rd/2-1;
     for(int q=-1;q<=1;q+=2)for(int i=0;i<12;i++)for(int j=0;j<3;j++)for(int m=0;m<3;m++)if(!((j==0||j==2)&&(m==0||m==2)))set(P(c-6+i,ry+j,fd+q*4-1+m),i<1||i>10?rgb(.68f,.53f,.32f):rgb(.36f*(.9f+.2f*rnd(i,j,m)),.25f,.15f));
     static const char*FI[9]={"...#...","..##...","..##.#.",".####..",".#####.","#######","#######",".#####.",".#####."};for(int r=0;r<9;r++)for(int q=0;q<7;q++)if(FI[r][q]=='#')for(int d=0;d<3;d++)setE(P(c-3+q,ry+11-r,fd-1+d),(r>4&&q>1&&q<5)?rgb(1,.95f,.62f):(r>2&&q>0&&q<6)?rgb(1,.72f,.22f):rgb(1,.50f,.12f),3);
     for(int s=0;s<4;s++){int sg=s%2?1:-1,far=s/2;int uu=c+sg*(far?26:15);for(int i=0;i<(far?5:12);i++)for(int h2=0;h2<4;h2++)for(int b=0;b<4;b++)if(!((h2==3||h2==0)&&(b==0||b==3)))set(P(uu+(far?i:b),ry+h2,fd-6+(far?b:i)),rgb(.45f*(.9f+.2f*rnd(i,h2,b)),.32f,.19f));}
     // the clock on the back wall, for the evening agreed on
    }else{int fw=20,fh=25,x0=c-fw/2,dd=rd/2+1,t=4;for(int u=0;u<fw;u++)for(int y=0;y<fh;y++){int fr=u<t||u>=fw-t||y<t||y>=fh-t;for(int d=0;d<(fr?4:2);d++){int U=x0+u,Yy=ry+y;if(fr){float q=.8f+.5f*vn(U*.5f,Yy*.5f,d);set(P(U,Yy,dd-2+d),rnd(U,Yy,d+3)>.86f?rgb(.32f,.18f,.50f):rgb(.10f*q,.07f*q,.17f*q));}else{float s=.5f+.5f*sinf(u*.9f+3*vn(u*.35f,y*.35f,1)*3+y*.35f);setE(P(U,Yy,dd-1+d),rgb(.42f+.34f*s,.12f+.22f*s,.78f+.20f*s),4);}}}
     for(int s=0;s<26;s++){int u=c-24+hsh(s,1,1)%48,y=ry+2+hsh(s,2,1)%(rh-4),d=1+hsh(s,3,1)%4;setE(P(u,y,d),rgb(.72f,.36f,.95f),4);}
     for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){int U=c+s*(15+i*5);for(int p=0;p<64;p++)set(P(U+p%4,ry+(p/4)%4,dd-2+p/16),rgb(.45f*(.8f+.3f*rnd(p,s,i)),.20f*(.8f+.3f*rnd(p,s,i)),.19f));}}
    continue;}
   for(int u=u0-2;u<u0+rw+2;u++)for(int y=ry-2;y<ry+rh+2;y++)for(int d=0;d<rd+2;d++){
      int in=u>=u0&&u<u0+rw&&y>=ry&&y<ry+rh&&d<rd;float q=.95f+.10f*rnd(u,y,d+rt*77);
      if(in){set(P(u,y,d),0);continue;}
      float r=WL[rt][0],g=WL[rt][1],b=WL[rt][2];
      if(y<ry){if(rt==1){float m=((u/4+d/4)%2)?.72f:.95f;r*=m;g*=m;b*=m;}else if(rt==5){r=.84f;g=.76f;b=.55f;}else{if(rt==4){r=.42f;g=.28f;b=.17f;}r*=.72f;g*=.72f;b*=.72f;if((d%3)==0)q*=.82f;}}
      else if(rt==1){int m=((y/3)%2)*4;if((y%3)==0||((u+m)%8)==0)q*=.76f;} else if(rt==4){if(y<ry+4){r=.42f;g=.28f;b=.17f;}} else if(rt==5){int m=((y/2)%2)*3;if((y%2)==0)q*=.93f;if(((u+m)%6)==0)q*=.88f;} else if((y%4)==0||((u+(y/4)*7)%16)==0)q*=.80f;
      if(d==0&&(u<u0||u>=u0+rw||y>=ry+rh||y<ry)){r=.31f;g=.21f;b=.13f;}
      set(P(u,y,d),rgb(r*q,g*q,b*q));}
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
  // ---- block light: flood from the real light map and from what glows ----
  {typedef struct{int16_t x,y,z;float l;}Q;size_t cap=60000000;Q*q=malloc(sizeof(Q)*cap);size_t qh=0,qt=0;
   for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x;int y=top[i];if(L[i]>3&&K[i]!=4&&y<HH-1){float v=K[i]==1?L[i]*.72f:L[i];if(v>BL[I(x,y,z)]){BL[I(x,y,z)]=v;q[qt++]=(Q){x,y,z,v};}}
     for(int yy=0;yy<top[i];yy++){int e=E[I(x,yy,z)];if((e&&e<4)||(e>=6&&light))for(int k=0;k<6;k++){int X=x+(k==0)-(k==1),Y=yy+(k==2)-(k==3),Z=z+(k==4)-(k==5);if(X<EX-6||Y<0||Z<0||X>=W||Z>=D||Y>=HH||V[I(X,Y,Z)])continue;float v=e>=6?10:e==3?(yy>62-YB?16:30):9;if(v>BL[I(X,Y,Z)]){BL[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}}
   while(qh<qt&&qt<cap-8){Q p=q[qh++];if(p.l<BL[I(p.x,p.y,p.z)]-.01f)continue;for(int k=0;k<6;k++){int X=p.x+(k==0)-(k==1),Y=p.y+(k==2)-(k==3),Z=p.z+(k==4)-(k==5);if(X<EX-6||Y<0||Z<0||X>=W||Z>=D||Y>=HH||V[I(X,Y,Z)])continue;float v=p.l-1.f;if(v>1&&v>BL[I(X,Y,Z)]){BL[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}
   fprintf(stderr,"light cells %zu\n",qt);free(q);}
  {typedef struct{int16_t x,y,z;float l;}Q;size_t cap=60000000;Q*q=malloc(sizeof(Q)*cap);size_t qh=0,qt=0;
   for(int z=0;z<D;z++)for(int x=0;x<W;x++){size_t i=(size_t)z*W+x;
     for(int yy=0;yy<top[i];yy++){int e=E[I(x,yy,z)];if(e==4)for(int k=0;k<6;k++){int X=x+(k==0)-(k==1),Y=yy+(k==2)-(k==3),Z=z+(k==4)-(k==5);if(X<EX||Y<0||Z<0||X>=W||Z>=D||Y>=HH||V[I(X,Y,Z)])continue;float v=20;if(v>BP[I(X,Y,Z)]){BP[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}}
   while(qh<qt&&qt<cap-8){Q p=q[qh++];if(p.l<BP[I(p.x,p.y,p.z)]-.01f)continue;for(int k=0;k<6;k++){int X=p.x+(k==0)-(k==1),Y=p.y+(k==2)-(k==3),Z=p.z+(k==4)-(k==5);if(X<EX||Y<0||Z<0||X>=W||Z>=D||Y>=HH||V[I(X,Y,Z)])continue;float v=p.l-1.f;if(v>1&&v>BP[I(X,Y,Z)]){BP[I(X,Y,Z)]=v;q[qt++]=(Q){X,Y,Z,v};}}}
   free(q);}
  // ---- camera: forward f, right r, up u. yaw 45 looks to the north-east from the south-west ----
  float fx=sinf(yaw)*cosf(pit),fy=-sinf(pit),fz=-cosf(yaw)*cosf(pit);
  float rx=cosf(yaw),rz=sinf(yaw);float ux=sinf(yaw)*sinf(pit),uy=cosf(pit),uz=-cosf(yaw)*sinf(pit);
  float sx=-.62f,sy=.66f,sz=.18f;if(light==1){sx=-.80f;sy=.34f;sz=.42f;}if(light==2){sx=-.50f;sy=.80f;sz=.30f;}float sl=sqrtf(sx*sx+sy*sy+sz*sz);sx/=sl;sy/=sl;sz/=sl;
  float ccx=(W+EX)/2.f,ccy=62-YB,ccz=D/2.f; uint8_t*O=malloc((size_t)w*h*4);
  // sun and sky for each light, and how much the lamps count for out in the open
  static const float SUNC[3][3]={{1.31f,1.20f,1.02f},{1.62f,.94f,.50f},{.13f,.17f,.28f}},SKYC[3][3]={{.52f,.60f,.74f},{.42f,.40f,.55f},{.155f,.20f,.35f}};static const float LAMP[3]={.40f,.85f,1.25f};
  const float*sunc=SUNC[light],*skyc=SKYC[light];
  static float ao[14][3];int na=14;for(int i=0;i<na;i++){float t=(i+.5f)/na,p=i*2.399963f,r=sqrtf(t);ao[i][0]=r*cosf(p);ao[i][1]=r*sinf(p);ao[i][2]=sqrtf(1-t);}
  #pragma omp parallel for schedule(dynamic,4)
  for(int py=0;py<h;py++)for(int px=0;px<w;px++){float R=0,Gc=0,Bc=0,A=0;
    for(int s=0;s<ss*ss;s++){float qx=((px+(s%ss+.5f)/ss)-w/2.f)/ppb-ox,qy=-(((py+(s/ss+.5f)/ss)-h/2.f)/ppb-oy);
      float X=ccx+rx*qx+ux*qy-fx*1200,Y=ccy+uy*qy-fy*1200,Z=ccz+rz*qx+uz*qy-fz*1200;
      // box
      float t0=0,t1=1e9;float o[3]={X,Y,Z},d[3]={fx,fy,fz},hi[3]={W,HH,D};int ax=0,ok=1;
      for(int k=0;k<3;k++){float i0=(0-o[k])/d[k],i1=(hi[k]-o[k])/d[k];if(i0>i1){float t=i0;i0=i1;i1=t;}if(i0>t0){t0=i0;ax=k;}if(i1<t1)t1=i1;}
      if(t0>=t1)continue; t0+=1e-3f;
      int ip[3],st[3];float tm[3],td[3];for(int k=0;k<3;k++){float p=o[k]+d[k]*t0;ip[k]=(int)floorf(p);if(ip[k]<0)ip[k]=0;if(ip[k]>=hi[k])ip[k]=hi[k]-1;st[k]=d[k]>0?1:-1;td[k]=fabsf(1/d[k]);tm[k]=((ip[k]+(d[k]>0))-o[k])/d[k];}
      uint32_t v=0;float t=t0;
      while(ok){ if(ip[1]<top[(size_t)ip[2]*W+ip[0]]&&(v=V[I(ip[0],ip[1],ip[2])]))break;
        ax=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[ax];ip[ax]+=st[ax];tm[ax]+=td[ax];if(ip[ax]<0||ip[ax]>=hi[ax])ok=0;}
      if(!ok)continue;
      float nn[3]={0,0,0};nn[ax]=-st[ax];float hp[3]={o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t};
      float cr=(v&255)/255.f,cg=((v>>8)&255)/255.f,cb=((v>>16)&255)/255.f;int em=E[I(ip[0],ip[1],ip[2])];
      float b0[3]={hp[0]+nn[0]*.01f,hp[1]+nn[1]*.01f,hp[2]+nn[2]*.01f};
      // sun
      float nl=nn[0]*sx+nn[1]*sy+nn[2]*sz,sh=0;if(nl>0){sh=1;float dd[3]={sx,sy,sz};int q[3],s2[3];float m2[3],d2[3];for(int k=0;k<3;k++){q[k]=(int)floorf(b0[k]);s2[k]=dd[k]>0?1:-1;d2[k]=fabsf(1/(dd[k]==0?1e-6f:dd[k]));m2[k]=((q[k]+(dd[k]>0))-b0[k])/(dd[k]==0?1e-6f:dd[k]);}
        for(int g=0;g<420;g++){int k=m2[0]<m2[1]?(m2[0]<m2[2]?0:2):(m2[1]<m2[2]?1:2);q[k]+=s2[k];m2[k]+=d2[k];if(q[0]<0||q[2]<0||q[0]>=W||q[2]>=D||q[1]>=HH||q[1]<0)break;if(q[1]<top[(size_t)q[2]*W+q[0]]&&V[I(q[0],q[1],q[2])]){sh=0;break;}}}
      // ambient
      float occ=0;{float tx[3],ty[3];if(ax==1){tx[0]=1;tx[1]=0;tx[2]=0;ty[0]=0;ty[1]=0;ty[2]=1;}else if(ax==0){tx[0]=0;tx[1]=1;tx[2]=0;ty[0]=0;ty[1]=0;ty[2]=1;}else{tx[0]=1;tx[1]=0;tx[2]=0;ty[0]=0;ty[1]=1;ty[2]=0;}
        for(int i=0;i<na;i++){float dd[3];for(int k=0;k<3;k++)dd[k]=nn[k]*ao[i][2]+tx[k]*ao[i][0]+ty[k]*ao[i][1];float len=0;int hit=0;for(float g=.6f;g<15;g*=1.38f){int x=floorf(b0[0]+dd[0]*g),y=floorf(b0[1]+dd[1]*g),z=floorf(b0[2]+dd[2]*g);if(x<0||z<0||x>=W||z>=D||y>=HH)break;if(y<0){break;}if(y<top[(size_t)z*W+x]&&V[I(x,y,z)]){hit=1;len=g;break;}}if(hit)occ+=1-len/19;}occ=1-occ/na*.95f;}
      // block light, smoothed
      float bl=0;{float gx=b0[0]+nn[0]*.5f-.5f,gy=b0[1]+nn[1]*.5f-.5f,gz=b0[2]+nn[2]*.5f-.5f;int x=floorf(gx),y=floorf(gy),z=floorf(gz);float u=gx-x,vv=gy-y,ww=gz-z,ws=0;for(int i=0;i<8;i++){int xx=x+(i&1),yy=y+(i>>1&1),zz=z+(i>>2);if(xx<0||yy<0||zz<0||xx>=W||yy>=HH||zz>=D)continue;if(V[I(xx,yy,zz)])continue;float k=((i&1)?u:1-u)*((i>>1&1)?vv:1-vv)*((i>>2)?ww:1-ww);bl+=BL[I(xx,yy,zz)]*k;ws+=k;}if(ws>.001f)bl/=ws;bl/=15;if(bl>1.7f)bl=1.7f;}
      float face=ax==1?1.f:(ax==0?.88f:.76f);
      float sk=occ*face,sun=sh*nl;float lr=skyc[0]*sk+sunc[0]*sun,lg=skyc[1]*sk+sunc[1]*sun,lb=skyc[2]*sk+sunc[2]*sun;
      int inr=hp[1]<62-YB&&sh<.5f; // inside the rock the lamps lead by day too
      float bb=bl*bl*(.35f+.65f*bl)*(inr&&light<2?1.05f:LAMP[light])*(.55f+.45f*occ);lr+=bb*1.10f;lg+=bb*.76f;lb+=bb*.40f;
      float bp=0;{int x=ip[0]+(int)nn[0],y=ip[1]+(int)nn[1],z=ip[2]+(int)nn[2];if(x>=0&&y>=0&&z>=0&&x<W&&y<HH&&z<D)bp=BP[I(x,y,z)]/15;}bp=bp*bp*(.55f+.45f*occ);lr+=bp*.62f;lg+=bp*.24f;lb+=bp*1.05f;
      if(em==5){lr=.96f;lg=.93f;lb=.88f;}else if(em==3||em==4){lr=1.12f;lg=1.08f;lb=1.0f;}else if(em>=6){if(em==7&&light==0){lr=lr*.35f+.62f;lg=lg*.35f+.61f;lb=lb*.35f+.58f;}else if(light==2){lr=lg=lb=.97f;}else if(light==1){lr=lr*.6f+.45f;lg=lg*.6f+.40f;lb=lb*.6f+.36f;}}
      else if(em==2){if(light==2){lr=lg=lb=1;cr=1.05f;cg=.80f;cb=.44f;}else if(light==1){cr=cr*.4f+.62f;cg=cg*.4f+.42f;cb=cb*.4f+.18f;}}
      else{ // a grain on each face, seen only close up
        float a0=ax==0?hp[2]:hp[0],a1=ax==1?hp[2]:hp[1];int g0=(int)floorf(a0*4),g1=(int)floorf(a1*4);float gr=.955f+.09f*rnd(g0,g1,ip[0]*3+ip[1]*5+ip[2]*7);cr*=gr;cg*=gr;cb*=gr;}
      float r=cr*lr,g=cg*lg,b=cb*lb; r=r/(1+.16f*r)*1.12f;g=g/(1+.16f*g)*1.12f;b=b/(1+.16f*b)*1.12f;
      R+=r>1?1:r;Gc+=g>1?1:g;Bc+=b>1?1:b;A+=1;}
    uint8_t*p=O+((size_t)py*w+px)*4;if(A>0){p[0]=R/A*255;p[1]=Gc/A*255;p[2]=Bc/A*255;p[3]=A/(ss*ss)*255;}else p[0]=p[1]=p[2]=p[3]=0;}
  FILE*g=fopen(a[5],"wb");fwrite(O,1,(size_t)w*h*4,g);fclose(g);return 0;}
