import json,sys
d=json.load(open(__file__.rsplit("tools/", 1)[0] + "aset_quran/terjemah.json"))
for r in sys.argv[1:]:
    s,a=map(int,r.split(":")); v=d[str(s)] if isinstance(d,dict) else d[s-1]
    v=v[str(a)] if isinstance(v,dict) else v[a-1]; print(r,v)
