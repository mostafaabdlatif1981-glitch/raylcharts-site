# نسخة بايثون من lvHist في التطبيق (لازم تفضل مطابقة)
def lv_hist(B,z,kind):
    n=len(B);fr=max(0,n-504);lo,hi=z[0],z[1];T=0;K=[];lastT=-99;st=None
    for i in range(fr,n):
        b=B[i];cl=b[4]
        if kind=='S':
            if st is None: st='a' if cl>=lo*0.99 else 'b'
            if st=='a':
                if cl<lo*0.99:
                    st='b';rec=next((j-i for j in range(i+1,min(n,i+6)) if B[j][4]>=lo),None);K.append((b[0],rec))
                elif b[3]<=hi*1.005:
                    if i-lastT>=5: T+=1
                    lastT=i
            elif cl>=lo: st='a'
        else:
            if st is None: st='b' if cl<=hi*1.01 else 'a'
            if st=='b':
                if cl>hi*1.01:
                    st='a';fl=next((j-i for j in range(i+1,min(n,i+11)) if B[j][4]<lo),None);K.append((b[0],fl))
                elif b[2]>=lo*0.995:
                    if i-lastT>=5: T+=1
                    lastT=i
            elif cl<=hi: st='b'
    now=B[-1][0];y1=now-365*86400;m6=now-182*86400
    real=[k for k in K if k[1] is None]
    r12=sum(1 for k in real if k[0]>=y1);r6=sum(1 for k in real if k[0]>=m6);k12=sum(1 for k in K if k[0]>=y1)
    w12=r12+(k12-r12)*0.5
    if T<=1 and not K: s=1
    elif T>=3 and not K: s=3
    elif T>=3 and not r12 and k12<=2: s=2
    elif r6>=2 or r12>=3: s=0
    else: s=1
    return {'t':T,'k':len(K),'fake':len(K)-len(real),'s':s}
