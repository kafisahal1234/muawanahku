# hilang.py src.json jk [bagian..]: kalimat matan yang ada di edisi JK tetapi tidak ada di src
import re,sys,difflib,json
src=json.load(open(sys.argv[1]));t=open(sys.argv[2]).read()
def W(t): return re.findall('[\u0621-\u064A]+',re.sub(r'PageV\d+P\d+|ms\d+|@Q[BE]@','',t))
def n(w): return re.sub('[أإآ]','ا',w).replace('ى','ي').replace('ة','ه')
t=re.sub(r'\+ (?:حديث|وحديث|أثر)[^+#]*[+#]',' ',t)
j=W(t);jn=[n(x) for x in j];idx={}
for i in range(len(jn)-5): idx.setdefault(tuple(jn[i:i+6]),[]).append(i)
last=0
for k,s in src.items():
    if len(sys.argv)>3 and k not in sys.argv[3:]: continue
    f=W(s);fn=[n(x) for x in f];pos=0;prev=None;C=400
    # jangkar unik
    A=[(i,idx[tuple(fn[i:i+6])][0]) for i in range(len(fn)-5) if len(idx.get(tuple(fn[i:i+6]),[]))==1]
    if not A: print(k,"tanpa jangkar");continue
    med=sorted(b-a for a,b in A)[len(A)//2]
    A=[(a,b) for a,b in A if abs(b-a-med)<900]
    p=None
    for a,b in A:
        if p:
            da,db=a-p[0],b-p[1]
            if db-da>=5:
                print(f"{k} +{db-da}: …{' '.join(f[p[0]:p[0]+6])} || J: {' '.join(j[p[1]+6:b][:560])} || src: {' '.join(f[p[0]+6:a][:560])}")
        p=(a,b)
