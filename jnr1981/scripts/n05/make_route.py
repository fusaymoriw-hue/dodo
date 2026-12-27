# 駅間ごとの本当の道すじ（枝線への寄り道をのぞく）と、駅の位置 → js/jnr1981_route.js
# 使い方: python3 make_route.py paths.json   （paths.json = make_curves.py が出す、駅間ごとの線路の折れ線）
# 1区間 [道すじの長さ(10m), [駅番号,位置(10m),…], 元の折れ線の使う所 [[始め,終わり],…](10m、道すじが元と同じなら 0), 元の折れ線の長さ, 枝線の駅もふくむ並び [駅番号,位置,…]（なければ 0）]
import json,math,heapq,os,sys
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
s=open(ROOT+'/js/jnr1981_all_stations.js').read(); A=json.loads(s[s.index('{'):s.rindex('}')+1]); P=json.load(open(sys.argv[1]))
KEEP={'大畑','御岳堂'}          # スイッチバックなどで線から少しはなれるが、本線の駅
BRANCH={'利府'}                 # 線の近くにあるが、枝線の駅
BRANCH_AT={'諫早|長崎':{'本川内','長与','道ノ尾'}}   # 長与まわりの旧線（折れ線が新線とまざっている）
# 元の折れ線に線路の形がない所（長崎本線の新線、肥前古賀〜現川〜浦上）は、使う所と駅の位置を手で決める。[この駅の先から, 使う所(10m)…, 駅と新しい位置（その駅からの10m）]
#   現川の手前3.0km、長崎トンネル（6173m）をふくむ7.2km、浦上から先は長崎港への枝線をのぞく
SPLICE={'諫早|長崎':('肥前古賀',[(3371,3671),(3671,4391),(5011,5137),(5137,5159)],[('現川',300),('浦上',1020)])}
norm=lambda x:x.replace('ヶ','ケ')
def D(a,b): return math.hypot((a[0]-b[0])*111.32*math.cos(a[1]*.0174533),(a[1]-b[1])*110.57)
def cum(L):
    c=[0]
    for a,b in zip(L,L[1:]): c.append(c[-1]+D(a,b))
    return c
def proj(q,L,c):
    best=(1e9,0); cs=math.cos(q[1]*.0174533)*111.32
    for j in range(1,len(L)):
        ax=(L[j-1][0]-q[0])*cs;ay=(L[j-1][1]-q[1])*110.57;bx=(L[j][0]-q[0])*cs;by=(L[j][1]-q[1])*110.57;dx=bx-ax;dy=by-ay;dd=dx*dx+dy*dy
        u=max(0,min(1,-(ax*dx+ay*dy)/dd)) if dd else 0; d=math.hypot(ax+dx*u,ay+dy*u)
        if d<best[0]-1e-3: best=(d,c[j-1]+(c[j]-c[j-1])*u)
    return best
out={}; off=[]
for k,seq in A['edgeSeq'].items():
    L=P.get(k)
    if not L or len(L)<2: continue
    u0,v0=k.split('|'); c=cum(L); T=c[-1]; V=[tuple(round(x,5) for x in p) for p in L]; G={}
    if T<0.05: continue
    for i in range(1,len(V)):
        if V[i]!=V[i-1]: w=c[i]-c[i-1]; G.setdefault(V[i-1],[]).append((V[i],w,i-1,i)); G.setdefault(V[i],[]).append((V[i-1],w,i,i-1))
    src,dst=V[0],V[-1]; dist={src:0}; prev={}; h=[(0,src)]
    while h:
        d,u=heapq.heappop(h)
        if d>dist[u]: continue
        if u==dst: break
        for v,w,i,j in G.get(u,[]):
            if d+w<dist.get(v,1e9)-1e-9: dist[v]=d+w; prev[v]=(u,i,j); heapq.heappush(h,(d+w,v))
    R=[]; u=dst
    while u!=src: p=prev[u]; R.append((p[1],p[2])); u=p[0]
    R.reverse()
    if not R or dist[dst]>T-0.3: R=[(i,i+1) for i in range(len(L)-1)]
    runs=[]
    for i,j in R:
        if runs and runs[-1][1]==i and (runs[-1][2]==j-i): runs[-1][1]=j
        else: runs.append([i,j,j-i])
    TL=[L[R[0][0]]]+[L[j] for i,j in R]; tc=cum(TL); TT=tc[-1]
    on=[];full=[];br=False
    for p,i in seq:
        r=A['all'][i]; hub=r[5]==-1
        if hub and r[4] in (u0,v0): continue
        d,t=proj((r[2],r[1]),TL,tc); df,tf=proj((r[2],r[1]),L,c)
        if (d>0.5 and r[0] not in KEEP) or r[0] in BRANCH or r[0] in BRANCH_AT.get(k,()):
            if hub: continue
            br=True; off.append((k,r[0],round(d,1))); full.append((tf,i)); continue
        on.append((t,i)); full.append((tf,i))
    on=[(t,i) for i,t in {i:t for t,i in on}.items()]; full=[(t,i) for i,t in {i:t for t,i in full}.items()]; on.sort(); full.sort(); f=lambda a:[x for t,i in a for x in (i,round(t*100))]
    same=len(runs)==1 and runs[0][0]==0 and runs[0][1]==len(L)-1
    # ヶとケのちがいだけで2回出る駅（櫛ケ浜・茅ケ崎・鰺ケ沢）は1回に。枝線もふくむ並びには残す
    nm=lambda i:norm(A['all'][i][0]); keep=[]
    for t,i in on:
        if any(nm(i)==norm(h) and e<0.3 for h,e in ((u0,t),(v0,TT-t))): br=True; continue
        if keep and nm(keep[-1][1])==nm(i) and t-keep[-1][0]<0.3: br=True; keep[-1]=max(keep[-1],(t,i),key=lambda q:'ケ' in A['all'][q[1]][0]); continue
        keep.append((t,i))
    on=keep
    if k in SPLICE:
        a0,mid,sts=SPLICE[k]; id={A['all'][i][0]:i for t,i in on}; ta=dict((i,t) for t,i in on)[id[a0]]; fa=dict((i,t) for t,i in full)[id[a0]]
        rr=[];x=0
        for a,b,_ in runs:
            l=abs(c[b]-c[a])
            if x+l<ta-1e-6: rr.append([round(c[a]*100),round(c[b]*100)]); x+=l
            else: rr.append([round(c[a]*100),round((c[a]+(ta-x)*(1 if b>a else -1))*100)]); break
        rr+=[list(q) for q in mid]; f0=sum(abs(b-a) for a,b in rr)
        on=[(t,i) for t,i in on if t<=ta]+[(ta+d/100,id[n]) for n,d in sts]
        out[k]=[f0,f(on),rr,round(T*100),f(full)]; continue
    out[k]=[round(TT*100),f(on),0 if same else [[round(c[a]*100),round(c[b]*100)] for a,b,_ in runs],round(T*100),f(full) if br else 0]
js='// v15.78f159 駅間ごとの本当の道すじと駅の位置（scripts/n05/make_route.py）。出典：「国土数値情報（鉄道時系列データ N05）」（国土交通省）を加工して作成\nwindow.JNR_1981_ROUTE='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open(ROOT+'/js/jnr1981_route.js','w').write(js); print(len(out),len(js.encode()),sum(1 for v in out.values() if v[2]),'寄り道あり'); print(' '.join(f'{k}:{n}({d})' for k,n,d in off))
