# yomi.tsv（番号 駅名 よみ 郡市）→ js/jnr1981_yomi.js
# よみ: OpenStreetMap（© OpenStreetMap contributors、Overture Maps 2026-12-16 版）の ja-Hira・英字と、IPADIC・UniDic の読みをつき合わせ、残りは fix.txt
# 郡市: 国土数値情報 行政区域 N03 の1980年10月1日
import os
D=os.path.dirname(os.path.abspath(__file__));R=[l.rstrip('\n').split('\t') for l in open(D+'/yomi.tsv',encoding='utf-8')]
G=[];X={};I=[]
for r in R:
    if r[3] not in X: X[r[3]]=len(G);G.append(r[3])
    I.append(X[r[3]])
b='0123456789abcdefghijklmnopqrstuvwxyz'
s=''.join(b[i//36]+b[i%36] for i in I);assert len(G)<1296
open(D+'/../../js/jnr1981_yomi.js','w',encoding='utf-8').write('// 駅の読みと1980年の郡・市。scripts/yomi/make_yomi.py が作る（よみ: © OpenStreetMap contributors ほか、郡市: 国土数値情報 N03）\nwindow.JNR_1981_YOMI = { k: \''+'|'.join(r[2] for r in R)+'\', g: \''+'|'.join(G)+'\', i: \''+s+'\' };\n');print(len(R),len(G))
