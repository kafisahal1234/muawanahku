#!/bin/bash
# ringkas kegagalan uji: arg run id
R=repos/kafisahal1234/muawanahku/actions
ID=${1:-$(gh api "$R/runs?branch=claude/android-asli&per_page=10" --jq '[.workflow_runs[]|select(.name|startswith("Aplikasi Flutter"))][0].id')}
J=$(gh api "$R/runs/$ID/jobs" --jq '.jobs[]|select(.name=="cek" and .status=="completed").id'); [ -z "$J" ] && { echo berjalan; exit 0; }
echo "HASIL $(gh api "$R/jobs/$J" --jq '.conclusion')"; gh api "$R/jobs/$J/logs" | sed 's/^[0-9T:.-]*Z //' > /tmp/log.txt
grep -E "error •|warning •" /tmp/log.txt | cut -c1-240 | head -${2:-30}
python3 - "${3:-14}" <<'P'
import re,sys
l=open('/tmp/log.txt',errors='replace').read().split('\n');n=0;lihat=set()
if any(' error • ' in x for x in l): 
    pass
for i,x in enumerate(l):
    if '══╡ EXCEPTION' in x or re.search(r'\[E\]\s*$',x):
        blok=l[i:i+16]; isi=' | '.join(b.strip() for b in blok[1:9])[:420]
        src=[re.search(r'(lib|test)/[\w/]+\.dart:\d+',b).group(0) for b in l[i:i+260] if re.search(r'package:muawanahqu/|_test.dart:\d',b) and re.search(r'(lib|test)/[\w/]+\.dart:\d+',b)]
        pos=[re.search(r'muawanahqu/([\w/]+\.dart:\d+)',b).group(1) for b in l[i:i+260] if re.search(r'muawanahqu/([\w/]+\.dart:\d+)',b)]
        k=re.sub(r'#\w+|\d+','',isi)[:160]
        if k in lihat or 'was not laid out' in isi or 'child.hasSize' in isi: continue
        lihat.add(k); n+=1
        if n>int(sys.argv[1]): break
        print('*',x.strip()[:150]); print('   ',isi); print('    di:',pos[:4],src[:1])
r=[x for x in l if re.match(r'^\d+:\d+ \+\d+',x)]
print(r[-1][:200] if r else l[-3:])
print('GAGAL:',sorted({re.sub(r'^.*?: ','',x)[:110] for x in l if x.rstrip().endswith('[E]')})[:20])
P
grep -E '❌|tests passed' /tmp/log.txt | cut -c1-200 | head -20
