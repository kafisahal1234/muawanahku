# cetak semua takhrij Al-'Iraqi (teks di antara + … +/#) antara dua penanda
import re,sys
t=open(sys.argv[1],encoding='utf-8').read()
a=t.find(sys.argv[2]); b=t.find(sys.argv[3],a); assert a>0 and b>a,(a,b)
for i,m in enumerate(re.findall(r"\+ ?((?:حديث|أخرجه|رواه|قال)[^+#]*)",t[a:b])): print(i,re.sub(r"\s+"," ",re.sub(r"PageV\d+P\d+|ms\d+","",m)))
