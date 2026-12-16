# v15.74z12 OpenStreetMap の線路（Overture Maps transportation/segment の parquet、日本を含む7ファイルを /tmp/ov/seg に）→ /tmp/ov/rail_jp.json
#   ファイルの選び方: bbox の統計で日本(122〜146.5E, 24〜46N)にかかるもの。release 2026-11-18.0 では part-00121〜00127。
import pyarrow.parquet as pq, pyarrow.compute as pc, glob, json, sys
from shapely import wkb
out=[];cnt={}
for fn in sorted(glob.glob('/tmp/ov/seg/*.parquet')):
  pf=pq.ParquetFile(fn)
  for r in range(pf.num_row_groups):
    t=pf.read_row_group(r,columns=['subtype','class','rail_flags','geometry','bbox','level_rules'])
    t=t.filter(pc.equal(t['subtype'],'rail'))
    if not t.num_rows: continue
    bb=t['bbox'].combine_chunks()
    xm=pc.struct_field(bb,'xmin');ym=pc.struct_field(bb,'ymin')
    t=t.filter(pc.and_(pc.and_(pc.greater(xm,122),pc.less(xm,146.5)),pc.and_(pc.greater(ym,24),pc.less(ym,46))))
    for row in t.to_pylist():
      c=row['class'];cnt[c]=cnt.get(c,0)+1
      if c not in ('standard_gauge','narrow_gauge','rail',None) and c not in ('funicular',): pass
      fl=row['rail_flags'] or []
      tags=[(f['values'],f['between']) for f in fl if f['values'] and ({'is_tunnel','is_bridge'}&set(f['values']))]
      g=wkb.loads(row['geometry'])
      out.append({'c':c,'f':[[v,b] for v,b in tags],'p':[[round(x,5),round(y,5)] for x,y in g.coords]})
print(cnt,len(out),file=sys.stderr)
json.dump(out,open('/tmp/ov/rail_jp.json','w'))
