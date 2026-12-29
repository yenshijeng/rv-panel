const HOST='https://lunatalk.ai',IN=parent!==window,W=1344,H=768,$=i=>document.getElementById(i),st=$('st');
const post=m=>{if(IN)parent.postMessage(Object.assign({rv:1},m),HOST)};
const CF={road:'none',ruins:'brightness(.88) saturate(.85)',gas:'brightness(1.02) sepia(.08)',storm:'brightness(.86) sepia(.32)',rain:'brightness(.5) saturate(.75) hue-rotate(8deg)',camp:'brightness(.55) saturate(.9)',tunnel:'none'},NF='brightness(.4) saturate(.75) hue-rotate(8deg)';
const E={},pos=(e,x,y,w,h)=>{e.style.left=x/W*100+'%';e.style.top=y/H*100+'%';e.style.width=w/W*100+'%';e.style.height=h?h/H*100+'%':''};
const im=(k,p)=>{const e=new Image;e.src=I[k];e.alt='';p.insertBefore(e,p==st?$('eye'):null);return e},bg=im('bg_road',st),car=document.createElement('div');car.id='car';st.insertBefore(car,$('eye'));for(const k of ['base','rear1','rear2','rear3','body1','tire1','dmg','dmgA','interior','front1','roof1','roof2'])E[k]=im(k,car);const fire=im('fire',st),WE={};for(const k in WP)if(I['wp_'+k])WE[k]=im('wp_'+k,car);
const PE={},AR={};for(const k in P){const b=document.createElement('button');b.className='p';b.setAttribute('aria-label',P[k].n);const e=document.createElement('img');e.alt='';b.append(e);st.insertBefore(b,$('eye'));PE[k]=[b,e];b.onclick=()=>{if(G&&G.sc.night&&!wait()){const i=G.sc.ch.findIndex(c=>c.a[0]=='with'&&c.a[1]==k&&!c.d);if(i>=0)go(i)}};for(const s of ['_st','_si']){const i=new Image;i.onload=()=>{AR[k+s]=i.width/i.height;if(G)draw()};i.src=I[k+s]}}
const WPOS=[[396,318,108,90],[482,340,160,0]];
let inn=null,menu=true,role='',conv='',list=[],snaps={},busy=false,live='',where=null,recent=null,started=!IN,sentAt=0,fail='',form={name:'',look:'',job:''};
const FAC={};C.forEach(c=>FAC[c.n]=c.k);
/* ---------- 存檔 ---------- */
const key=()=>['rv',role,conv].join('|');
function save(){if(!G)return;const x={v:1,game:'rv',role,conv,at:Date.now(),G,snaps};if(IN&&!conv){fail='讀不到對話編號，這一局不會自動存檔。離開前請到「設定與存檔」匯出存檔碼。';return}
SV.put(key(),x).then(()=>{if(SV.bad)fail='這台裝置存不了檔，離開前請匯出存檔碼。'});if(IN)SV.encode({...x,snaps:{}}).then(c=>post({t:'bak',conv,code:c}))}
function adopt(x){load(x.G);snaps=x.snaps||{};menu=false;inn=null}
/* ---------- 給 AI 的內容 ---------- */
const MAINS=['一台一樣的車','設卡','大岔路','被趕出來的人','沒人收的信','念里程數的人','里程紀錄的主人','入口的規矩','空的村子','油價','追上來的人','桃源','南門，日出','回去的隧道'];
function who1(k,met){const c=P[k];return`${c.n}，女，${c.a} 歲，${c.j}，${met?'路上剛遇到，還不認識玩家':'與玩家的關係：'+stage(k)+(G.first[k]>(G.sc.hot?1:0)?'，已有親密關係':'')}。外型：${c.look}。個性：${c.ch}${(w=>w>0?'想去'+DEST[G.dest]:w<0?'不想去'+DEST[G.dest]:'對'+DEST[G.dest]+'沒有意見')(WANT[k][['city','haven','drive'].indexOf(G.dest)])}，因為${WHY[k]}。${G.sec[k]?'她已經告訴玩家：'+c.sec:''}${(z=>z&&!G.sc.hot?'你們一起經歷過：'+z:'')(G.sc.arc&&G.sc.arc[0]==k?arcOf(k).pre:arcOf(k).s)}${G.rel[k]>=LOVE[k].th&&!met?'感情上：'+c.love:''}`}
function brief(num){const s=G.sc,me=s.who||s.meet,o=[];o.push(`【旅程】第 ${G.day} 天${s.night?'，夜晚':''}｜${G.wild?'野外路邊，':''}${place()}｜第${'一二三'[chapter()-1]}章，第 ${G.stop} 站${G.end<900?'，共 '+G.end+' 站':''}${G.ph=='open'?'':'｜要去：'+DEST[G.dest]}`);
o.push(`【主角】${G.name||'玩家'}${G.look?'，'+G.look:''}${G.job?'，原本是'+G.job:''}。車主，開車的人。${G.iso?`主角來自另一個沒有末日的世界（跟現實的現代一樣），週五晚上開車穿過一條隧道來到這裡，不懂這裡的規矩。這是他的祕密，${(z=>z.length?'只有'+z.map(k=>P[k].n).join('、')+'知道，其他人不知道':'還沒有告訴任何人')(G.crew.filter(k=>G.told[k]))}；不要替他說破。`:''}${G.wp.length?`車內牆上掛著：${G.wp.map(k=>WP[k][0]+(k=='gun'?`（子彈 ${G.ammo} 發）`:'')).join('、')}。`:''}`);
o.push(`【車】老露營車｜${Object.keys(PART).filter(k=>G.S[k]).map(k=>PART[k][G.S[k]][0]).join('、')||'還沒改裝'}${G.car<50?'｜車身有破損':''}${G.w<n()*3?'｜水快沒了':''}${G.e<n()*3?'｜食物快沒了':''}${G.f<25?'｜油快沒了':''}`);
if(s.meet)o.push('【眼前的人】'+who1(s.meet,1));if(me&&G.crew.includes(me))o.push('【眼前的人】'+who1(me));
const rest=G.crew.filter(k=>k!=me);if(rest.length)o.push((s.hot?'【車上其他人，不在場】':'【同車】')+(s.hot?rest.map(k=>P[k].n).join('、'):rest.map(k=>who1(k)).join('\n')));if(!G.crew.length&&!s.meet)o.push('【同車】沒有人，主角獨自一人。');
o.push('【這一刻】'+(s.ai||s.title+'。'+s.text.replace(/\n/g,'')));
if(s.told)o.push('【寫法】這是主角第一次說出祕密，很重要。照她的反應慢慢演，400～700 字，她可以追問那個世界的小事。不要替主角說話。時間不變。停在她看著主角的時候。');else if(s.arc)o.push('【寫法】這是她的專屬劇情，很重要。照上面的結果，把過程和她的反應慢慢演出來，600～900 字，一定要有她自己的話。不要改結果，不要替主角說話。時間不變，不增減物資。結尾停在兩個人之間的一個小動作或一句話。');else if(!s.hot)o.push('【寫法】只演這一刻，300～600 字。結果已經決定，不要改，也不要讓主角重新選。時間不變，不增減物資。停在主角可以回應的地方。');
if(G.newconv)o.push('【注意】這是新開的對話，前面的旅程已經發生過。直接從這一刻接著寫，不要重演開場。');
return`[[RV]]#${num}\n${o.join('\n')}\n[[/RV]]`}
/* ---------- 送出 ---------- */
const wait=()=>!!(G&&G.pend);
function sendAI(line,pre){if(!IN){fail='這是單機預覽，沒有接 AI。';R();return}if(busy){fail='AI 還在回覆，請稍候。';R();return}
const num=G.n+1;snaps[num]=pre||JSON.stringify({...G});const ks=Object.keys(snaps).map(Number).sort((a,b)=>a-b);while(ks.length>10)delete snaps[ks.shift()];
G.n=num;G.sc.ns=(G.sc.ns||[]).concat(num);G.sc.say=Object.assign(G.sc.say||{},{[num]:line});G.pend=num;G.last=brief(num)+'\n\n'+line;G.newconv=0;live='';fail='';sentAt=Date.now();save();post({t:'fill',n:num,text:G.last});R()}
function autoSend(a){const L=G.mode||'key',s=G.sc;if(L=='hand')return false;if(s.hot||s.meet&&a!='back')return true;if(a=='opt'&&s.arc)return true;if(L=='love')return false;if(a=='fin'||a=='chat'||a=='flirt'||a=='tell'||a=='homew'||a=='askgo')return true;return a=='opt'&&(MAINS.includes(s.title)||/夜晚：/.test(s.title)&&G.crew.length>0&&!!s.who)}
function lineOf(t,a){const s=G.sc;if(s.meet)return'我停下車，看著她。';if(s.hot)return'我靠近她。';if(a=='chat')return`我在${P[s.who].n}旁邊坐下，跟她聊了起來。`;if(a=='flirt')return`我靠近${P[s.who].n}。`;if(a=='tell')return`我告訴${P[s.who].n}，我是從哪裡來的。`;if(a=='askgo')return`我問${P[s.who].n}，要不要跟我一起走。`;if(a=='fin'||a=='homew')return'（抵達。請演出這個結局。）';return`我選擇：${t}。`}
function go(i){if(wait())return;const c=G.sc.ch[i];if(!c||c.d)return;inn=null;fail='';const pre=JSON.stringify(G),was=G.sc;act(i);if(G.over=='restart'){G=null;snaps={};menu=true;R();return}save();if(IN&&G.sc!==was&&autoSend(c.a[0]))sendAI(lineOf(c.t,c.a[0]),pre);else R();$('bar').scrollIntoView({block:'start'})}
/* ---------- 收到聊天頁的狀態 ---------- */
let chain=Promise.resolve();
async function onState(d){if(!d.list.length&&!d.op)return;list=d.list;const id=d.role+'|'+d.conv;
if(where!==id){where=id;role=d.role;conv=d.conv;G=null;snaps={};menu=true;$('ask').hidden=true;let x=conv?await SV.get(key()):null;if(!x&&d.bak)x=await SV.decode(d.bak).catch(()=>null);if(x&&x.role==role&&x.G)adopt(x);else recent=await SV.recent(role,conv);started=true}
if(G){const max=list.reduce((m,x)=>Math.max(m,x.n||0),0);
if(max>G.n&&max-G.n<3){while(G.n<max){G.n++;G.sc.ns=(G.sc.ns||[]).concat(G.n)}}
if(G.pend&&list.some(x=>x.n==G.pend&&x.t)){G.ack=Math.max(G.ack,G.pend);G.pend=0;live='';save()}
else if(!G.pend&&max>G.ack){G.ack=max;save()}
else if(!G.pend&&G.ack>max&&!G.newconvAck&&$('ask').hidden)rewind(max)}
R();arm()}
function rewind(max){const k=Object.keys(snaps).map(Number).filter(x=>x>max).sort((a,b)=>a-b)[0],can=k&&k<=max+3;ask(can?'對話往回走了。旅程要一起退回去嗎？':'對話往回走了，但是超過能退回的範圍。',[...(can?[['退回那時候',()=>{load(JSON.parse(snaps[k]));G.n=max;G.ack=max;G.pend=0;for(const q in snaps)if(+q>=k)delete snaps[q];save()}]]:[]),['旅程不變，繼續',()=>{G.ack=max;save()}],['重新開始',()=>{G=null;snaps={};menu=true}]])}
function ask(t,o){const a=$('ask');a.hidden=false;a.innerHTML='<p></p><div class="o"></div>';a.firstChild.textContent=t;o.forEach(([x,f])=>mk(a.lastChild,x,()=>{a.hidden=true;f();R();arm()}))}
const arm=()=>post({t:'arm',text:G&&!G.over?brief(G.n+1):''});
addEventListener('message',e=>{const d=e.data;if(!IN||e.source!==parent||e.origin!==HOST||!d||d.rv!==1)return;
if(d.t=='state')chain=chain.then(()=>onState(d)).catch(x=>{fail='讀取失敗：'+x.message;R()});
if(d.t=='busy'){const ch=busy!=d.on||live!=(d.live||'');busy=d.on;live=d.live||'';if(ch&&G&&!menu)story();if(G&&G.pend&&!busy&&Date.now()-sentAt>9000&&!$('story').querySelector('.re'))story()}
if(d.t=='sent'&&!d.ok&&G&&G.pend==d.n){fail=d.s;sentAt=0;R()}});
/* ---------- 畫面 ---------- */
function draw(){const s=menu?{}:G.sc,S=G?G.S:{roof:0,front:0,body:0,tire:0,rear:0},t=menu?(I.bg_tunnel?'tunnel':'road'):I['bg_'+G.t]?G.t:'road',nite=!!s.night,own=t=='rain'||t=='camp',cp=t=='camp',parked=!menu&&!G.wild&&(cp||t=='gas')&&!s.route;
const auto=!menu&&!s.route&&(!parked||s.night)&&!s.chap&&!s.big,tn=t=='tunnel',V=!tn&&(inn==null?auto:inn),f=nite&&!own?NF:CF[t];$('eye').textContent=V?'看車外':'看車內';$('eye').style.display=menu||tn?'none':'';$('car').style.cssText=tn?'transform:scale(.6);transform-origin:100% 90%':'';
if(bg.dataset.k!=t){bg.dataset.k=t;bg.src=I['bg_'+t]}bg.style.filter=nite&&!own?NF:'none';fire.style.display=cp?'':'none';const hurt=G&&!menu&&G.car<50;
for(const k in E){let on=k=='base'||k=='interior'&&V||k==(S.body?'dmgA':'dmg')&&hurt&&!V;const m=k.match(/^(roof|front|body|tire|rear)(\d)$/);if(m)on=S[m[1]]==m[2]&&!(m[1]=='body'&&V);E[k].style.display=on?'':'none';E[k].style.filter=k=='interior'?'none':f}
['gun','axe','bow'].forEach(k=>{const e=WE[k];if(!e)return;const i=G&&!menu&&V?G.wp.indexOf(k):-1;e.style.display=i<0?'none':'';if(i>=0){const[x,y,w,r]=WPOS[i];e.style.cssText+=`;left:${x/W*100}%;top:${y/H*100}%;width:${w/W*100}%;transform:rotate(${r}deg)`}});
const a=G&&!menu?(s.hot&&s.who?[s.who]:s.night&&s.who&&G.crew.includes(s.who)?[s.who,...G.crew.filter(x=>x!=s.who)]:G.crew.slice()):[],up3=s.hot&&/瞭望台/.test(s.title);
C.forEach(c=>{const k=c.k,[b,e]=PE[k],i=a.indexOf(k),wf=cp?'brightness(.82) sepia(.3) saturate(1.2)':f;let q=null,sit=false,fl=f,up=false;
if(s.meet==k){q=cp?[860,738,240]:[1245,714,240];fl=nite?'brightness(.75)':wf}else if((i==3||up3&&i==0)&&S.roof==2){up=true;fl='brightness(.8)'}else if(i>=0&&i<3||i==3){if(V){sit=i==0;q=[[335,437,112],[575,493,196],[720,536,196]][i];fl='none'}else if(cp){sit=i<2;q=[[985,735,132],[850,742,132],[715,722,238],[590,728,238]][i];fl=wf}else if(parked)q=[[760,722,238],[905,728,238],[1035,722,238],[640,730,238]][i]}
b.className=up?'p u':'p';if(!q&&!up){b.style.display='none';return}const z=k+(sit?'_si':'_st');if(e.dataset.k!=z){e.dataset.k=z;e.src=I[z]}if(up){pos(b,398,99,47,50);e.style.width='185%';e.style.marginLeft='-42%'}else{const w=q[2]*(AR[z]||.4);pos(b,q[0]-w/2,q[1]-q[2],w);e.style.width='';e.style.marginLeft=''}b.style.display='';e.style.filter=fl})}
const mk=(p,t,f,x)=>{const b=document.createElement('button');b.textContent=t;if(x!=null)b.setAttribute('aria-pressed',x);b.onclick=f;p.append(b);return b};
const para=(p,t,c)=>{const e=document.createElement('p');if(c)e.className=c;e.textContent=t;p.append(e);return e};
function prose(p,t){t.split('\n').map(x=>x.trim()).filter(Boolean).forEach(x=>{const m=x.match(/^【([^】]{1,8})】\s*(.+)$/)||x.match(/^([^\s：「」]{1,6})[：:]\s*(「.+)$/),k=m&&FAC[m[1].replace(/（.*/,'')];if(k){const d=document.createElement('p');d.className='say';d.innerHTML='<img alt=""><span><b></b></span>';d.firstChild.src=I[k+'_f'];d.lastChild.firstChild.textContent=P[k].n;d.lastChild.append(m[2]);p.append(d)}else para(p,m?m[1]+'：'+m[2]:x)})}
function story(){const p=$('story'),s=G.sc,ns=s.ns||[];p.innerHTML='';ns.forEach(k=>{const r=list.filter(x=>x.n==k).pop();if(s.say&&s.say[k])para(p,s.say[k],'me');if(r&&r.t&&G.pend!=k)prose(p,r.t);else if(G.pend==k){if(live&&busy)prose(p,live);if(!sentAt||!busy&&Date.now()-sentAt>9000){para(p,'還沒有收到回覆。','wait re');const d=document.createElement('div');d.className='o';mk(d,'重新送出',()=>{sentAt=Date.now();fail='';post({t:'fill',n:G.pend,text:G.last});story()});mk(d,'不等了，繼續走',()=>{G.pend=0;save();R();arm()});p.append(d)}else if(!live)para(p,'她們正在反應……'.replace('她們正在反應',G.crew.length||s.meet?'等她的反應':'劇情寫作中'),'wait')}});
const T=$('talk'),old=T.querySelector('textarea'),v=old?old.value:'',foc=old&&document.activeElement==old;if(!T.dataset.on||T.dataset.on!=[wait(),busy,!!G.over].join()){T.dataset.on=[wait(),busy,!!G.over].join();T.innerHTML='';const ta=document.createElement('textarea');ta.placeholder=G.sc.who||G.sc.meet?`想對${P[G.sc.who||G.sc.meet].n}說什麼、做什麼？`:'想說什麼、做什麼？';ta.setAttribute('aria-label','說話或行動');ta.value=v;T.append(ta);const g=mk(T,'送出',()=>{const t=ta.value.trim();if(!t||wait())return;ta.value='';sendAI(t)});g.className='go';const c=mk(T,ns.length?'接著演':'演出這一刻',()=>{if(!wait())sendAI(ns.length?'（請接著寫下去。）':'（請演出這一刻。）')});g.disabled=c.disabled=wait()||busy;if(foc)ta.focus()}
document.querySelectorAll('#ch button').forEach((b,i)=>{b.disabled=wait()||G.sc.ch[i]&&G.sc.ch[i].d})}
function R(){draw();for(const i of ['bar','wp','sc','cr','gar','cfg','top','talk'])$(i).style.display=menu?'none':'';$('ov').innerHTML='';const h=$('hd');h.innerHTML='';if(IN)mk(h,'回聊天',()=>post({t:'min'}));$('msg').textContent=fail;if(menu)return home();const s=G.sc,cp=caps();
$('top').innerHTML=`<span>第${'一二三'[chapter()-1]}章　第 <b>${G.day}</b> 天</span><span>${G.ph=='open'?'':'往'+DEST[G.dest]+'　'}<b>${G.stop}</b>${G.end<900?' / '+G.end:''} 站</span>`;
$('bar').innerHTML=['f','w','e','p','m','hp','car'].map(k=>{const v=Math.max(0,Math.round(G[k])),m=cp[k],lo=k=='f'?v<30:k=='w'||k=='e'?v<n()*3:k=='hp'||k=='car'?v<40:false;return`<span class="${lo?'lo':''}">${NM[k]}<b>${v}</b>${k=='p'||k=='m'?'':`<i style="width:${Math.min(100,v/m*100)}%"></i>`}</span>`}).join('');
$('wp').innerHTML=G.wp.map(k=>`<span>${I['wp_'+k]?`<img src="${I['wp_'+k]}" alt="">`:''}${WP[k][0]}${k=='gun'?` <b>${G.ammo}</b> 發`:''}</span>`).join('');$('wp').style.display=G.wp.length?'':'none';$('sc').firstChild.textContent=s.title;$('tx').innerHTML='';s.text.split('\n').filter(Boolean).forEach(x=>para($('tx'),x));$('nt').textContent=s.note||'';$('nt').style.display=s.note?'':'none';
$('ch').innerHTML='';s.ch.forEach((c,i)=>{const b=mk($('ch'),'',()=>go(i));const x=document.createElement('span');x.textContent=c.t;b.append(x);if(c.s){const y=document.createElement('small');y.textContent=c.s;b.append(y)}});$('talk').dataset.on='';story();
$('cr').innerHTML='';for(let i=0;i<Math.max(seats(),G.crew.length);i++){const k=G.crew[i];if(k){const b=mk($('cr'),'',()=>{if(canFix()&&!wait()){inn=null;ACT.kick(k);save();R()}});b.innerHTML=`<img src="${I[k+'_f']}" alt=""><b>${P[k].n}</b>${stage(k)}<br>故事 ${arcOf(k).p}/2<div class="h"><i style="width:${G.rel[k]}%"></i></div>`;b.setAttribute('aria-label',P[k].n+'，'+stage(k)+(canFix()?'。點選可請她下車':''))}else{const d=document.createElement('div');d.textContent='空位';$('cr').append(d)}}
const g=$('gl');g.innerHTML='';const row=(p,t,x)=>{const d=document.createElement('div');d.className='g';d.innerHTML='<b></b><div class="o"></div>'+(x?'<p></p>':'');d.firstChild.textContent=t;if(x)d.lastChild.textContent=x;p.append(d);return d.children[1]},say=m=>{save();R();$('gm').textContent=m||''};
$('gm').textContent=canFix()?'':'停下來（選路時、安靜的夜晚）才能動手。';
let r=row(g,'維修',`改裝載重 ${weight()} / 600 kg，百公里油耗 ${(burn()*100).toFixed(1)} L`);mk(r,'修車（零件 2）',()=>say(repair()));mk(r,'用藥（藥 1）',()=>say(heal()));mk(r,G.tank>1?'水箱已最大':'加大水箱與儲物櫃（零件 4）',()=>say(tank()));
r=row(g,'你每天先找什麼','其他人會自動去找最缺的東西。');[['','看缺什麼'],['f','油'],['w','水'],['e','食物'],['p','零件']].forEach(x=>mk(r,x[1],()=>{G.focus=x[0];say('')},G.focus==x[0]));
for(const k in PART){r=row(g,SLOT[k],PART[k].filter(x=>x[3]).map(x=>`${x[0]}：${x[3]}（${x[1]} kg）`).join('。')+'。');PART[k].forEach((x,i)=>mk(r,x[0]+(i&&!G.own[k+i]?`（零件 ${x[2]}）`:''),()=>say(install(k,i)),G.S[k]==i))}
const q=$('cl');q.innerHTML='';r=row(q,'哪些時候自動請 AI 演出','每次演出會用掉一則訊息。其他時候可以自己按「演出這一刻」。');[['key','重要時刻'],['love','只有相遇、親密和她們的故事'],['hand','都由我按']].forEach(x=>mk(r,x[1],()=>{G.mode=x[0];save();R()},(G.mode||'key')==x[0]));
r=row(q,'存檔碼','進度存在這個瀏覽器。換裝置或清除網站資料前，請先匯出。');const ta=document.createElement('textarea');ta.setAttribute('aria-label','存檔碼');mk(r,'匯出',()=>SV.encode({v:1,game:'rv',role,G,snaps:{}}).then(c=>{ta.value=c;ta.select();try{navigator.clipboard.writeText(c).catch(()=>{})}catch(e){}}));mk(r,'匯入',()=>imp(ta.value));r.parentNode.append(ta);r=row(q,'重新開始');mk(r,'結束這趟旅程',()=>ask('目前的旅程會消失，確定嗎？',[['重新開始',()=>{G=null;snaps={};menu=true}],['不要',()=>{}]]))}
function imp(c){return SV.decode(c).then(x=>{if(x.game!='rv'||!x.G)throw Error('存檔碼讀不出來');if(x.role&&role&&x.role!=role)throw Error('這是另一張卡的存檔');cont(x.G);fail='已匯入。'}).catch(e=>{fail=e.message}).then(()=>{R();arm()})}
/* 接到目前的對話：編號以這個對話為準 */
function cont(g){load(JSON.parse(JSON.stringify(g)));const m=list.reduce((a,x)=>Math.max(a,x.n||0),0);G.n=G.ack=m;G.pend=0;G.sc.ns=[];G.newconv=1;snaps={};menu=false;save()}
function home(){const o=$('ov');if(!started){o.innerHTML='<h1>末日房車</h1>';para(o,'讀取中……');return}o.innerHTML='<h1>末日房車</h1><p style="margin:0">週五晚上，你開著露營車上山。隧道比平常長，出來的時候，世界已經結束三年了。</p>';
if(recent){const c=document.createElement('div');c.className='o';c.style.margin='12px 0';mk(c,`接續上次的旅程（第 ${recent.G.stop} 站，第 ${recent.G.day} 天）`,()=>{cont(recent.G);R();arm()});o.append(c)}
const lab=(t,id,ph,big)=>{const l=document.createElement('label');l.textContent=t;l.htmlFor=id;o.append(l);const e=document.createElement(big?'textarea':'input');e.id=id;e.placeholder=ph;e.value=form[id];e.maxLength=big?120:20;e.oninput=()=>form[id]=e.value;o.append(e)};
lab('你的名字','name','可以不填');lab('外型','look','例如：三十歲，高個子，左手有舊傷',1);lab('你的工作','job','例如：外送員');
const cl=t=>String(t||'').replace(/[\[\]【】<>]/g,'').trim(),b=mk(o,'開進隧道',()=>{const m=list.reduce((a,x)=>Math.max(a,x.n||0),0);newGame({dest:'city',name:cl(form.name),look:cl(form.look),job:cl(form.job)});G.n=G.ack=m;snaps={};menu=false;inn=null;save();R();arm()});b.style.cssText='margin-top:18px;background:#d98b3a;color:#1d1207;font-weight:700;min-height:48px;border:0;border-radius:8px;width:100%'}
$('eye').onclick=()=>{const v=$('eye').textContent=='看車外';inn=!v;draw()};
R();post({t:'hello'});
