/* 聊天頁介面：車圖釘在上方，選項放在輸入框上方。原生聊天不動。 */
var doc=document,BASE=window.RVC_BASE||'https://yenshijeng.github.io/rv-panel/',OR=new URL(BASE).origin;
var roleNow=function(){return new URL(location.href).searchParams.get('roleId')||''},ROLE=roleNow(),gone=false,open=true,inn=null,ready=false,timer;
var vis=function(e){return e.getClientRects().length>0},q1=function(s){return[].slice.call(doc.querySelectorAll(s)).filter(vis)[0]};
function el(t,c,p,x){var e=doc.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(p)p.appendChild(e);return e}
var css=el('style','',doc.head);css.textContent='.rvc{position:fixed;z-index:30;font:15px/1.5 "Noto Sans TC","Microsoft JhengHei",sans-serif;color:#eee6d8;box-sizing:border-box}.rvc *{box-sizing:border-box}.rvc[hidden]{display:none!important}'
+'.rvc button{font:inherit;color:inherit;cursor:pointer;background:#332d27;border:1px solid #6a5c4c;border-radius:8px;min-height:40px;padding:5px 12px;text-align:left}.rvc button:disabled{opacity:.45;cursor:default}.rvc button:focus-visible{outline:2px solid #ffd58a}'
+'.rvc-top{background:#1d1a17;border-bottom:1px solid #51473c;overflow:hidden}.rvc-top iframe{display:block;width:100%;border:0;pointer-events:none}.rvc-tap{position:absolute!important;inset:0;background:none!important;border:0!important;border-radius:0!important}'
+'.rvc-hud{position:relative;display:flex;gap:3px 9px;align-items:center;padding:4px 6px 4px 10px;font-size:12.5px;color:#c9bcaa;background:#1d1a17;pointer-events:none}.rvc-hud span{white-space:nowrap}.rvc-hud span b{color:#fff;font-weight:600;margin-left:2px}.rvc-hud .lo b{color:#ff9a7a}.rvc-hud button{pointer-events:auto;margin-left:auto;min-height:32px;padding:2px 8px;font-size:12.5px;white-space:nowrap}'
+'textarea.rvc-hide{color:transparent!important;-webkit-text-fill-color:transparent!important;caret-color:transparent!important}'
+'.rvc-dock{background:rgba(29,26,23,.96);border-top:1px solid #51473c;padding:8px 10px}.rvc-pre{font-size:13.5px;color:#ffcf8f;padding:0 2px 5px}.rvc-pre:empty{display:none}.rvc-op{display:flex;flex-wrap:wrap;gap:6px}.rvc-op button small{display:block;font-size:12px;color:#c3b6a3}'
+'.rvc-gar{background:#25211d;border:1px solid #6a5c4c;border-radius:0 0 10px 10px;padding:12px;overflow:auto}.rvc-gar h4{margin:0 0 6px;font-size:16px}.rvc-gar p{margin:4px 0 10px;font-size:14px;color:#c3b6a3}.rvc-gar .g{display:grid;grid-template-columns:1fr 1fr;gap:6px}.rvc-gar small{display:block;font-size:12.5px;color:#c3b6a3}';
var top=el('div','rvc rvc-top',doc.body),fr=el('iframe','',top),tap=el('button','rvc-tap',top),hud=el('div','rvc-hud',top),dock=el('div','rvc rvc-dock',doc.body),pre=el('div','rvc-pre',dock),box=el('div','rvc-op',dock),gar=el('div','rvc rvc-gar',doc.body);
gar.hidden=true;tap.setAttribute('aria-label','打開改裝與維修');fr.title='你的車';fr.setAttribute('aria-hidden','true');fr.src=BASE+'chat/car.html?_='+Date.now();
function isUser(e){return e.classList.contains('is-user')||e.getAttribute('data-lt-role')==='user'}
function msgs(){var a=[].slice.call(doc.querySelectorAll('.message-item,[data-lt="message"]')).filter(function(e){return!e.matches('.summary-message,.is-system-only')&&!e.closest('.summary-message')&&!(e.parentElement&&e.parentElement.closest('.message-item,[data-lt="message"]'))});
 if(a.some(vis))a=a.filter(vis);for(var i=a.length-1;i>=0;i--)if(a[i].querySelector('.rvc-op0'))return{op:true,a:a.slice(i+1)};return{op:false,a:a}}
function busy(){if(doc.querySelector('[data-lt="send"].is-stop,[data-lt="send"].cv2-state-stop'))return true;return[].some.call(doc.querySelectorAll('uni-text span'),function(e){var t=e.textContent.trim();return t==='思考中'||/^正在回[覆复]/.test(t)})}
/* 平台會省略畫面外訊息的顯示，innerText 會是空的，所以用 textContent 自己組 */
function plain(n){var t='';(function w(x){if(x.nodeType===3){t+=x.nodeValue;return}if(x.nodeType!==1||x.matches('pre,script,style,.rvc-s,.rvc-c,.thinking-panel,.message-actions,.action-buttons'))return;var b=/^(P|DIV|BR|LI|UNI-VIEW)$/.test(x.tagName);if(b)t+='\n';[].forEach.call(x.childNodes,w);if(b)t+='\n'})(n);return t}
/* 平台會漏標「已完成」：這次開頁後送出的訊息超過 24 則，版面規則就會輪流失效並不停重畫。
   照平台重新整理後的樣子補上標記；找不到清單就略過，由 tidy 遮住。 */
var page=null,pageAt=0;
function list(){if(page){if(!page.isUnmounted&&page.data&&Array.isArray(page.data.talkList))return page.data.talkList;page=null}
 if(Date.now()-pageAt<3000)return[];pageAt=Date.now();try{(function w(v,d){if(page||!v||typeof v!=='object'||d>400)return;var c=v.component;if(c){if(c.data&&Array.isArray(c.data.talkList)&&!c.isDeactivated){page=c;return}w(c.subTree,d+1)}if(v.suspense)w(v.suspense.activeBranch,d+1);if(Array.isArray(v.children))v.children.forEach(function(x){w(x,d+1)})})({component:doc.querySelector('#app').__vue_app__._instance},0)}catch(e){}
 return page?page.data.talkList:[]}
function settle(){list().forEach(function(m){if(m&&m.type===1&&m.serverAccepted&&!m.chatFinish)m.chatFinish=true})}
/* 版面規則還沒套上時，判定資料會露出來：在畫面畫出來之前換成標籤 */
function tidy(e){var w=doc.createTreeWalker(e,4),n,s=null,z=null;while(n=w.nextNode()){if(!s&&n.nodeValue.indexOf(TK)>=0)s=n;if(s&&n.nodeValue.indexOf(TE)>=0){z=n;break}}if(!s||!z)return;
 var g=doc.createRange();g.setStart(s,s.nodeValue.indexOf(TK));g.setEnd(z,z.nodeValue.indexOf(TE)+TE.length);var m=g.toString().match(/〔([^〔〕]*)〕\s*〔([^〔〕]*)〕/);g.deleteContents();if(!m)return;
 var a=el('span','rvc-s',null,m[1]),b=el('span','rvc-c',null,m[2]);a.style.display='none';b.style.cssText='display:block;margin:0 0 6px;padding:2px 10px;border-radius:8px;background:#3a2c1c;color:#ffcf8f;font-size:13px';g.insertNode(b);g.insertNode(a);
 for(var x=b.nextSibling,y;x&&(x.nodeName==='BR'||x.nodeType===3&&!x.nodeValue.trim());x=y){y=x.nextSibling;x.remove()}}
function sweep(){if(gone||roleNow()!==ROLE)return;[].forEach.call(doc.querySelectorAll('.message-item.is-user,[data-lt="message"][data-lt-role="user"]'),function(e){if(e.textContent.indexOf(TK)>=0)tidy(e.querySelector('.message-bubble,.msg-content-wrap')||e)})}
var eye=new MutationObserver(function(){try{sweep()}catch(e){}}),eyeOn=null;
function watch(){var t=[].slice.call(doc.querySelectorAll('.talk-list')).filter(vis)[0];if(t&&t!==eyeOn){eye.disconnect();eyeOn=t;eye.observe(t,{childList:true,subtree:true,characterData:true});sweep()}}
/* 狀態只從聊天讀：最後一則玩家訊息裡、檢查碼正確的那一份 */
function state(){var m=msgs(),i,x,d,ai=null;for(i=m.a.length-1;i>=0;i--){if(!isUser(m.a[i])){if(!ai)ai=m.a[i];continue}x=m.a[i].querySelectorAll('.rvc-s');for(var j=x.length-1;j>=0;j--){d=dec(x[j].textContent);if(d){var c=m.a[i].querySelector('.rvc-c'),b=ai&&(ai.querySelector('.message-bubble,.msg-content-wrap')||ai);return{s:d,ai:b?{t:plain(b),chip:c?c.textContent:null}:null}}}}
 return m.op||m.a.length?{s:start(),ai:null}:null}
var s00;function start(){return s00||(s00=fresh())}
var lastOut='',TK='[['+'RVC]]',TE='[['+'/RVC]]';
/* 平台只給 50 毫秒：打字時先算好，送出時直接用 */
var armed={t:'',at:0,out:''};
function arm(t){t=String(t||'');if(!t.trim()||gone){armed.t='';return}var keepLast=lastOut;armed.t='';var o=judge(t);lastOut=keepLast;if(o!==t)armed={t:t,at:Date.now(),out:o}}
function onSend(t){if(mine&&t===mine)return t;if(typeof t==='string'&&armed.t&&armed.t.trim()===t.trim()&&Date.now()-armed.at<1500&&roleNow()===ROLE){lastOut=armed.out;armed.t='';return lastOut}return judge(t)}
function judge(t){try{if(gone||roleNow()!==ROLE||typeof t!=='string'||t===lastOut)return t;
 sweep();var c=state();if(!c)return t;t=t.split('[[').join('「').split(']]').join('」').replace(/[〔〕]/g,'').replace(/【(結果|不算數|更正|寫法|現在|判定)】/g,'');
 var r=turn(c.s,t,c.ai);return lastOut=TK+'〔'+r.code+'〕〔'+r.chip+'〕\n'+r.brief+'\n'+TE+'\n\n'+t}catch(e){window.RVC&&(window.RVC.err=e.message);return t}}
/* 先組好、塞進輸入框、再按送出（和全畫面版同一招），不靠平台的 beforeSend 時限 */
var mine='',pass=false,going=false;
function sendBtn(){return q1('[data-lt="send"]')}
function put(ta,t){var L=window.luna;if(L&&L.input&&L.input.set)L.input.set(t);if(ta.value!==t){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,t);ta.dispatchEvent(new Event('input',{bubbles:true}))}}
function ship(t){var ta=q1('textarea.uni-textarea-textarea');if(!ta||going||busy()||!t.trim())return;var o=judge(t);if(o===t){pre.textContent='判定還沒準備好，這句先沒送出。';return}
 going=true;mine=o;ta.classList.add('rvc-hide');put(ta,o);var n=0;
 var end=function(ok){going=false;ta.classList.remove('rvc-hide');if(!ok&&ta.isConnected&&ta.value===o){put(ta,t);lastOut='';pre.textContent='沒有送出去，請再按一次送出。'}};
 var go=function(){if(gone)return end(true);if(!ta.isConnected||ta.value!==o)return end(true);if(++n>12)return end(false);if(!busy()&&(n===1||n%4===0)){var b=sendBtn();if(b){pass=true;try{b.click()}finally{pass=false}}}setTimeout(go,n===1?250:200)};setTimeout(go,120)}
function onTap(e){if(gone||pass||roleNow()!==ROLE)return;var b=e.target.closest&&e.target.closest('[data-lt="send"]');if(!b||busy())return;var ta=q1('textarea.uni-textarea-textarea');if(!ta||!ta.value.trim()||(mine&&ta.value===mine))return;if(top.hidden)return;e.preventDefault();e.stopImmediatePropagation();ship(ta.value)}
addEventListener('click',onTap,true);
function fill(t){var ta=q1('textarea.uni-textarea-textarea');if(!ta||busy()||going)return;if(ta.value.trim()&&!opts(state().s).some(function(o){return o[1]===ta.value})){pre.textContent='輸入框裡還有你打的字，先送出或清掉。';return}
 ship(t);inn=null;gar.hidden=true}
var IC={f:'油',w:'水',e:'食',p:'零件',hp:'體',car:'車'},lastK='';
function paint(c){var s=c.s,b=busy()||going,night=s.ph==='wild'||s.ph==='camp',tun=['exit','trunk','radio','route'].indexOf(s.ph)>=0,V=inn==null?night||s.ph==='trunk'||s.ph==='radio':inn;
 var d={rvc:1,t:tun&&!(V&&s.wp)&&s.ph!=='trunk'?'tunnel':tun?'road':s.ph==='wild'?'road':PK[s.pl],nite:night,V:V&&!(tun&&!s.wp),S:s.S,wp:s.wp,car:s.car,crew:s.crew.map(function(i){return CH[i].k}),meet:s.ph==='meet'?CH[s.who].k:''};
 if(d.t==='road'&&tun&&!s.wp)d.t='tunnel';
 var k=JSON.stringify([d,s,b,open,innerWidth]);if(k===lastK)return;lastK=k;if(ready)fr.contentWindow.postMessage(d,OR);
 hud.textContent='';Object.keys(IC).forEach(function(x){var e=el('span',s[x]<(x==='f'?20:x==='p'?-1:x==='hp'||x==='car'?40:(s.crew.length+1)*3)?'lo':'',hud,IC[x]);el('b','',e,s[x])});if(s.wp&1){var g=el('span','',hud,'彈');el('b','',g,s.am)}
 var h=el('button','',hud,open?'收起':'看車');h.onclick=function(){open=!open;lastK='';tick()};
 box.textContent='';if(s.ph==='end'){el('div','',box,'第一站試玩到這裡。想說什麼還是可以繼續聊。')}else opts(s).forEach(function(o){var n=el('button','',box,o[0]);if(o[2])el('small','',n,o[2]);n.disabled=b;n.onclick=function(){fill(o[1])}});
 garage(s,b)}
function garage(s,b){gar.textContent='';el('h4','',gar,'改裝與維修');el('p','',gar,(s.wp?'車內牆上：'+WPN.filter(function(_,i){return s.wp>>i&1}).join('、')+'。':'')+'零件 '+s.p+'，藥 '+s.m+'。'+(canInstall(s)?'按下去會直接變成你說的一句話。':'現在不方便動車子。'));
 var g=el('div','g',gar);parts(s).forEach(function(x){var n=el('button','',g,x.n);el('small','',n,x.on?'已裝上':x.at+'，零件 '+x.cost);n.disabled=b||x.on||!x.ok;n.onclick=function(){fill(x.say)}});
 var a=el('button','',g,'修車');el('small','',a,'零件 2');a.disabled=b||s.p<2||s.car>=100;a.onclick=function(){fill('我修一下車子。')};a=el('button','',g,'包紮');el('small','',a,'藥 1');a.disabled=b||!s.m||s.hp>=100;a.onclick=function(){fill('我幫自己包紮，用一份藥。')};
 a=el('button','',g,inn?'看車外':'看車內');a.onclick=function(){inn=!inn;lastK='';tick()};a=el('button','',g,'關閉');a.onclick=function(){gar.hidden=true}}
tap.onclick=function(){gar.hidden=!gar.hidden};
/* 位置：貼著標題列下方與輸入框上方，並替聊天內容讓出空間 */
var pad=el('style','',doc.head),padK='';
function place(){var ta=q1('textarea.uni-textarea-textarea');if(!ta)return false;var ls=ta.closest('.main-chat-panel'),L,R,T,B;
 if(ls){var a=ls.querySelector('.message-list-area'),bx=ls.querySelector('.box-2');if(!a||!bx)return false;var r=a.getBoundingClientRect();L=r.left;R=r.width;T=r.top;B=bx.getBoundingClientRect().top}
 else{var c=ta.closest('.chat-bottom'),n=q1('.fui-nav__bar');if(!c)return false;L=0;R=innerWidth;T=n?Math.max(0,n.getBoundingClientRect().bottom):0;B=c.getBoundingClientRect().top}
 var ih=open?Math.round(Math.min(R*(530/1344),(B-T)*.36)):0;fr.style.height=ih+'px';fr.style.display=open?'block':'none';tap.style.height=ih+'px';tap.style.display=open?'':'none';
 [top,dock,gar].forEach(function(e){e.style.left=L+'px';e.style.width=R+'px'});top.style.top=T+'px';dock.style.bottom=innerHeight-B+'px';var th=top.offsetHeight;gar.style.top=T+th+'px';gar.style.maxHeight=Math.max(120,B-T-th-10)+'px';
 var k=[th,dock.offsetHeight].join();if(k!==padK){padK=k;pad.textContent='.talk-list{padding-top:'+(th+8)+'px!important;padding-bottom:'+(dock.offsetHeight+12)+'px!important}'}return true}
function missed(){var a=msgs().a.filter(isUser),z=a[a.length-1];return!!z&&!z.querySelector('.rvc-s')&&z.textContent.indexOf(TK)<0}
var was=false,seenN=-1,follow=0;
/* 剛送出時確保畫面跟到最底；玩家自己捲動就停手 */
function scroller(){var a=q1('.message-list-area');if(!a)return doc.scrollingElement;var l=[a].concat([].slice.call(a.querySelectorAll('.uni-scroll-view')));return l.filter(function(e){return/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+5})[0]||a}
function keep(b){var n=msgs().a.filter(isUser).length;if(seenN>=0&&n>seenN)follow=Date.now();seenN=n;if(!follow)return;if(!b&&Date.now()-follow>3000){follow=0;return}var e=scroller();if(e.scrollHeight-e.scrollTop-e.clientHeight>60)e.scrollTop=e.scrollHeight}
function hands(){follow=0}['wheel','touchmove'].forEach(function(x){addEventListener(x,hands,{passive:true})});
function tick(){if(gone)return;var r=roleNow();if(r&&r!==ROLE){dispose();return}
 var on=!!r&&/chat\/chat/.test(location.pathname)&&!/historySelect|modelSelect/.test(location.pathname)||!!window.RVC_BASE,c;if(on){watch();settle();sweep()}c=on?state():null;on=!!c&&place();top.hidden=dock.hidden=!on;if(!on){gar.hidden=true;pad.textContent='';padK='';return}
 paint(c);place();keep(busy());var ta=q1('textarea.uni-textarea-textarea'),v=ta?ta.value:'';if(v.trim()&&!going)arm(v);if(!going)pre.textContent=busy()?'等回覆寫完……':v.trim()?preview(c.s,v):missed()?'上一句沒有附上判定，物資和進度都沒有變。可以再說一次，或回溯重來。':'';
 if(!was){was=true;setTimeout(function(){try{window.luna.scroll.toBottom()}catch(e){}},400)}}
function onMsg(e){if(e.source===fr.contentWindow&&e.data&&e.data.rvc===1){ready=true;lastK='';tick()}}
function dispose(){if(gone)return;gone=true;clearInterval(timer);eye.disconnect();removeEventListener('message',onMsg);removeEventListener('click',onTap,true);removeEventListener('wheel',hands);removeEventListener('touchmove',hands);[top,dock,gar,css,pad].forEach(function(e){e.remove()});delete window.RVC}
addEventListener('message',onMsg);
window.RVC={ver:'0.3',dispose:dispose,state:state,preview:function(t){return judge(t)}};
var tries=0;(function hook(){var L=window.luna;if(L&&typeof L.beforeSend==='function'){L.beforeSend(onSend);window.RVC.ok=true}else setTimeout(hook,++tries<60?500:3000)})();
timer=setInterval(function(){try{tick()}catch(e){if(window.RVC)window.RVC.err=e.message}},400);
