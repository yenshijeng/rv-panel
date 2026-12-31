/* 末日房車・劇情面板：只負責顯示與輸入。判定、入帳都在載入器，狀態由它送來 */
(function(){
var ART=typeof I!=='undefined'?I:{};
var $=function(i){return document.getElementById(i)},S=null,D={items:[]},busy=false,sent='',sentAt=0,inn=null,note='',HOST=/^https?:\/\/(localhost|127\.)/.test(location.origin)?location.origin:'https://lunatalk.ai',car=document.querySelector('#car iframe'),OWN=location.origin;
function post(m){if(parent!==window)parent.postMessage(Object.assign({rvs:1},m),HOST)}
function mk(p,t,x,c){var e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;if(p)p.appendChild(e);return e}
function say(t){t=String(t||'').trim();if(!t)return;if(busy||!S){tip('AI 還在回覆，請稍候。',1);return}sent=t;sentAt=Date.now();busy=true;note='';tab('mid');post({t:'say',text:t});ops();stream(true)}
function tip(t,x){$('hint').textContent=t;$('hint').className=x?'x':''}
function tab(m){$('app').dataset.m=m;[].forEach.call($('tabs').children,function(b){b.className=b.dataset.m===m?'on':''})}
$('tabs').onclick=function(e){var b=e.target.closest('button');if(b){tab(b.dataset.m);if(b.dataset.m==='mid')end()}};
/* ---------- 劇情 ---------- */
function who(n){for(var i=0;i<10;i++){var p=RV.person(i);if(p&&(p.n===n||n.length>1&&p.n.indexOf(n)>=0))return p}return null}
function face(p,n){var f=who(n),e;if(f&&ART[f.k+'_f']){e=mk(p,'img');e.src=ART[f.k+'_f'];e.alt=''}else mk(p,'i',n.slice(0,1))}
function end(){var b=$('st'),u=b.querySelectorAll('.u'),z=u[u.length-1];if(!z){b.scrollTop=0;return}b.scrollTop=z.getBoundingClientRect().top-b.getBoundingClientRect().top+b.scrollTop-10}
var away=false;$('st').addEventListener('wheel',function(){away=true},{passive:true});$('st').addEventListener('touchmove',function(){away=true},{passive:true});
var sig='';
function stream(force){var b=$('st'),keep=b.scrollTop,L=D.items.slice(),lu=L.filter(function(x){return x.r==='u'}).pop(),wait=busy&&sent&&!(lu&&lu.t===sent);if(wait)L.push({r:'u',t:sent,w:1});
 var k=JSON.stringify([L,busy,D.got,D.no]);if(k===sig&&!force)return;sig=k;b.textContent='';
 L.forEach(function(x,i){if(x.r==='u'){var u=mk(b,'div',null,'u');mk(u,'div',x.t);if(x.h&&x.h!=='物資沒有變化')mk(u,'small',x.h);else if(x.x&&!x.w)mk(u,'small','這一句沒有生效','x');return}
  var a=mk(b,'div',null,'a');x.b.forEach(function(p){if(p.k==='st')mk(a,'div',p.t,'t');else if(p.k==='d'){var m=/^[【〔［\[〖]\s*([^】〕］\]〗]{1,12})\s*[】〕］\]〗]\s*([\s\S]*)$/.exec(p.t);if(!m){mk(a,'p',p.t);return}var d=mk(a,'div',null,'d');face(d,m[1]);var s=mk(d,'div');mk(s,'b',m[1]);s.appendChild(document.createTextNode(m[2]))}else if(p.k==='p'||p.k==='col')mk(a,'p',p.t)});
  if(i===L.length-1&&!busy){if(D.got&&D.got.length)mk(a,'div',D.got.join('　'),'got');if(i>0){var rd=mk(a,'button','重說','redo');rd.onclick=function(){if(rd.dataset.ok){rd.disabled=true;busy=true;post({t:'redo'});ops();hint();return}rd.dataset.ok=1;rd.textContent='確定要換掉這則回覆？再按一次';setTimeout(function(){if(rd.isConnected&&!rd.disabled){delete rd.dataset.ok;rd.textContent='重說'}},5000)}}}});
 if(busy)mk(b,'p','…','none');if(force)away=false;if(away)b.scrollTop=keep;else end()}
/* ---------- 選項 ---------- */
function ops(){var o=$('ops');o.textContent='';o.scrollLeft=0;$('go').disabled=busy||!S;if(!S)return;
 RV.opts(S).forEach(function(x){var b=mk(o,'button',x[0]);if(x[2])mk(b,'small',x[2]);b.disabled=busy;b.onclick=function(){say(x[1])}});
 var z=D.items[D.items.length-1];if(z&&z.r==='a'&&!busy)z.b.filter(function(p){return p.k==='btn'}).slice(0,3).forEach(function(p){var b=mk(o,'button',p.t.replace(/^\s*\d+[.、．]\s*/,''),'ai');b.onclick=function(){say(p.s)}});
 }
var busyAt=0;function hint(){var v=$('in').value;if(!busy)busyAt=0;else if(!busyAt)busyAt=Date.now();if(note)return tip(note,1);if(busy)return tip('等回覆寫完……'+(busyAt&&Date.now()-busyAt>45000?'（有點久，可以回聊天看看）':''));if(!S)return tip('正在讀取進度……');if(v.trim())return tip(RV.preview(S,v));if(D.missed)return tip('上一句沒有附上判定，物資和進度都沒有變，可以再說一次。',1);if(D.no&&D.no.length)return tip('沒有入帳：'+D.no.join('、'));var ev=RV.evInfo(S);tip(ev?'眼前的事：'+ev.t+'。可以按按鈕，也可以打自己的辦法。':S.ph==='end'?'結局：'+RV.FIN[S.fin]+'。想說什麼還是可以繼續聊'+(S.fin===5?'。':'，也可以把車開回路上。'):S.ph==='over'?'這一局結束了。想重新開始，請回聊天開新對話。':'')}
/* ---------- 兩側 ---------- */
var IC={f:'油',w:'水',e:'食物',p:'零件',m:'藥',hp:'體力',car:'車況'};
function side(){var s=S;$('when').textContent=RV.line(s);var r=$('res');r.textContent='';Object.keys(IC).forEach(function(k){var n=(s.crew.length+1)*3,x=mk(r,'span',IC[k],s[k]<({f:20,w:n,e:n,p:0,m:0,hp:40,car:40})[k]?'lo':'');mk(x,'b',s[k])});if(s.wp&1){var x=mk(r,'span','子彈');mk(x,'b',s.am)}
 var ps=RV.parts(s).concat(RV.paintPart(s)),can=['wild','stn','camp','route'].indexOf(s.ph)>=0;$('binfo').textContent='零件 '+s.p+'。'+(can?'按下去會變成你說的一句話，也可以自己打字說要裝什麼。':'現在不方便動車子。');var g=$('build');g.textContent='';ps.forEach(function(p){var b=mk(g,'button',p.n);mk(b,'small',p.on?'已裝上':p.at+'，零件 '+p.cost);mk(b,'small',p.need&&!p.on?p.need:p.use);b.disabled=busy||p.on||!p.ok;b.onclick=function(){say(p.say)}});
 g=$('fix');g.textContent='';var b=mk(g,'button','修車');mk(b,'small','零件 2');b.disabled=busy||s.p<2||s.car>=100;b.onclick=function(){say('我修一下車子。')};b=mk(g,'button','包紮');mk(b,'small','藥 1');b.disabled=busy||!s.m||s.hp>=100;b.onclick=function(){say('我幫自己包紮，用一份藥。')};
 g=$('crew');g.textContent='';if(!s.crew.length)mk(g,'p','只有你一個人。');s.crew.forEach(function(k,i){var c=RV.person(k);per(g,c,RV.bond(s.rel[i])+(RV.ready(s,i)?'，願意更進一步':''),s.rel[i],'能幫上：'+c.help,RV.front(s).indexOf(k)>=0?'今晚輪到她睡前座':'')});
 $('metb').hidden=s.ph!=='meet';g=$('met');g.textContent='';if(s.ph==='meet'){var c=RV.person(s.who);per(g,c,s.met[s.who]===1?'之前遇過':'剛遇到',null,'能幫上：'+c.help,'要承擔：'+c.cost.replace(/佔 60 kg/,'很重'))}
 $('trip').textContent=s.fin?'結局：'+RV.FIN[s.fin]+'。走了 '+s.stop+' 站，'+s.day+' 天。':(s.wp?'往'+RV.DST[s.dst]+'。':'還沒決定要去哪裡。')+(s.end>98?'第 '+s.stop+' 站，沒有終點。':'第 '+s.stop+' 站，終點在第 '+s.end+' 站。')+(s.tun===1?'紀錄本裡記著隧道的位置。':'')+'床睡得下 '+RV.seats(s)+' 位，連前座最多載 '+RV.most(s)+' 位。';
 $('wps').textContent=RV.WPN.filter(function(_,i){return s.wp>>i&1}).join('、')||'空的。';g=$('notes');g.textContent='';if(!s.nt.length)mk(g,'li','還沒有要記的事。','none');s.nt.forEach(function(t){mk(g,'li',t)})}
function per(g,c,t,v,x1,x2){var p=mk(g,'div',null,'per');if(ART[c.k+'_f']){var m=mk(p,'img');m.src=ART[c.k+'_f'];m.alt=''}var x=mk(p,'div');mk(x,'b',c.n);mk(x,'span',c.a+' 歲，'+c.j);mk(x,'span',t);if(x1)mk(x,'span',x1);if(x2)mk(x,'span',x2);if(v!=null){x.style.flex='1';var r=mk(x,'div',null,'bar');mk(r,'i').style.width=v+'%'}}
function paint(){if(S)try{car.contentWindow.postMessage(RV.view(S,inn),OWN)}catch(e){}}
$('inn').onclick=function(){if(!S)return;inn=!RV.view(S,inn).V;$('inn').textContent=inn?'看車外':'看車內';paint()};
[].forEach.call($('len').children,function(b,i){b.onclick=function(){D.len=i;lens();post({t:'len',v:i})}});
function lens(){[].forEach.call($('len').children,function(b,i){var on=(D.len||0)===i;b.className=on?'on':'';b.setAttribute('aria-pressed',on);b.textContent=['標準','長'][i];mk(b,'small',RV.LEN[i][0]+' 字起')})}
/* ---------- 收訊 ---------- */
var key='',ph='';
addEventListener('message',function(e){var d=e.data;if(!d)return;if(e.source===car.contentWindow&&d.rvc===1){paint();return}if(e.source!==parent||e.origin!==HOST||parent===window)return;
 if(typeof d.t==='string'&&d.t.indexOf('model:')===0){if(window.LTModelUI)LTModelUI.handle(d);return}if(d.rvs!==1)return;
 if(d.t==='note'){note=d.s;busy=false;sent='';if(d.back&&!$('in').value)$('in').value=d.back;ops();stream(true);hint();return}
 if(d.t==='busy'){busy=d.on;hint();return}
 if(d.t!=='state')return;D=d;if(d.busy)note='';busy=d.busy||sentAt&&Date.now()-sentAt<1500;if(!d.busy&&busy)setTimeout(function(){busy=D.busy;all()},1600);S=d.s;all()});
var pt0=null;function all(){if(!busy)sent='';if(S&&S.ph!==ph){ph=S.ph;inn=null;$('inn').textContent=RV.view(S,null).V?'看車外':'看車內'}if(S&&S.pt!==pt0){if(pt0!=null&&S.pt){inn=false;$('inn').textContent='看車內'}pt0=S.pt}if(S){side();lens();paint()}ops();stream();hint()}
$('go').onclick=function(){var t=$('in').value;if(busy||!S)return;$('in').value='';say(t)};
$('in').oninput=function(){note='';hint()};$('in').onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();$('go').onclick()}};
/* 手機鍵盤跳出來時收起車子，把空間讓給劇情 */
$('in').onfocus=function(){if(innerWidth<=1000&&matchMedia('(pointer:coarse)').matches){$('app').classList.add('typing');setTimeout(end,250)}};$('in').onblur=function(){setTimeout(function(){$('app').classList.remove('typing')},150)};
$('back').onclick=function(){post({t:'min'})};
if(window.LTModelUI)LTModelUI.init({post:post,mount:$('tools'),before:$('back'),toast:function(t){note=t;hint()},busy:function(){return busy},recommend:[{family:'DeepSeek V4 Flash',line:'凌波',note:'測試時用的模型，無限卡可用'},{family:'Claude Sonnet 4.5',line:'凌波',note:'對話自然，無限卡可用'}]});
setInterval(hint,1000);if(parent===window)tip('這一頁要在 LunaTalk 的聊天裡打開。',1);else post({t:'hello'});
})();
