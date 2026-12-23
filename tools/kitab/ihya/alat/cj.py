import sys
t=open(sys.argv[1],encoding='utf-8').read()
for q in sys.argv[2:]:
    i=t.find(q); print('==',q,'->',t[max(0,i-130):i+170].replace('\n',' ') if i>=0 else '-')
