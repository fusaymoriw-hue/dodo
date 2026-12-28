# v15.78f261 make_ridge_tex.py 出力 … js/jnr1981_tex_ridge.js のもとの絵。/tmp/geo/rr に Copernicus DEM 30m の N33_00_E133.tif・N34_00_E135.tif を置き、tifffile・imagecodecs の入った Python で動かす。 本物の標高（Copernicus DEM 30m）の山を、正面から見た陰影（左右つながる）
import sys,numpy as np,tifffile
from PIL import Image
out=sys.argv[1]
KM=12.5; TILT=0.16
W,HH=1024,512; mpp=KM*1000/W; OV=0.16; nx=int(W*(1+OV)); dd=12.0; ov=60
def slab(tile,lon,lat,dr,km):
    a=tifffile.imread(f'/tmp/geo/rr/{tile}.tif'); la0=int(tile[1:3])+1; lo0=int(tile[8:11]); nd=int(km*1000/dd)
    c=np.cos(np.radians(lat)); X=np.arange(nx)*mpp; D=np.arange(nd)*dd
    Lo=lon+X/111320/c if dr<0 else lon+(X[-1]-X)/111320/c
    La=lat-dr*D/111000; px=(Lo-lo0)*3600; py=(la0-La)*3600
    i=np.clip(py.astype(int),0,3598);j=np.clip(px.astype(int),0,3598);u=(px-j)[None];v=(py-i)[:,None]
    f=lambda i,j:a[np.ix_(i,j)]
    Z=(f(i,j)*(1-u)+f(i,j+1)*u)*(1-v)+(f(i+1,j)*(1-u)+f(i+1,j+1)*u)*v
    for _ in range(2):
        Z[1:-1]=(Z[:-2]+Z[1:-1]*2+Z[2:])/4; Z[:,1:-1]=(Z[:,:-2]+Z[:,1:-1]*2+Z[:,2:])/4
    n=nx-W; w=np.linspace(0,1,n); w=w*w*(3-2*w); Z[:,:n]=Z[:,:n]*w+Z[:,W:]*(1-w); return Z[:,:W]
Z=None
for t,off in [(('N33_00_E133',133.20,33.92,1,9.0),0),(('N34_00_E135',135.70,34.22,1,9.0),900),(('N33_00_E133',133.62,33.99,1,10.0),1000),(('N34_00_E135',135.70,34.10,1,9.0),900)]:
    q=slab(*t); q=q-q[:40].mean()
    if Z is None: Z=q
    else:
        q=q+Z[-ov:].mean()-q[:ov].mean()+0; w=np.linspace(0,1,ov)[:,None]; Z=np.vstack([Z[:-ov],Z[-ov:]*(1-w)+q[:ov]*w,q[ov:]])
nd=len(Z); D=np.arange(nd)*dd; Z=Z+TILT*D[:,None]
# 谷の影：まわりより低い所を暗く
def blur(Q,r):
    P=np.pad(Q,((r,r),(0,0)),'edge');c0=np.cumsum(np.vstack([np.zeros((1,Q.shape[1])),P]),0);Q1=(c0[2*r+1:]-c0[:-2*r-1])/(2*r+1)
    P=np.concatenate([Q1[:,-r:],Q1,Q1[:,:r]],1);c1=np.cumsum(np.hstack([np.zeros((Q.shape[0],1)),P]),1);return (c1[:,2*r+1:]-c1[:,:-2*r-1])/(2*r+1)
L=np.array([-0.62,-0.42,0.66])/1.0 # x,奥,上：左手前の上から
def shade(Q):
    gx=(np.roll(Q,-1,1)-np.roll(Q,1,1))/(2*mpp); gd=np.gradient(Q,dd,axis=0)-TILT*0.8
    return (-gx*L[0]-gd*L[1]+L[2])/np.sqrt(gx**2+gd**2+1)/np.linalg.norm(L)-0.62
B1=blur(blur(Z,6),6); B2=blur(blur(Z,18),18)
cv=np.clip((B1-blur(blur(Z,30),30))/120,-1,1)
# 大きな尾根を強く、細かいひだは弱く（細かいひだがそろうと、布のしわや粘土に見えた）
val=shade(B2)*1.0+shade(B1)*0.8+shade(Z)*0.6+cv*0.3
O=np.full((HH,W),np.nan);M=np.zeros((HH,W));H=(np.arange(HH)+0.5)*mpp; Z=Z-420; mx=np.zeros(W); last=np.zeros(W); mist=np.zeros(W); base=np.zeros(W)
prev=Z[0]*0-500
for i in range(nd):
    z=Z[i]; vis=z>mx
    jump=np.where(vis,D[i]-last,0); nw=vis&(jump>150)
    mist=np.where(nw,np.minimum(1,jump/2500),mist); base=np.where(nw,mx,base)
    r0=np.ceil(mx/mpp-0.5); r1=np.ceil(z/mpp-0.5)
    for q in range(int(max(0,(r1-r0)[vis].max() if vis.any() else 0))):
        y=r0+q; m=vis&(y<r1)&(y>=0)&(y<HH); xi=np.nonzero(m)[0]; yi=y[m].astype(int)
        O[yi,xi]=val[i,m]; M[yi,xi]=0.55*mist[m]*np.exp(-np.maximum(0,H[yi]-base[m])/170)
    last=np.where(vis,D[i],last); mx=np.maximum(mx,z)
print('埋まり',np.isfinite(O).mean(),'高さ最小',mx.min()/mpp)
for x in range(W):
    c=O[:,x]; g=np.isfinite(c); O[:,x]=np.interp(np.arange(HH),np.nonzero(g)[0],c[g])
M=blur(np.pad(M,((8,8),(0,0)),'edge'),7)[8:-8]; O=O+M; O[mx.min()/mpp-1<np.arange(HH)]=np.median(O) # 谷のかすみは横にぼかす（列ごとのくしの歯をなくす）
O-=np.median(O); s=np.percentile(np.abs(O),97); O=np.clip(O/s,-1,1)
im=Image.fromarray((128+O[::-1]*127).astype(np.uint8)); im.save(out+'.png')
