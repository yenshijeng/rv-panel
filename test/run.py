import subprocess,time,json,os
from playwright.sync_api import sync_playwright as S
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sv=subprocess.Popen(['python3','-m','http.server','8765','-d',D],stdout=-3,stderr=-3);time.sleep(1)
ok=lambda n,c:print('OK ' if c else 'XX ',n)
try:
  with S() as p:
    b=p.chromium.launch();cx=b.new_context(viewport=dict(width=390,height=844));err=[]
    cx.route('**/js/app.js*',lambda r:r.fulfill(content_type='text/javascript',body=open(D+'/js/app.js').read().replace("'https://lunatalk.ai'","location.origin")))
    g=cx.new_page();g.on('pageerror',lambda e:err.append(str(e)))
    def op(c='c1'):
        g.goto('http://127.0.0.1:8765/test/host.html?roleId=r1&conv='+c);g.wait_for_selector('#rv-root iframe');f=g.frame_locator('#rv-root iframe');f.locator('text=開進隧道').or_(f.locator('#ch button').first).first.wait_for(timeout=15000);g.wait_for_timeout(600);return f,[x for x in g.frames if 'index.html' in x.url][0]
    f,F=op();f.locator('#name').fill('阿凱');f.locator('#look').fill('三十歲，左手有舊傷');g.screenshot(path='/tmp/h0.png');f.locator('text=開進隧道').click();g.screenshot(path='/tmp/o1.png')
    idle=lambda:F.wait_for_function("!G.pend&&!busy",timeout=20000)
    for i in range(40):
        if F.evaluate("G.sc.meet"):break
        idle();f.locator('#ch button:not([disabled])').first.click();g.wait_for_timeout(60)
    ok('相遇自動送出',F.evaluate("!!G.pend"));g.wait_for_timeout(1700);g.screenshot(path='/tmp/h1.png');ok('寫作中鎖住選項',f.locator('#ch button:not([disabled])').count()==0);idle()
    ok('劇情出現在面板','你終於來了' in f.locator('#story').inner_text());g.screenshot(path='/tmp/h2.png')
    m=g.evaluate('SENT[SENT.length-1]');print(m);ok('玩家的話在最後',m.strip().endswith('看著她。'))
    f.locator('#talk textarea').fill('妳要去哪裡？');f.locator('#talk .go').click();ok('自由輸入',F.evaluate("!!G.pend"));idle();ok('第二則也顯示',f.locator('#story').inner_text().count('次回覆')==2)
    a=F.evaluate("[G.n,G.ack,G.stop,G.sc.title]");f,F=op();ok('重新整理後接續',F.evaluate("[G.n,G.ack,G.stop,G.sc.title]")==a);ok('劇情還在',f.locator('#story').inner_text().count('次回覆')==2)
    f.locator('text=帶她上車').click();g.wait_for_timeout(300);before=F.evaluate("G.n")
    g.evaluate("(()=>{for(let i=0;i<4;i++)L.lastChild.remove();sessionStorage['hc1']='[]'})()");f.locator('#ask').wait_for(state='visible',timeout=9000);f.locator('text=退回那時候').click();ok('回溯退回',F.evaluate("G.crew.length==0&&G.n==0"));
    # 送不出去
    g.evaluate("window.STUCK=1");f.locator('#talk textarea').fill('試試');f.locator('#talk .go').click();f.locator('text=重新送出').wait_for(timeout=9000);ok('卡住時可重送',True);g.evaluate("STUCK=0");f.locator('text=重新送出').click();idle();ok('重送成功',F.evaluate("G.n==1&&G.ack==1"));ok('沒有重複送',g.evaluate("L.querySelectorAll('.is-user').length")==1)
    # 聊天頁自己打字
    f.locator('text=回聊天').click();g.evaluate("ta.value='直接打字';bt.click()");g.wait_for_timeout(5500);ok('聊天頁打字也附資料',g.evaluate("SENT[SENT.length-1]").startswith('[[RV]]#2') and F.evaluate("G.n==2"));g.locator('.rv-fab').click()
    # 親密
    F.evaluate("G.crew=['trucker'];G.met.trucker=3;G.rel.trucker=30;G.sec.trucker=1;G.stop=3;G.ph='stn';G.t='camp';G.L={k:'camp',days:2};G.wild=false;ACT.quiet();R()")
    for t in('陪高敏','聊聊天','留下來過夜','營火旁','讓她主導'):idle();f.locator('#ch button',has_text=t).click()
    d=F.evaluate("G.day");idle();g.evaluate("console.log(1)");print('----');print(g.evaluate('SENT[SENT.length-1]'));f.locator('text=接著演').click();idle();ok('接著演不過夜',F.evaluate("G.day")==d);g.screenshot(path='/tmp/h3.png')
    f.locator('#cfg summary').click();f.get_by_role('button',name='匯出').click();g.wait_for_timeout(300);code=f.locator('#cfg textarea').input_value();ok('存檔碼',code.startswith('RV1.'))
    f,F=op('c2');ok('新對話詢問接續',f.get_by_text('接續上次的旅程').count()==1);f.get_by_text('接續上次的旅程').click();ok('接續成功',F.evaluate("G.crew[0]")=='trucker');f.locator('#talk textarea').fill('走吧');f.locator('#talk .go').click();idle();ok('新對話附說明','這是新開的對話' in g.evaluate("SENT[SENT.length-1]"))
    ok('手機不會左右捲動',F.evaluate("document.documentElement.scrollWidth<=innerWidth"));ok('沒有程式錯誤',not err);print(err[:3])
finally:sv.kill()
