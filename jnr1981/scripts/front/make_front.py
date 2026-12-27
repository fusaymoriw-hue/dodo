# fronts.txt → js/jnr1981_front.js（全駅の番号順に1文字。0〜7＝向きを45度で割った数、.＝分からない）
import os
D=os.path.dirname(os.path.abspath(__file__)); q={}
for l in open(D+'/fronts.txt',encoding='utf-8'):
    if l[0]!='#': i,n,a,s=l.split(); q[int(i)]=int(a)
s=''.join(str(round(q[i]/45)%8) if i in q else '.' for i in range(max(q)+1))
open(D+'/../../js/jnr1981_front.js','w',encoding='utf-8').write('// 駅舎のある向き。scripts/front/make_front.py が作る（もとは scripts/front/fronts.txt）\nwindow.JNR_1981_FRONT = \''+s+'\';\n'); print(len(q))
