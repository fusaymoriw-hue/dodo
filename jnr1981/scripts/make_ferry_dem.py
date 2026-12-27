import os,sys,math,subprocess,json,zlib,base64,heapq
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D='/tmp/ferry_dem/t/'
def tile(z,x,y):
    f=f'{D}{z}_{x}_{y}.png'; e=f+'.none'
    if not os.path.exists(f) and not os.path.exists(e):
        c=subprocess.run(['curl','-s','-A','research-script/1.0','--retry','3','-o',f+'.p','-w','%{http_code}',f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png'],capture_output=True,text=True).stdout
        if c=='200': os.rename(f+'.p',f)
        elif c=='404': open(e,'w').close()
        else: raise SystemExit(f'{c} {z}/{x}/{y}')
    if os.path.exists(e): return np.full((256,256),np.nan,np.float32)
    a=np.asarray(Image.open(f).convert('RGB')).astype(np.int64); v=a[...,0]*65536+a[...,1]*256+a[...,2]
    h=np.where(v<2**23,v*0.01,(v-2**24)*0.01).astype(np.float32); h[v==2**23]=np.nan; return h
def px(lat,lon,z):
    n=256*2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
class Mos:
    def __init__(s,z,la0,la1,lo0,lo1):
        x0,y1=px(la0,lo0,z);x1,y0=px(la1,lo1,z); s.z=z;s.x=int(x0)//256;s.y=int(y0)//256;nx=int(x1)//256-s.x+1;ny=int(y1)//256-s.y+1
        T=[(i,j) for j in range(ny) for i in range(nx)]; print('tiles',z,len(T),flush=True)
        with ThreadPoolExecutor(4) as ex: R=list(ex.map(lambda t:tile(z,s.x+t[0],s.y+t[1]),T))
        s.a=np.full((ny*256,nx*256),np.nan,np.float32)
        for (i,j),r in zip(T,R): s.a[j*256:j*256+256,i*256:i*256+256]=r
def grid(z,o,step,x0,x1,y0,y1):
    # o=(lat,lon) 原点。x=東m, y=北m。セルの平均の高さと、陸の割合
    kx=111320*math.cos(math.radians(o[0]));ky=110950
    la0,la1=o[0]+(y0-step)/ky,o[0]+(y1+step)/ky;lo0,lo1=o[1]+(x0-step)/kx,o[1]+(x1+step)/kx
    m=Mos(z,la0,la1,lo0,lo1);nx=int((x1-x0)/step)+1;ny=int((y1-y0)/step)+1
    K=4;H=np.zeros((ny,nx));L=np.zeros((ny,nx));top=np.zeros((ny,nx))
    for a in range(K):
        for b in range(K):
            X=x0+np.arange(nx)*step+((a+.5)/K-.5)*step;Y=y0+np.arange(ny)*step+((b+.5)/K-.5)*step
            lon=o[1]+X/kx;lat=np.radians(o[0]+Y/ky);n=256*2**z
            ix=((lon+180)/360*n-m.x*256).astype(int);iy=((1-np.arcsinh(np.tan(lat))/math.pi)/2*n-m.y*256).astype(int)
            h=m.a[np.ix_(iy,ix)];l=~np.isnan(h);H+=np.where(l,h,0);L+=l;top=np.maximum(top,np.where(l,h,0))
    avg=np.where(L>0,H/np.maximum(L,1),0); h=np.where(L>=K*K/2,np.maximum(1.2,avg*0.75+top*0.25),np.where(L>0,-4+8*L/(K*K),-6))
    return dict(x0=x0,y0=y0,step=step,nx=nx,ny=ny,h=h)
def enc(g):
    h=g['h'];q=np.where(h>0,np.clip(np.round(np.sqrt(np.maximum(h,0)/2200)*254)+1,2,255),np.where(h>-5,1,0)).astype(np.uint8)
    o=bytearray();f=q.ravel().tolist();i=0
    while i<len(f):
        if f[i]: o.append(f[i]);i+=1;continue
        n=1
        while i+n<len(f) and f[i+n]==0 and n<255:n+=1
        o+=bytes([0,n]);i+=n
    return q,base64.b64encode(bytes(o)).decode()
def hat(gs,X,Y): # 点の高さ（細かい格子を先に。ferry_umi.js の heightAt と同じ）
    out=np.full(X.shape,np.nan)
    for g in sorted(gs,key=lambda g:g['step']):
        u=(X-g['x0'])/g['step'];v=(Y-g['y0'])/g['step'];ok=np.isnan(out)&(u>=0)&(v>=0)&(u<=g['nx']-1)&(v<=g['ny']-1)
        i=np.clip(np.floor(u),0,g['nx']-2).astype(int);j=np.clip(np.floor(v),0,g['ny']-2).astype(int);a=u-i;b=v-j;h=np.where(g['h']>-5,g['h'],-6)
        r=(h[j,i]*(1-a)+h[j,i+1]*a)*(1-b)+(h[j+1,i]*(1-a)+h[j+1,i+1]*a)*b
        out=np.where(ok,r,out)
    return np.where(np.isnan(out),-6,out)
def path(gs,pA,pB,clear,st,half):
    m=6000;x0,x1=min(pA[0],pB[0])-m*1.2,max(pA[0],pB[0])+m*1.2;y0,y1=min(pA[1],pB[1])-m*.3,max(pA[1],pB[1])+m*.3
    xs=np.arange(x0,x1,st);ys=np.arange(y0,y1,st);X,Y=np.meshgrid(xs,ys);sea=hat(gs,X,Y)<-0.5;ny,nx=sea.shape
    d=np.where(sea,1e9,0.)
    for _ in range(int(clear/st)+2):
        p=np.pad(d,1,mode='edge');d=np.minimum.reduce([d,p[:-2,1:-1]+1,p[2:,1:-1]+1,p[1:-1,:-2]+1,p[1:-1,2:]+1,p[:-2,:-2]+1.41,p[2:,2:]+1.41,p[:-2,2:]+1.41,p[2:,:-2]+1.41])
    d*=st
    def snap(P):
        ii,jj=np.where((d>=half).T);k=np.argmin((xs[ii]-P[0])**2+(ys[jj]-P[1])**2);return int(ii[k]),int(jj[k])
    a,b=snap(pA),snap(pB);pq=[(0,a)];G={a:0};P={}
    while pq:
        c,u=heapq.heappop(pq)
        if u==b: break
        if c>G[u]: continue
        for i in (-2,-1,0,1,2):
            for j in (-2,-1,0,1,2):
                if (i==0 and j==0) or (abs(i)!=1 and abs(j)!=1): continue
                v=(u[0]+i,u[1]+j)
                if not(0<=v[0]<nx and 0<=v[1]<ny): continue
                q=d[v[1],v[0]]
                if q<half*0.8: continue
                w=c+math.hypot(i,j)*(1+5*max(0,1-q/clear)**2)
                if w<G.get(v,1e18): G[v]=w;P[v]=u;heapq.heappush(pq,(w,v))
    r=[b]
    while r[-1]!=a: r.append(P[r[-1]])
    pts=np.array([(xs[i],ys[j]) for i,j in r[::-1]],float);seg=np.hypot(*np.diff(pts,axis=0).T);s=np.r_[0,np.cumsum(seg)];n=max(30,int(s[-1]/max(40,st)));t=np.linspace(0,s[-1],n);q=np.c_[np.interp(t,s,pts[:,0]),np.interp(t,s,pts[:,1])]
    D=lambda q:np.array([d[int(np.clip(round((y-y0)/st),0,ny-1)),int(np.clip(round((x-x0)/st),0,nx-1))] for x,y in q])
    for _ in range(int((clear/max(40,st))**2*6)): # なめらかに。ただし岸に近づきすぎる点は動かさない
        z=q.copy();z[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4;ok=D(z)>=half;q=np.where(ok[:,None],z,q)
    tt=np.linspace(0,1,3000);L=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];f=np.c_[np.interp(tt*L[-1],L,q[:,0]),np.interp(tt*L[-1],L,q[:,1])];v=D(f);k=int(v.argmin());print('  いちばん岸に近い所',round(v.min()),'m',f[k].round(),round(k/3000*L[-1]),'m目');k=max(1,int(len(q)//(L[-1]/max(60,st*1.6))));e=np.r_[np.arange(0,len(q)-1,k),len(q)-1];return q[e],float(L[-1])
R={}
def xy(o,la,lo): return ((lo-o[1])*111320*math.cos(math.radians(o[0])),(la-o[0])*110950)
def route(key,o,A,B,grids,st,clear,half):
    gs=[grid(*([z,o]+list(r))) for z,*r in grids];pA,pB=xy(o,*A),xy(o,*B)
    p,L=path(gs,pA,pB,clear,st,half);print(key,'path km',round(L/1000,1),len(p),'snap A',round(math.hypot(*(p[0]-pA))),'B',round(math.hypot(*(p[-1]-pB))))
    out=[]
    for g in gs:
        q,b=enc(g);print('  grid',g['nx'],g['ny'],'KB',len(b)//1024,'max',round(g['h'].max()));out.append([g['x0'],g['y0'],g['step'],g['nx'],g['ny'],b])
    R[key]=dict(p=[[round(float(v)) for v in a] for a in p],g=out,o=o)
o=(34.42,134.0)
route('宇野|高松',o,(34.4905,133.9565),(34.3545,134.0480),[(10,250,-36000,36000,-36000,34000),(12,80,-12000,12800,-11200,10400)],60,500,75)
o=(34.06,132.70)
route('仁方|堀江',o,(34.2140,132.6560),(33.9080,132.7470),[(10,300,-39000,45000,-51000,42000),(11,120,-13800,14400,-20400,20400),(13,50,-9000,-1000,11000,20400)],60,450,60)
o=(34.3065,132.312)
route('宮島口|宮島',o,(34.3095,132.3050),(34.3030,132.3205),[(11,200,-24000,24000,-24000,20000),(13,40,-5200,6000,-6000,4400)],30,120,35)
o=(41.30,140.75)
route('青森|函館',o,(40.8330,140.7370),(41.7730,140.7205),[(9,400,-60000,60000,-86000,90000),(12,100,-9000,9000,-57600,-46000),(12,100,-9000,9000,46000,58000)],80,1200,110)
J=json.dumps(R,ensure_ascii=False,separators=(',',':'))
open('/home/user/dodo/jnr1981/js/ferry_dem.js','w',encoding='utf8').write("// 連絡船の航路のまわりの本物の地形（v15.78f224）。国土地理院「標高タイル（DEM10B）」を80〜400mの格子に加工（今の地形。1981年より後の埋め立てもふくむ）。\n// p＝航路の折れ線（海の深い所を通るように計算で引いた線。本物の航路の記録ではない）、g＝[x0,y0,間かく,列,行,高さ]。高さは 0＝海のつづき（次の1字が数）・1＝岸のきわ・2〜255＝((q-1)/254)^2*2200m\nwindow.JNR_FERRY_DEM="+J+";\n")
print('KB',len(J)//1024)
