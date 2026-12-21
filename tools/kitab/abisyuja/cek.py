import json,re,sys,difflib,subprocess
src=json.load(open('/tmp/as/src.json'))
def norm(t):
    t=re.sub(r'ms\d+','',t); t=t.replace('"فصل"','')
    t=re.sub(r'[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]','',t)
    t=re.sub(r'[أإآٱ]','ا',t).replace('ى','ي').replace('ة','ه').replace('ؤ','و').replace('ئ','ي').replace('ء','')
    t=re.sub(r'[^\u0621-\u064A ]',' ',t)
    t=t.replace('لله','لله')
    return t.split()
for f in sys.argv[1:]:
    data=json.loads(subprocess.check_output(['node','-e',f'console.log(JSON.stringify(eval(require("fs").readFileSync("{f}","utf8"))))']))
    for u in data:
        a=norm(src[u['n']]['t']); b=norm(u['ar'])
        if a!=b:
            sm=difflib.SequenceMatcher(None,a,b)
            for op,i1,i2,j1,j2 in sm.get_opcodes():
                if op!='equal': print(u['n'],op,' '.join(a[i1:i2]),'=>',' '.join(b[j1:j2]))
