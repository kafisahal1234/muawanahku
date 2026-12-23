import re,sys
F=sys.argv[1];a,b=int(sys.argv[2]),int(sys.argv[3])
L=open(F).read().split('\n')[a-1:b]
P=[]
for l in L:
    l=re.sub(r'PageV\d+P\d+|ms\d+','',l)
    if l.startswith('~~') and P: P[-1]+=' '+l[2:].strip()
    elif l.strip(): P.append(l.lstrip('# |').strip())
P=[re.sub(r'\s+',' ',p) for p in P]
print(sum(len(re.findall('[\u0621-\u064A]+',p)) for p in P))
for i,p in enumerate(P): print(i,p)
