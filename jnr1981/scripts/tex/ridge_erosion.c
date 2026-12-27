// 遠い山の肌の絵のもと：雨水が谷をけずる計算（scripts/tex/make_ridge.py を参照）
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define W 384
#define H 384
#define N (W*H)
static double z[N],A[N];static int rc[N],st[N];static double L[N],kv[N];
static double *zz;int cmp(const void*a,const void*b){double d=z[*(int*)b]-z[*(int*)a];return d>0?1:d<0?-1:0;}
int main(){srand(7);for(int y=0;y<H;y++)for(int x=0;x<W;x++)z[y*W+x]=y*0.02+rand()/(double)RAND_MAX*2;
 for(int i=0;i<N;i++)st[i]=i;
 // 岩のかたさのむら（谷の間かくをふぞろいにする）
 static double gr[9][8];for(int j=0;j<9;j++)for(int i=0;i<8;i++)gr[j][i]=rand()/(double)RAND_MAX-0.5;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){double u=x/48.0,v=y/48.0;int a=(int)u,b=(int)v;u-=a;v-=b;u=u*u*(3-2*u);v=v*v*(3-2*v);kv[y*W+x]=exp(1.3*((gr[b][a]*(1-u)+gr[b][(a+1)%8]*u)*(1-v)+(gr[b+1][a]*(1-u)+gr[b+1][(a+1)%8]*u)*v));}
 double K=0.010,m=0.45,dt=1.0,U=0.55;
 for(int it=0;it<700;it++){
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;rc[i]=i;L[i]=1;double best=0;if(y==0)continue;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;int yy=y+dy;if(yy<0||yy>=H)continue;int j=yy*W+(x+dx+W)%W;double l=dx&&dy?1.41421:1,s=(z[i]-z[j])/l;if(s>best){best=s;rc[i]=j;L[i]=l;}}}
  for(int i=0;i<N;i++){A[i]=1;} qsort(st,N,sizeof(int),cmp);
  for(int k=0;k<N;k++){int i=st[k];if(rc[i]!=i)A[rc[i]]+=A[i];}
  for(int k=N-1;k>=0;k--){int i=st[k];int y=i/W;if(y==0){z[i]=0;continue;}z[i]+=U*dt;if(rc[i]!=i){double f=kv[i]*K*dt*pow(A[i],m)/L[i]*6;z[i]=(z[i]+f*z[rc[i]])/(1+f);}}
  // hillslope diffusion
  for(int q=0;q<2;q++){static double t[N];for(int y=1;y<H-1;y++)for(int x=0;x<W;x++){int i=y*W+x;t[i]=z[i]+0.12*(z[y*W+(x+1)%W]+z[y*W+(x+W-1)%W]+z[i+W]+z[i-W]-4*z[i]);}for(int y=1;y<H-1;y++)for(int x=0;x<W;x++)z[y*W+x]=t[y*W+x];}
 }
 for(int i=0;i<N;i++){float f=z[i];fwrite(&f,4,1,stdout);} }
