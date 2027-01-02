import re,glob,os,sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))
bad=0
parts=[os.path.basename(f) for f in glob.glob('lib/*.dart') if re.search(r'^part of',open(f).read(),re.M)]
for f in glob.glob('lib/*.dart')+glob.glob('test/*.dart')+glob.glob('integration_test/*.dart'):
    s=open(f).read()
    for i,l in enumerate(s.split('\n'),1):
        def e(m):
            global bad; bad+=1; print(f"{f}:{i}: {m}: {l.strip()[:140]}")
        for p in parts:
            if re.match(r"import '(package:muawanahqu/)?"+re.escape(p)+"'",l): e('impor part')
        if re.search(r'\(_, _[,)]',l): e('(_, _)')
        m=re.match(r'\s*(?:final|var) (\(.*)',l)
        if m:
            t=m.group(1); d=0
            for k,c in enumerate(t):
                if c in '([{': d+=1
                elif c in ')]}':
                    d-=1
                    if d==0: t=t[k+1:]; break
            d=0; q=None
            for k,c in enumerate(t):
                if q:
                    if c==q: q=None
                    continue
                if c in "'\"": q=c; continue
                if c in '([{': d+=1
                elif c in ')]}': d-=1
                elif c==';' and d==0: break
                elif c==',' and d==0 and re.match(r', \(?\w+',t[k:]): e('pola lalu koma'); break
        m=re.match(r'\s*(late )?(final|var)\b(.*)',l)
        if m:
            t=m.group(3); d=0; q=None
            for k,c in enumerate(t):
                if q:
                    if c==q: q=None
                    continue
                if c in "'\"": q=c;continue
                if c in '([{': d+=1
                elif c in ')]}': d-=1
                elif c==';' and d==0: break
                elif c==',' and d==0 and re.match(r', \((\w+)(, [\w:() ]+)*\) = ',t[k:]) and not re.match(r'\s*\(',t): e('destruktur di tengah')
    names=re.findall(r"^import '([^']+)'",s,re.M)
    for n in set(names):
        if names.count(n)>1: print(f,'impor ganda',n); bad+=1
        if n.endswith('.dart') and ':' not in n and not os.path.exists(os.path.join(os.path.dirname(f),n)): print(f,'tidak ada',n); bad+=1
    # nama show
    for n,sh in re.findall(r"^import '(\w+\.dart)' show ([^;]+);",s,re.M):
        src=open(('lib/' if os.path.exists('lib/'+n) else 'test/')+n).read()+''.join(open('lib/'+p).read() for p in re.findall(r"^part '(\w+\.dart)'",open(('lib/' if os.path.exists('lib/'+n) else 'test/')+n).read(),re.M))
        for x in re.split(r',\s*',sh.strip()):
            if not re.search(r'\b'+x+r'\b',src): print(f,n,'tidak memuat',x); bad+=1
            body=re.sub(r"^import .*$",'',s,flags=re.M)
            if not re.search(r'\b'+x+r'\b',body): print(f,'show tak dipakai',x); bad+=1
print('lint',bad)
import re,glob
for f in glob.glob('/home/claude/muawanahku/flutter_app/lib/*.dart'):
    for i,l in enumerate(open(f),1):
        if re.search(r"\? \(.*\)\?\['[^']*'\] : ",l): print('ternary?[]',f.split('/')[-1],i,l.strip()[:160])
        if re.search(r"\? [\w.]+\([^()]*(\([^()]*\))?[^()]*\)\?\[[^\]]*\] \?\?",l): print('ternary?[]',f.split('/')[-1],i,l.strip()[:160])
    s=open(f).read()
    if re.search(r'\bmapelBawaan\b',s) and "data_web.dart" not in s and not f.endswith('data_web.dart') and "part of" not in s: print('mapelBawaan tanpa impor',f)
