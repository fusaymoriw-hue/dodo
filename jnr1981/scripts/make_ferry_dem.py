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
def path(g,A,B,clear):
    h=g['h'];st=g['step'];sea=h<=0;ny,nx=h.shape
    d=np.where(sea,99.,0.)
    for _ in range(int(clear/st)+2):
        p=np.pad(d,1,mode='edge');d=np.minimum.reduce([d,p[:-2,1:-1]+1,p[2:,1:-1]+1,p[1:-1,:-2]+1,p[1:-1,2:]+1,p[:-2,:-2]+1.41,p[2:,2:]+1.41,p[:-2,2:]+1.41,p[2:,:-2]+1.41])
    d*=st
    def snap(P):
        ix=round((P[0]-g['x0'])/st);iy=round((P[1]-g['y0'])/st);best=None
        lim=int(2500/st)+1
        for j in range(max(0,iy-lim),min(ny,iy+lim+1)):
            for i in range(max(0,ix-lim),min(nx,ix+lim+1)):
                if sea[j,i] and d[j,i]>=st*1.0:
                    r=math.hypot(i-ix,j-iy)
                    if best is None or r<best[0]: best=(r,i,j)
        return best[1:]
    a,b=snap(A),snap(B);pq=[(0,a)];G={a:0};P={}
    while pq:
        c,u=heapq.heappop(pq)
        if u==b: break
        if c>G[u]: continue
        for i in (-2,-1,0,1,2):
            for j in (-2,-1,0,1,2):
                if (i==0 and j==0) or (abs(i)!=1 and abs(j)!=1): continue
                v=(u[0]+i,u[1]+j)
                if not(0<=v[0]<nx and 0<=v[1]<ny) or not sea[v[1],v[0]]: continue
                e=math.hypot(i,j)*(1+5*max(0,1-d[v[1],v[0]]/clear)**2+ (3 if d[v[1],v[0]]<st else 0));w=c+e
                if w<G.get(v,1e18): G[v]=w;P[v]=u;heapq.heappush(pq,(w,v))
    r=[b]
    while r[-1]!=a: r.append(P[r[-1]])
    pts=np.array([(g['x0']+i*st,g['y0']+j*st) for i,j in r[::-1]],float)
    # なめらかに
    seg=np.hypot(*np.diff(pts,axis=0).T);s=np.r_[0,np.cumsum(seg)];n=max(24,int(s[-1]/ (clear*0.9)));t=np.linspace(0,s[-1],n);q=np.c_[np.interp(t,s,pts[:,0]),np.interp(t,s,pts[:,1])]
    for _ in range(12): q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    return q,float(np.hypot(*np.diff(q,axis=0).T).sum())
R={}
def xy(o,la,lo): return ((lo-o[1])*111320*math.cos(math.radians(o[0])),(la-o[0])*110950)
def route(key,o,A,B,grids,pg,clear):
    gs=[grid(*([z,o]+list(r))) for z,*r in grids];pA,pB=xy(o,*A),xy(o,*B)
    p,L=path(gs[pg],pA,pB,clear);print(key,'path km',round(L/1000,1),len(p),'snap A',round(math.hypot(*(p[0]-pA))),'B',round(math.hypot(*(p[-1]-pB))))
    def fin(P): # いちばん細かい格子で、桟橋にいちばん近い海（岸から1ます）
        c=[g for g in gs if g['x0']<P[0]<g['x0']+g['step']*g['nx'] and g['y0']<P[1]<g['y0']+g['step']*g['ny']];g=min(c,key=lambda g:g['step']);st=g['step'];ix=round((P[0]-g['x0'])/st);iy=round((P[1]-g['y0'])/st);B=None
        sea=g['h']<=0
        for j in range(iy-12,iy+13):
            for i in range(ix-12,ix+13):
                if sea[j,i] and sea[j-1:j+2,i-1:i+2].sum()>=(8 if st<100 else 7):
                    r=math.hypot(i-ix,j-iy)
                    if B is None or r<B[0]:B=(r,i,j)
        return (g['x0']+B[1]*st,g['y0']+B[2]*st)
    a,b=fin(pA),fin(pB);n0=math.hypot(*(p[0]-a));n1=math.hypot(*(p[-1]-b));print('  fine ends moved',round(n0),round(n1),'->',round(math.hypot(a[0]-pA[0],a[1]-pA[1])),round(math.hypot(b[0]-pB[0],b[1]-pB[1])))
    if n0>1:p=np.vstack([[a],p[1:] if n0<900 else p])
    if n1>1:p=np.vstack([p[:-1] if n1<900 else p,[b]])
    out=[]
    for g in gs:
        q,b=enc(g);print('  grid',g['nx'],g['ny'],'KB',len(b)//1024,'max',round(g['h'].max()));out.append([g['x0'],g['y0'],g['step'],g['nx'],g['ny'],b])
    R[key]=dict(p=[[round(float(v)) for v in a] for a in p],g=out,o=o)
    g=gs[pg];im=np.where(g['h']>0,np.clip(120+g['h']/3,0,255),30).astype(np.uint8)[::-1];I=Image.fromarray(im).convert('RGB')
    for a in p:
        x=int((a[0]-g['x0'])/g['step']);y=g['ny']-1-int((a[1]-g['y0'])/g['step']);I.putpixel((max(0,min(g['nx']-1,x)),max(0,min(g['ny']-1,y))),(255,60,60))
    I.save(f'/tmp/ferry_dem/{key}.png')
o=(34.42,134.0)
route('宇野|高松',o,(34.4905,133.9565),(34.3545,134.0480),[(10,250,-36000,36000,-36000,34000),(12,80,-12000,12800,-11200,10400)],1,500)
o=(34.06,132.70)
route('仁方|堀江',o,(34.2140,132.6560),(33.9080,132.7470),[(10,300,-39000,45000,-51000,42000),(11,120,-13800,14400,-20400,20400)],1,600)
o=(34.3065,132.312)
route('宮島口|宮島',o,(34.3095,132.3050),(34.3030,132.3205),[(11,200,-24000,24000,-24000,20000),(13,40,-5200,6000,-6000,4400)],1,120)
o=(41.30,140.75)
route('青森|函館',o,(40.8330,140.7370),(41.7730,140.7205),[(9,400,-60000,60000,-86000,90000),(12,100,-9000,9000,-57600,-46000),(12,100,-9000,9000,46000,58000)],0,1500)
J=json.dumps(R,ensure_ascii=False,separators=(',',':'))
open('/home/user/dodo/jnr1981/js/ferry_dem.js','w',encoding='utf8').write("// 連絡船の航路のまわりの本物の地形（v15.78f224）。国土地理院「標高タイル（DEM10B）」を80〜400mの格子に加工（今の地形。1981年より後の埋め立てもふくむ）。\n// p＝航路の折れ線（海の深い所を通るように計算で引いた線。本物の航路の記録ではない）、g＝[x0,y0,間かく,列,行,高さ]。高さは 0＝海のつづき（次の1字が数）・1＝岸のきわ・2〜255＝((q-1)/254)^2*2200m\nwindow.JNR_FERRY_DEM="+J+";\n")
print('KB',len(J)//1024)
