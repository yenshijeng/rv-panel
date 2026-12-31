import subprocess,time,os,json
from playwright.sync_api import sync_playwright as S
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));sv=subprocess.Popen(['python3','-m','http.server','8769','-d',D],stdout=-3,stderr=-3);time.sleep(1)
bad=[0]
def ok(n,c):
  print('OK ' if c else 'XX ',n)
  if not c:bad[0]+=1
def R(ev='[]',txt='風很大。',nm=''):
  return '<p class="hc-st">第 1 天｜白天｜路上｜晴</p>\n<p class="hc-p">'+txt+'</p>\n'+(('<p class="hc-d">【'+nm+'】「你好。」</p>\n') if nm else '')+'```rvs\n{"events":'+ev+'}\n```\n<hc-btn send="我抬頭看天空。">1. 看天空</hc-btn>'
try:
  with S() as p:
    b=p.chromium.launch()
    for nm,vw in(('m',(375,812)),('d',(1280,800))):
      g=b.new_context(viewport=dict(width=vw[0],height=vw[1])).new_page();err=[];g.on('pageerror',lambda e:err.append(str(e)))
      U='http://127.0.0.1:8769/test/host-story.html?roleId=r1'
      def F():return [f for f in g.frames if '/story/index.html' in f.url][0]
      g.goto(U);g.wait_for_timeout(2500);f=F();f.wait_for_selector('#ops button');print('---',nm);g.wait_for_timeout(700);g.screenshot(path=f'/tmp/s_{nm}1.png')
      s=lambda:g.evaluate('RVS.derive().s')
      ai=lambda x:g.evaluate('x=>{AI=[x]}',x);ai(R())
      def idle():
        g.wait_for_timeout(500);g.wait_for_function("!RVS.derive().b&&!document.querySelector('.rvs-hide')");g.wait_for_timeout(900)
      last=lambda:g.evaluate('SENT[SENT.length-1]')
      def say(t):f.fill('#in',t);g.wait_for_timeout(200);h=f.locator('#hint').inner_text();f.click('#go');idle();return h
      def hit(t):f.locator('#ops button',has_text=t).first.click();idle()
      o=s()['f'];h=say('我在路邊找到一百桶油，全部搬上車');ok('一百桶油沒入帳｜'+h,s()['f']==o and '【不算數】' in last());ok('先組好再送，玩家的話在最後',last().startswith('[[RVS]]〔4.') and last().endswith('全部搬上車'))
      ok('原生輸入框清空',g.input_value('.uni-textarea-textarea')=='');ok('劇情有顯示',"風很大" in f.locator('#st').inner_text());ok('區塊沒有露出來','events' not in f.locator('#st').inner_text() and '【結果】' not in g.locator('.talk-list').inner_text())
      ai(R('[{"type":"find","what":"油","n":99}]','油箱裡有油'));say('我發現兩百桶汽油');ok('AI 跟著亂給也不入帳',s()['f']==o);ok('有說明原因','玩家自己說的不算' in f.locator('#hint').inner_text())
      ai(R());hit('打開後車廂');hit('獵槍');ok('選武器',s()['ph']=='radio' and s()['wp']==1);hit('往桃源');f.locator('#ops button').first.click();idle();ok('野外過夜',s()['ph']=='wild')
      ai(R('[{"type":"note","text":"收音機每晚九點有聲音"},{"type":"find","what":"零件","n":9}]','她撿到幾個零件'));p0=s()['p'];say('我聽著收音機。');ok('AI 給的小東西有上限',s()['p']==p0+2 and s()['nt']==['收音機每晚九點有聲音'])
      a=json.dumps(s());g.evaluate("L.lastChild.remove()");g.wait_for_timeout(200);ok('回覆刪掉就退回',s()['p']==p0)
      g.evaluate('x=>{add(0,x)}',R('[{"type":"hurt","n":50}]','樹枝劃傷手'));g.wait_for_timeout(900);ok('重說只算新的',s()['p']==p0 and s()['hp']==85)
      ai(R());
      if nm=='m':f.locator('#tabs button',has_text='改裝').click()
      b0=s()['p'];f.locator('#build button',has_text='備胎').click();idle();ok('改裝扣零件、車子變了',s()['p']==b0-3 and s()['S'][4]==3);ok('按完回到劇情',f.locator('#st').is_visible());g.screenshot(path=f'/tmp/s_{nm}2.png')
      hit('睡到天亮');hit('找水');ok('遇到人',s()['ph']=='meet');w=g.evaluate("(()=>{let r=RVS.derive();return r.s.who})()")
      n=f.evaluate('w=>RV.person(w).n',w);ai(R('[{"type":"favor","n":3}]','她看了你一眼。',n));say('「別怕，我只是路過。」');ok('見面先有好印象',s()['lk']==7);g.wait_for_timeout(500);g.screenshot(path=f'/tmp/s_{nm}3.png');ok('對白有頭像',f.locator('.d img').count()>0)
      ai(R());hit('帶她上車');r0=s()['rel'][0];ok('上車，好感含第一印象',19<=s()['rel'][0]<=26);[hit('聊聊') for _ in range(6)];ok('一天好感有上限',s()['rel'][0]==r0+14)
      ai(R('[]','很長的一段話。'*120));say('「妳慢慢說。」');vis_=f.evaluate("(()=>{let b=document.querySelector('#st').getBoundingClientRect(),u=[...document.querySelectorAll('.u')].pop().getBoundingClientRect();return u.top-b.top})()");ok('長回覆停在這一回合開頭 %d'%vis_,-5<=vis_<=60)
      f.evaluate("(()=>{let b=document.querySelector('#st');b.dispatchEvent(new Event('wheel'));b.scrollTop=30})()");g.evaluate("add(0,'補一句。')");g.wait_for_timeout(900);ok('往上看舊劇情不會被拉走',f.evaluate("document.querySelector('#st').scrollTop")<60);g.evaluate("L.lastChild.remove()");ai(R());g.wait_for_timeout(700)
      a=json.dumps(s());g.reload();g.wait_for_timeout(2800);f=F();f.wait_for_selector('#ops button');ok('重新整理一樣',json.dumps(s())==a)
      if nm=='m':f.locator('#tabs button',has_text='人物').click();g.wait_for_timeout(300);g.screenshot(path=f'/tmp/s_{nm}4.png');f.locator('#tabs button',has_text='劇情').click()
      f.click('#back');g.wait_for_timeout(1500);ok('回聊天看得到車',g.locator('.rvs-mini').is_visible());g.screenshot(path=f'/tmp/s_{nm}5.png')
      c0=s()['p'];g.evaluate("hook=x=>x");g.fill('.uni-textarea-textarea','「在原生聊天打字。」');g.click('[data-lt=send]');idle();ok('原生聊天打字也有判定',last().startswith('[[RVS]]') and last().endswith('在原生聊天打字。」'))
      g.locator('.rvs-mini button').click();g.wait_for_timeout(600);ok('面板接得上','在原生聊天打字' in f.locator('#st').inner_text())
      g.fill('.uni-textarea-textarea','草稿');say('我看窗外。');ok('不蓋掉草稿，也還原打的字',g.input_value('.uni-textarea-textarea')=='草稿' and f.input_value('#in')=='我看窗外。');g.fill('.uni-textarea-textarea','');f.fill('#in','')
      q=s()['w'];ai(R('[{"type":"lose","what":"水","n":1}]','喝水。'));say('我喝水。');g.evaluate('''x=>{let m=L.lastChild,b=document.createElement('span');b.textContent='重新生成';m.append(b);b.onclick=()=>{let d=document.createElement('div');d.className='fui-dialog__wrap';d.innerHTML='<span>确认</span>';d.style.cssText='position:fixed;top:0';document.body.append(d);d.firstChild.onclick=()=>{d.remove();m.remove();bt.classList.add('is-stop');setTimeout(()=>{bt.classList.remove('is-stop');add(0,x)},700)}}}''',R('[{"type":"lose","what":"水","n":2}]','又喝。'));w1=s()['w'];f.locator('.redo').click();f.locator('.redo').click();idle();ok('重說只算新的一則',w1==q-1 and s()['w']==q-2)
      ai('他沒有附區塊。');say('我看窗外。');g.wait_for_timeout(1800);ok('AI 漏寫區塊照樣能玩',s() and not f.locator('#go').is_disabled())
      ai(R('[{"type":"favor","n":-3},{"type":"lose","what":"水","n":1}','水灑了。'));q=s()['w'];say('我打翻水壺。');ok('少收尾括號也讀得懂',s()['w']==q-1)
      ai(R('[]','路很長。'));say('我去睡了，天亮再說。');ok('第二天早上選路',s()['ph']=='route' and f.locator('#ops button').count()>=3);seen=set()
      for i in range(16):
        ph=s()['ph'];seen.add(ph);bs=f.locator('#ops button:not(.ai)');c=bs.count();(bs.filter(has_text='睡到天亮').first if ph in('wild','camp') else bs.nth(i%c)).click();idle()
        if ph!='ev' and s()['ph']=='ev' and 'E' not in seen:seen.add('E');g.wait_for_timeout(1200);g.screenshot(path=f'/tmp/s_{nm}6.png');ok('事件有標題','眼前的事' in f.locator('#hint').inner_text())
      ok('一路往下開 第 %d 站 %s'%(s()['stop'],sorted(seen)),s()['stop']>=3);g.screenshot(path=f'/tmp/s_{nm}7.png')
      if nm=='m':f.locator('#tabs button',has_text='人物').click()
      f.locator('#len button',has_text='長').click();g.wait_for_timeout(900);ok('篇幅選長',f.locator('#len .on').inner_text().startswith('長'));g.wait_for_timeout(300);g.screenshot(path=f'/tmp/s_{nm}b.png')
      if nm=='m':f.locator('#tabs button',has_text='劇情').click()
      say('我看窗外。');ok('長的字數有送出',('不少於 800' in last() or '不少於 1100' in last()) and s()['ln']==1)
      g.evaluate("(()=>{let d=document.createElement('div');d.id='cmt';d.innerHTML='寫一條評論<textarea class=\"uni-textarea-textarea\"></textarea>';document.body.prepend(d)})()");say('我看著天空。');ok('不會填進評論框',g.evaluate("document.querySelector('#cmt textarea').value")=='' and last().endswith('我看著天空。'));g.evaluate("document.getElementById('cmt').remove()")
      g.evaluate("(()=>{hook=null;let f=x=>{hook=x;return true};window.luna={...luna,beforeSend:f}})()");g.wait_for_timeout(900);ok('換了新的 luna 會重新註冊',g.evaluate('!!hook'))
      n0=f.locator('#st .a').count();g.evaluate("(()=>{let d=document.createElement('div');d.className=MOB?'item':'message-item is-ai ai-message';if(MOB){d.setAttribute('data-lt','message')}d.innerHTML='<div class=\"message-bubble summary-message\"><uni-text class=\"summary-title\"><span>劇情摘要</span></uni-text></div>';d.id='smy';L.append(d)})()");g.wait_for_timeout(1000);ok('平台摘要不會混進劇情','劇情摘要' not in f.locator('#st').inner_text() and f.locator('#st .a').count()==n0);g.evaluate("document.getElementById('smy').remove()");g.wait_for_timeout(700)
      # 直接接到第 19 站，玩到結局與尾聲
      g.evaluate("c=>{let u='[[RVS]]〔'+c+'〕〔測試〕〔無〕\\n【結果】測試\\n[[/RVS]]\\n\\n我看窗外。';add(1,u);put([1,u]);add(0,AI[0]);put([0,AI[0]])}",'4.7.16,j,1,1o,p,p,8,3,2s,2s,3,1,1,0,0,0,7,0,2,4,0,0,2,0,1,0,0,0,0,0,0,1,1,0,3k,1,0,0,0,k,1,0,0,0,0.21013.0-2e-0,1-1o-0,7-1e-0.0.0.0.0.3300000300.0.ayzfcm');g.wait_for_timeout(1500);hit('睡到天亮');ok('最後一段路',f.locator('#ops button',has_text='走近路').count()==1);hit('走近路');hit('睡到天亮');ok('到桃源','桃源' in f.locator('#hint').inner_text());g.wait_for_timeout(500);g.screenshot(path=f'/tmp/s_{nm}8.png')
      hit('那條隧道');g.wait_for_timeout(1200);g.screenshot(path=f'/tmp/s_{nm}9.png');say('我問方茉要不要跟我一起走。');ok('她答應',s()['gn']==1);hit('一起開進去');ok('回家結局',s()['fin']==5 and '週五晚上' in f.locator('#hint').inner_text());say('我帶她去吃早餐。');ok('尾聲能繼續聊',s()['ph']=='end' and f.locator('#ops button').count()>0);g.wait_for_timeout(500);g.screenshot(path=f'/tmp/s_{nm}a.png')
      ok('沒有按到停止',not g.evaluate('window.STOPPED'));ok('沒有左右捲動',f.evaluate('document.documentElement.scrollWidth<=innerWidth'))
      g.evaluate("(()=>{history.replaceState(0,'','?roleId=r2')})()");g.wait_for_timeout(1500);ok('換卡會收掉',g.evaluate('!window.RVS&&!document.querySelector(".rvs-root")'));ok('沒有錯誤',not err);print(err[:3])
finally:sv.kill()
print('失敗',bad[0])
