import json,random,string,re,sys,os,time
from concurrent.futures import ThreadPoolExecutor
import websocket
def gen(p): return p+''.join(random.choice(string.ascii_lowercase) for _ in range(12))
def msg(f,p): m=json.dumps({"m":f,"p":p},separators=(',',':')); return f"~m~{len(m)}~m~{m}"
def bars(sym,n=300):
    ws=websocket.create_connection("wss://data.tradingview.com/socket.io/websocket",header=["Origin: https://www.tradingview.com"],timeout=25)
    cs=gen("cs_")
    for f,p in [("set_auth_token",["unauthorized_user_token"]),("chart_create_session",[cs,""]),
                ("resolve_symbol",[cs,"s1",'={"symbol":"%s","adjustment":"splits"}'%sym]),("create_series",[cs,"sds_1","s1","s1","D",n])]:
        ws.send(msg(f,p))
    out=""
    while True:
        r=ws.recv()
        for h in re.findall(r"~m~\d+~m~~h~\d+",r): ws.send(h)
        out+=r
        if "series_completed" in r or "symbol_error" in r: break
    ws.close()
    m=re.search(r'"s":\[(.*?)\],"ns"',out)
    if not m: return None
    return [x["v"] for x in json.loads("["+m.group(1)+"]")]
syms=[l.split('|')[1].strip() for l in open(os.environ.get('NAMES','/home/claude/egx_symbols_names.md')) if l.startswith('| ') and ('| NOPL |' in l or '| SME |' in l)]
syms=[s for s in syms if s not in('الرمز',) and not s.endswith('_r')]
print(len(syms))
os.makedirs('bars',exist_ok=True)
def job(s):
    for a in range(3):
        try:
            b=bars('EGX:'+s)
            if b: json.dump(b,open(f'bars/{s}.json','w')); return 1
            return 0
        except Exception: time.sleep(2)
    return 0
with ThreadPoolExecutor(6) as ex: r=list(ex.map(job,syms))
print('ok',sum(r),'miss',[s for s,x in zip(syms,r) if not x])
