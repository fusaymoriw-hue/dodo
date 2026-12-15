import json, sys, os
D=json.load(open(sys.argv[1]))
out={}
for k,(L,cur,bad,stops,names) in D.items():
    if bad and bad*2 >= len(stops)-1: continue  # 半分以上つながらない区間は使わない（駅の位置からの曲がりにまかせる）
    prev=0; parts=[]
    for s,l,a in cur:
        parts.append('%d,%d,%d'%(round((s-prev)/10),round(l/10),round(a*2))); prev=s+l
    out[k]='%d;%s;%s'%(round(L/10),' '.join(str(round(x/10)) for x in stops[1:-1]),';'.join(parts))
js=('// v15.74z 本物の線路の曲がり（1981年の国鉄在来線）。駅ウォークの車窓で使う。\n'
 '// 出典：「国土数値情報（鉄道時系列データ N05-22）」（国土交通省）を加工して作成。\n'
 '// 1区間 "長さ(10m);途中駅までの距離(10m,空白区切り);カーブ1;カーブ2;…" カーブ＝"前のカーブの終わりからの距離(10m),長さ(10m),角度(0.5度、左が＋)"。向きは区間名の左の駅→右の駅。\n'
 'window.JNR_1981_CURVES='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','js','jnr1981_curves.js'),'w').write(js)
print(len(out), len(js.encode()))
