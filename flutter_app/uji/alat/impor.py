import re,glob,os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))
src={os.path.basename(f):open(f).read() for f in glob.glob('lib/*.dart')}
part={}
for f,s in src.items():
    m=re.search(r"^part of '([^']+)'",s,re.M)
    if m: part[f]=m[1]
decl={}
def nm(s):
    o=set()
    for m in re.finditer(r"^(?:abstract |final |sealed |base |interface )*(?:class|enum|mixin|typedef|extension) (\w+)",s,re.M): o.add(m[1])
    for m in re.finditer(r"^(?:late )?(?:const|final|var)\s(.*)",s,re.M):
        for x in re.finditer(r"(\w+) = ",m[1]): o.add(x[1])
    for m in re.finditer(r"^[A-Z\w<>?(),\[\] {}:]+? (\w+)(?:<[^>]*>)?\(",s,re.M):
        if not m[0].startswith((' ','return')): o.add(m[1])
    return {x for x in o if not x.startswith('_')}
for f,s in src.items(): decl.setdefault(part.get(f,f),set()).update(nm(s))
exp=dict()
for f,s in src.items():
    for m in re.finditer(r"^export '([\w.]+)'",s,re.M): exp.setdefault(f,set()).add(m[1])
where={}
for f,ns in decl.items():
    for n in ns: where.setdefault(n,set()).add(f)
def cek(name,s):
    lib=part.get(name,name)
    head=src.get(lib,s) if name in part else s
    vis=set(decl.get(lib,()))
    vis|=nm(s)
    for m in re.finditer(r"^import '(?:package:muawanahqu/)?([\w.]+)'(?: show ([^;]+))?(?: hide ([^;]+))?;",head,re.M):
        n=set(decl.get(m[1],()))
        for e in exp.get(m[1],()): n|=decl.get(e,set())
        if m[2]: n&=set(re.split(r',\s*',m[2].strip()))
        vis|=n
    body=re.sub(r"^(import|part|export) .*$",'',s,flags=re.M)
    body=re.sub(r"//.*",'',body)
    body=re.sub(r"'(?:[^'\\$\n]|\\.)*'","''",body)
    for n in sorted(set(re.findall(r"(?<![.\w$])([A-Z]\w+|[a-z]\w*(?=\())",body))):
        if n!='Function' and name!='data_web.dart' and n in where and n not in vis:
            if n[0].islower() and re.search(r"(?:\w|>|\?|\]) "+n+r"(\(|\b\s*[=;,)])",body): continue
            print(name,'belum diimpor:',n,'dari',where[n])
    # impor lokal tak terpakai
    for m in re.finditer(r"^import '([\w.]+)';",s,re.M):
        n=set(decl.get(m[1],()))
        for e in exp.get(m[1],()): n|=decl.get(e,set())
        if n and not any(re.search(r'\b'+x+r'\b',body) or re.search(r'\b'+x+r'\b',s) and '$' in s and re.search(r'\$\{[^}]*\b'+x+r'\b',s) for x in n): print(name,'impor tak dipakai:',m[1])
for f,s in src.items(): cek(f,s)
for f in glob.glob('test/*.dart'): cek(f,open(f).read())
