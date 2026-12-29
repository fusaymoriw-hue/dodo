import json,math,sys,os,urllib.request,numpy as np,io,time
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
P=json.load(open('/tmp/geo/paths.json')); S=set()
for v in P.values():
    for lon,lat in v[::20]+[v[-1]]:
        for a in (-.45,0,.45):
            for o in (-.55,0,.55): S.add((math.floor(lat+a),math.floor(lon+o)))
S=sorted(S)
def one(k):
    import tifffile
    la,lo=k; out=f'/tmp/cop3/{la}_{lo}.npy'
    if os.path.exists(out): return 'ok'
    n=f'Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM'
    for t in range(4):
        try: b=urllib.request.urlopen(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif',timeout=60).read(); break
        except urllib.error.HTTPError as e:
            if e.code in(403,404): return f'none {la}_{lo}'
            time.sleep(2)
        except Exception as e: time.sleep(2)
    else: return f'FAIL {la}_{lo}'
    a=tifffile.imread(io.BytesIO(b)).astype(np.float32)
    if a.shape!=(3600,3600): return f'SHAPE {la}_{lo} {a.shape}'
    a=a.reshape(1200,3,1200,3); np.save(out+'.tmp.npy',np.stack([np.round(a.max(axis=(1,3))*8),np.round(a.min(axis=(1,3))*8)]).astype(np.int16)); os.rename(out+'.tmp.npy',out); return 'ok'
if __name__=='__main__':
    t=time.time()
    print(len(S))
    with ProcessPoolExecutor(6) as ex: R=list(ex.map(one,S))
    print(sum(r=='ok' for r in R),[r for r in R if r!='ok'],time.time()-t)
