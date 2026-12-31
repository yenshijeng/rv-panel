/* 末日房車・劇情面板載入器。跑在 LunaTalk 聊天頁。
   1. 蓋一層滿版面板，隨時可以「回聊天」。
   2. 狀態以聊天訊息為準：每次從最後一則玩家訊息的代碼，加上之後 AI 回覆的 rvs 區塊重算。
      重新整理、重說、回溯、換裝置都不必另外處理。
   3. 送出前先判定、組好、放進輸入框再按送出；beforeSend 只當備援。 */
var doc=document,BASE=window.RVS_BASE||'https://yenshijeng.github.io/rv-panel/',OR=new URL(BASE).origin,O='[['+'RVS]]',Z='[['+'/RVS]]';
var roleNow=function(){return new URL(location.href).searchParams.get('roleId')||''},ROLE=roleNow(),gone=false,ready=false,open=true,timer,failT=0;
function el(t,c,p,x){var e=doc.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e}
function vis(e){return e.getClientRects().length>0}
function q1(s){return[].slice.call(doc.querySelectorAll(s)).filter(function(e){return!root.contains(e)&&vis(e)})[0]}
/* 聊天輸入框：評論區也是同一種 textarea，只認和送出鈕同一區的那個；找不到就不填 */
function inputEl(){var b=q1('[data-lt="send"]');for(var p=b&&b.parentElement;p&&p!==doc.body;p=p.parentElement){var a=[].slice.call(p.querySelectorAll('textarea.uni-textarea-textarea')).filter(function(e){return vis(e)&&!root.contains(e)&&!/評論|评论/.test((e.parentElement&&e.parentElement.textContent)||'')});if(a.length)return a[0]}return null}
var css=el('style','',doc.head);css.textContent='.rvs-root{position:fixed;z-index:9999;font:15px/1.5 "Noto Sans TC","Microsoft JhengHei",sans-serif;color:#eee6d8}.rvs-root.on{inset:0;background:#1d1a17}.rvs-root.off{right:10px;bottom:150px;width:250px;pointer-events:none}.rvs-root[hidden]{display:none!important}.rvs-main{width:100%;height:100%;border:0;display:block}.rvs-mini{pointer-events:auto;background:#1d1a17;border:1px solid #6a5c4c;border-radius:10px;overflow:hidden}.rvs-mini iframe{display:block;width:100%;height:112px;border:0;pointer-events:none}.rvs-mini p{margin:0;padding:4px 10px;font-size:13px;color:#ffcf8f}.rvs-root button{font:inherit;color:#eee6d8;background:#4a3a24;border:1px solid #a57f45;border-radius:8px;min-height:40px;padding:4px 14px;cursor:pointer}.rvs-mini button{width:100%;border-width:1px 0 0;border-radius:0}.rvs-fail{position:absolute;left:8%;right:8%;top:35%;padding:18px;background:#2b2621;border:1px solid #a57f45;border-radius:10px;text-align:center}.rvs-fail button{margin:10px 5px 0}textarea.rvs-hide{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}';
var root=el('div','rvs-root on'),frame=el('iframe','rvs-main',root),fail=el('div','rvs-fail',root),mini=el('div','rvs-mini',root),car=null,cap=el('p','',mini),bk=el('button','',mini,'打開面板');
frame.title='末日房車面板';frame.allow='clipboard-write';fail.hidden=true;el('div','',fail,'面板載入不出來，可能是網路連不到面板網站。');var f1=el('button','',fail,'重試'),f2=el('button','',fail,'回聊天');
f1.onclick=function(){load();setOpen(true)};f2.onclick=function(){setOpen(false)};bk.onclick=function(){setOpen(true)};
function load(){ready=false;frame.src=BASE+'story/index.html?_='+Date.now()}
function setOpen(v){open=v;root.className='rvs-root '+(v?'on':'off');frame.style.display=v?'block':'none';mini.style.display=v?'none':'block';if(!v&&!car){car=el('iframe');car.title='你的車';car.src=BASE+'chat/car.html?_='+Date.now();mini.insertBefore(car,cap)}clearTimeout(failT);fail.hidden=true;if(v&&!ready)failT=setTimeout(function(){if(!ready&&open)fail.hidden=false},12000);last='';tick()}
function post(m){m.rvs=1;try{frame.contentWindow.postMessage(m,OR)}catch(e){}}
/* ---------- 讀聊天 ---------- */
function isUser(e){return e.classList.contains('is-user')||e.getAttribute('data-lt-role')==='user'}
function bodyEl(m){return m.querySelector('.message-bubble,.msg-content-wrap')||m}
function msgs(){var a=[].slice.call(doc.querySelectorAll('.message-item,[data-lt="message"]')).filter(function(e){return!e.matches('.summary-message,.is-system-only')&&!e.querySelector('.summary-message')&&!e.closest('.summary-message')&&!(e.parentElement&&e.parentElement.closest('.message-item,[data-lt="message"]'))});
 if(a.some(vis))a=a.filter(vis);for(var i=a.length-1;i>=0;i--)if(a[i].querySelector('.rvs-op'))return{op:true,a:a.slice(i)};return{op:false,a:a}}
/* 電腦與手機的停止鈕不同；剛送出約一秒內按鈕還沒變，要一起看文字 */
function busy(){if(doc.querySelector('[data-lt="send"].is-stop,[data-lt="send"].cv2-state-stop'))return true;return[].some.call(doc.querySelectorAll('uni-text span'),function(e){var t=e.textContent.trim();return t==='思考中'||/^正在回[覆复]/.test(t)})}
var page=null,pageAt=0;
function list(){if(page){if(!page.isUnmounted&&page.data&&Array.isArray(page.data.talkList))return page.data.talkList;page=null}
 if(Date.now()-pageAt<3000)return[];pageAt=Date.now();try{(function w(v,d){if(page||!v||typeof v!=='object'||d>400)return;var c=v.component;if(c){if(c.data&&Array.isArray(c.data.talkList)&&!c.isDeactivated){page=c;return}w(c.subTree,d+1)}if(v.suspense)w(v.suspense.activeBranch,d+1);if(Array.isArray(v.children))v.children.forEach(function(x){w(x,d+1)})})({component:doc.querySelector('#app').__vue_app__._instance},0)}catch(e){}
 return page?page.data.talkList:[]}
function settle(){list().forEach(function(m){if(m&&m.type===1&&m.serverAccepted&&!m.chatFinish)m.chatFinish=true})}
/* 版面規則還沒套上時先遮住 */
var RX=/〔([^〔〕]*)〕\s*〔([^〔〕]*)〕\s*〔([^〔〕]*)〕/;
function tidy(e){var w=doc.createTreeWalker(e,4),n,s=null,z=null;while(n=w.nextNode()){if(!s&&n.nodeValue.indexOf(O)>=0)s=n;if(s&&n.nodeValue.indexOf(Z)>=0){z=n;break}}if(!s||!z)return;
 var g=doc.createRange();g.setStart(s,s.nodeValue.indexOf(O));g.setEnd(z,z.nodeValue.indexOf(Z)+Z.length);var m=g.toString().match(RX);g.deleteContents();if(!m)return;
 [['rvs-c',m[2]],['rvs-n',m[3]],['rvs-s',m[1]]].forEach(function(x){var a=el('span',x[0],null,x[1]);a.style.cssText=x[0]==='rvs-c'?'display:block;margin:0 0 6px;padding:2px 10px;border-radius:8px;background:#3a2c1c;color:#ffcf8f;font-size:13px':'display:none';g.insertNode(a)})}
function sweep(){if(gone||roleNow()!==ROLE)return;[].forEach.call(doc.querySelectorAll('.message-item.is-user,[data-lt="message"][data-lt-role="user"]'),function(e){if(e.textContent.indexOf(O)>=0)tidy(bodyEl(e))})}
var eye=new MutationObserver(sweep),eyeOn=null;
function watch(){var t=[].slice.call(doc.querySelectorAll('.talk-list')).filter(vis)[0];if(t&&t!==eyeOn){eye.disconnect();eyeOn=t;eye.observe(t,{childList:true,subtree:true,characterData:true});sweep()}}
function blkTxt(el){var c=el.cloneNode(true);[].forEach.call(c.querySelectorAll('br'),function(b){b.replaceWith('\n')});return (c.textContent||'').replace(/\n{3,}/g,'\n\n').trim()}
function isDlg(t){var m0=t.match(/^[「『][^」』]*[」』]/);return (!!m0&&m0[0].length===t.length)||/^[^\s：:「」]{1,10}[：:]\s*[「『]/.test(t)||/^[【〔［\[〖]\s*[^】〕］\]〗\s]{1,12}\s*[】〕］\]〗]\s*[「『]/.test(t)}
var vtC=new WeakMap();function vtxt(el){var raw=el.textContent||'',h=vtC.get(el);if(h&&h[0]===raw)return h[1];var t='';(function w(n){if(n.nodeType===3){t+=n.nodeValue;return}if(n.nodeType!==1)return;var g=n.tagName;if(g==='BR'){t+='\n';return}if(g==='SCRIPT'||g==='STYLE')return;var d=window.getComputedStyle(n).display;if(d==='none')return;var k=d!=='contents'&&d.indexOf('inline')!==0;if(k)t+='\n';for(var c=n.firstChild;c;c=c.nextSibling)w(c);if(k)t+='\n'})(el);t=t.replace(/[ \t]*\n\s*/g,'\n').trim();vtC.set(el,[raw,t]);return t}
function parseMsg(item){var rt=bodyEl(item),out=[];
var els=rt.querySelectorAll('p,hc-btn,hc-collapse,.hc-hr,li');
[].forEach.call(els,function(el){var tg=el.tagName;
if(el.closest('pre,.rvs-ev,hc-form,.action-buttons,.message-actions,.thinking-panel,.rvs-root'))return;
if(tg!=='HC-COLLAPSE'&&el.closest('hc-collapse'))return;
if(tg!=='HC-BTN'&&el.closest('hc-btn'))return;
if(tg==='HC-BTN'){var t=blkTxt(el);if(t)out.push({k:'btn',s:(el.getAttribute('send')||t),t:t});return}
if(tg==='HC-COLLAPSE'){out.push({k:'col',h:el.getAttribute('title')||'',t:blkTxt(el)});return}
if(el.classList.contains('hc-hr')){out.push({k:'hr'});return}
if(el.classList.contains('hc-h1'))return;
var t2=blkTxt(el);if(!t2)return;
var c=el.classList,k=c.contains('hc-st')?'st':c.contains('hc-d')?'d':isDlg(t2)?'d':'p';out.push({k:k,t:t2})});
if(!out.length){var tx=vtxt(rt);if(tx)tx.split(/\n+/).forEach(function(l){l=l.trim();if(l)out.push({k:isDlg(l)?'d':'p',t:l})})}
/* 有時空列、按鈕，正文卻沒包在 <p> 裡（例如 Claude Sonnet 5 直接輸出純文字段落）：把標籤以外的文字撿回來，插在時空列後面 */
else if(!out.some(function(b){return b.k==='p'||b.k==='d'||b.k==='col'})){var lo=looseTxt(rt),ins=[];if(lo)lo.split(/\n+/).forEach(function(l){l=l.trim();if(l)ins.push({k:isDlg(l)?'d':'p',t:l})});if(ins.length){var at=0;while(at<out.length&&out[at].k==='st')at++;out.splice.apply(out,[at,0].concat(ins))}}
return out}
function looseTxt(rt){var t='',SK='p,hc-btn,hc-collapse,hc-form,pre,.rvs-ev,.hc-hr,.action-buttons,.message-actions,.thinking-panel,.rvs-root,li,script,style';(function w(n){if(n.nodeType===3){t+=n.nodeValue;return}if(n.nodeType!==1)return;if(n!==rt&&n.matches&&n.matches(SK))return;if(n.tagName==='BR'){t+='\n';return}var d=window.getComputedStyle(n).display;if(d==='none')return;var k=d!=='contents'&&d.indexOf('inline')!==0;if(k)t+='\n';for(var c=n.firstChild;c;c=c.nextSibling)w(c);if(k)t+='\n'})(rt);return t.replace(/[ \t]*\n\s*/g,'\n').trim()}
function tx(e,c){var x=e.querySelector(c);return x?x.textContent:''}
function uText(m){var c=bodyEl(m).cloneNode(true);[].forEach.call(c.querySelectorAll('.rvs-s,.rvs-c,.rvs-n,.message-actions,.action-buttons'),function(x){x.remove()});return blkTxt(c)}
/* AI 的事件區塊：版面規則藏起來的，或還沒藏的程式碼區塊。寫了兩段就用最後一段 */
function evText(m){var a=[].slice.call(bodyEl(m).querySelectorAll('.rvs-ev,pre code')).filter(function(c){return/"events"|"type"/.test(c.textContent)});return a.length?a[a.length-1].textContent:''}
function events(t){if(!t)return null;var i=t.indexOf('{');t=t.slice(i<0?0:i).replace(/[“”]/g,'"').replace(/，(?=\s*")/g,',').replace(/"\s*：/g,'":').trim();
 function go(x){try{var o=JSON.parse(x);return Array.isArray(o)?o:Array.isArray(o.events)?o.events:o.type?[o]:[]}catch(e){return null}}
 var r=go(t);if(r)return r;var out='',st=[],q=false,es=false;for(var k=0;k<t.length;k++){var c=t[k];if(q){out+=c;if(es)es=false;else if(c==='\\')es=true;else if(c==='"')q=false;continue}if(c==='"'){q=true;out+=c;continue}if(c==='{'||c==='['){st.push(c==='{'?'}':']');out+=c;continue}if(c==='}'||c===']'){if(st.indexOf(c)<0)continue;out=out.replace(/,\s*$/,'');while(st[st.length-1]!==c)out+=st.pop();out+=st.pop();if(!st.length)break;continue}out+=c}
 if(q)out+='"';out=out.replace(/,\s*$/,'');while(st.length)out+=st.pop();return go(out)}
var s00;function start(){return s00||(s00=fresh())}
/* 目前狀態：從訊息重算，不累加 */
function derive(){var m=msgs(),b=busy(),i,s=null,chip='',k=-1;for(i=m.a.length-1;i>=0;i--)if(isUser(m.a[i])){var d=dec(tx(m.a[i],'.rvs-s'));if(d){s=d;k=i;chip=tx(m.a[i],'.rvs-c');var n=tx(m.a[i],'.rvs-n');s.nt=n&&n!=='無'?n.split('／').filter(Boolean):[];break}}
 var found=!!s;if(!s){if(!m.op&&m.a.length)return{m:m,b:b,s:null};s=start()}
 var got=[],no=[],ai=null,noEv=false;for(i=Math.max(0,k+1);i<m.a.length&&k>=0;i++){if(isUser(m.a[i]))continue;if(b&&i===m.a.length-1)break;var body=blkTxtAll(m.a[i]),e=events(evText(m.a[i]));noEv=!e;if(e){var r=audit(s,e,body,chip);s=r.s;got=got.concat(r.ok);no=no.concat(r.no)}ai={t:body,chip:chip,got:got.join('　')}}
 var us=m.a.filter(isUser),z=us[us.length-1];return{m:m,b:b,s:s,ai:ai,got:got,no:no,noEv:noEv&&!!ai,found:found,missed:!!z&&!dec(tx(z,'.rvs-s'))}}
function blkTxtAll(m){var c=bodyEl(m).cloneNode(true);[].forEach.call(c.querySelectorAll('pre,.rvs-ev,hc-btn,.hc-st,.thinking-panel,.message-actions,.action-buttons'),function(x){x.remove()});[].forEach.call(c.querySelectorAll('p,div,br,li'),function(x){x.appendChild(doc.createTextNode('\n'))});return c.textContent||''}
/* ---------- 送出 ---------- */
/* 篇幅：標準或長。玩家選過就記在這台裝置，也跟著存檔碼走 */
var LEN=null;try{var l0=localStorage.getItem('rvs_len');if(l0==='0'||l0==='1')LEN=+l0}catch(e){}
var mine='',pass=false,going=false;
function judge(t){if(gone||roleNow()!==ROLE||typeof t!=='string'||t===mine)return t;sweep();var c=derive();if(!c.s)return t;
 t=t.split('[[').join('「').split(']]').join('」').replace(/[〔〕]/g,'').replace(/【(結果|不算數|更正|寫法|現在|要去的地方|記事|回報|時空列|同車|眼前的人|睡的位置|篇幅|這一段的重點)】/g,'').replace(/```/g,'');
 if(LEN!=null)c.s.ln=LEN;var r=turn(c.s,t,c.ai);return O+'〔'+r.code+'〕〔'+r.chip+'〕〔'+(r.s.nt.join('／')||'無')+'〕\n'+r.brief+'\n'+Z+'\n\n'+t}
function put(ta,t){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,t);ta.dispatchEvent(new Event('input',{bubbles:true}))}
function ship(t,own){var ta=inputEl(),say=function(x){post({t:'note',s:x,back:own?'':t})};if(!t.trim())return;if(!ta)return say('找不到聊天輸入框，請按「回聊天」看看。');if(going||busy())return say('AI 還在回覆，請稍候。');if(!own&&ta.value.trim()&&ta.value!==mine)return say('原生聊天的輸入框裡有草稿，請先回聊天送出或清掉。');
 var o;try{o=judge(t)}catch(e){window.RVS.err=e.message;o=t}if(o===t)return say('還讀不到目前的進度，這句先沒送出，請稍等再試。');
 going=true;mine=o;ta.classList.add('rvs-hide');put(ta,o);post({t:'busy',on:true});var n=0;
 var end=function(ok){going=false;ta.classList.remove('rvs-hide');last='';if(!ok&&ta.isConnected&&ta.value===o){put(ta,own?t:'');mine='';say('沒有送出去，請再試一次。')}};
 (function go(){setTimeout(function(){if(gone||!ta.isConnected||ta.value!==o)return end(true);if(++n>12)return end(false);if(!busy()&&n%4===1){var b=q1('[data-lt="send"]');if(b){pass=true;try{b.click()}finally{pass=false}}}go()},n?220:130)})()}
/* 替玩家按平台的「重新生成」，並按下平台的確認。面板會先問過玩家 */
function redo(){var a=derive().m.a,m=a[a.length-1],no=function(){post({t:'note',s:'找不到「重新生成」，請回聊天操作。'})};if(!m||isUser(m)||a.length<2)return no();if(busy()||going)return post({t:'note',s:'AI 還在回覆，請稍候。'});
 var b=[].slice.call(m.querySelectorAll('span,uni-text,button')).filter(function(e){return!e.children.length&&/^(重新生成|重[說说])$/.test(e.textContent.trim())}).pop();if(!b)return no();going=true;post({t:'busy',on:true});b.click();var n=0;(function ok(){if(gone)return;var d=[].slice.call(doc.querySelectorAll('.fui-dialog__wrap,.uni-modal')).filter(vis)[0],c=d&&[].slice.call(d.querySelectorAll('*')).filter(function(e){return!e.children.length&&/^(确认|確認|确定|確定)$/.test(e.textContent.trim())}).pop();if(c)c.click();if(c||busy()||++n>15){setTimeout(function(){going=false;last='';if(!c&&!busy())no()},c?1500:0);return}setTimeout(ok,200)})()}
/* 玩家縮小面板、在原生聊天自己打字：同樣先組好再送 */
function onTap(e){if(gone||pass||open||roleNow()!==ROLE)return;var b=e.target.closest&&e.target.closest('[data-lt="send"]');if(!b||busy())return;var ta=inputEl();if(!ta||!ta.value.trim()||ta.value===mine)return;e.preventDefault();e.stopImmediatePropagation();ship(ta.value,true)}
addEventListener('click',onTap,true);
/* ---------- 每 0.6 秒把目前狀態交給面板 ---------- */
var last='';
function mpage(){return!!(window.LTModel&&LTModel.busyPage())||location.pathname.indexOf('modelSelect')>=0}
function tick(){if(gone)return;var r=roleNow();if(r&&r!==ROLE){dispose();rearm();return}
 var on=!!r&&location.pathname.indexOf('historySelect')<0;root.hidden=!on;if(!on||mpage())return;watch();settle();sweep();if(window.LTModel)LTModel.tick();
 var c=derive(),items=c.m.a.slice(-40).map(function(m,i,a){if(isUser(m)){var d=tx(m,'.rvs-s');return{r:'u',t:uText(m),h:tx(m,'.rvs-c'),x:!d}}if(m.querySelector('.sys-kind-model-error'))return{r:'a',e:1,b:[{k:'p',t:'（AI 這次沒有寫出內容，可以按「重說」。）'}]};return{r:'a',b:parseMsg(m)}}).filter(function(x){return x.r==='u'?x.t:x.b.length});
 var o={t:'state',len:LEN!=null?LEN:c.s&&c.s.ln||0,s:c.s,got:c.got||[],no:c.no||[],noEv:c.noEv,missed:c.missed,busy:c.b||going,items:items},k=JSON.stringify(o);if(k===last)return;last=k;if(ready)post(o);
 if(c.s){cap.textContent=line(c.s).replace(/｜/g,' ')+'　油'+c.s.f+' 水'+c.s.w+' 食'+c.s.e;if(car)try{car.contentWindow.postMessage(view(c.s),OR)}catch(e){}}}
function onMsg(e){var d=e.data;if(!d||e.origin!==OR)return;if(car&&e.source===car.contentWindow&&d.rvc===1){last='';return}if(e.source!==frame.contentWindow)return;
 if(typeof d.t==='string'&&d.t.indexOf('model:')===0){if(window.LTModel)LTModel.handle(d);else post({t:d.t==='model:pick'?'model:res':d.t,ok:false,err:'模型切換還沒載入，請稍後再試'});return}
 if(d.rvs!==1)return;if(d.t==='hello'){ready=true;clearTimeout(failT);fail.hidden=true;last='';tick();if(window.LTModel)setTimeout(function(){LTModel.handle({t:'model:cur?'})},600)}else if(d.t==='say')ship(String(d.text||''));else if(d.t==='redo')redo();else if(d.t==='len'){LEN=d.v?1:0;try{localStorage.setItem('rvs_len',LEN)}catch(x){}last='';tick()}else if(d.t==='min')setOpen(false)}
addEventListener('message',onMsg);
function dispose(){if(gone)return;gone=true;clearInterval(timer);clearTimeout(failT);eye.disconnect();removeEventListener('message',onMsg);removeEventListener('click',onTap,true);root.remove();css.remove();delete window.RVS}
/* 站內換卡：新卡的啟動碼可能在舊載入器還在時就跑過了，補跑一次 */
function rearm(){var n=0,t=setInterval(function(){if(++n>40){clearInterval(t);return}var a=[].slice.call(doc.querySelectorAll('img[onerror*="_LOADER"],img[onerror*="_MODE"]')).filter(function(i){return i.parentElement&&vis(i.parentElement)&&i.getAttribute('onerror').indexOf('RVS_LOADER')<0});if(!a.length)return;clearInterval(t);var i=a[a.length-1],h=i.getAttribute('onerror');i.removeAttribute('onerror');i.setAttribute('onerror',h);i.src='data:,'+Date.now()},500)}
window.RVS={ver:'1.0',dispose:dispose,derive:derive,judge:judge,open:setOpen};
doc.body.appendChild(root);load();setOpen(true);
(function(){function at(){LTModel.attach({send:post,hide:function(){setOpen(false)}})}if(window.LTModel)return at();var s=el('script');s.src=BASE+'story/lt-model.js?v=2';s.onload=function(){if(!gone)at()};doc.head.appendChild(s)})();
/* 平台重新載入卡片會換一個新的 luna，所以每次巡視都重新註冊 */
function hook(){var L=window.luna;if(!gone&&roleNow()===ROLE&&L&&typeof L.beforeSend==='function')L.beforeSend(safe)}function safe(t){try{return judge(t)}catch(e){return t}}hook();
timer=setInterval(function(){try{hook();tick()}catch(e){if(window.RVS)window.RVS.err=e.message}},600);
