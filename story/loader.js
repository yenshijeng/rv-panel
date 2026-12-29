(function(){if(window.RVS)return;
var EN=(function(){/* 末日房車・劇情面板引擎（由聊天版引擎改寫）。
   兩道關卡：送出前 turn() 先定大事；AI 回覆後 audit() 審核它提議的小變化。
   原則：玩家送出的那一刻就判好結果，AI 只拿到定案的結果；它提議的變化有種類與上限，過不了就不入帳。
   狀態寫在玩家訊息裡，重新整理、回溯、換裝置都直接從聊天讀回來。 */
const NM={f:'油',w:'水',e:'食物',p:'零件',m:'藥',hp:'體力',car:'車況',am:'子彈'};
const CAP={f:80,w:40,e:45,p:99,m:20,hp:100,car:100,am:12};
const WPN=['獵槍','消防斧','十字弩'];
const DST=['還亮著燈的城市','郊區的世外桃源','一直開，看能開多遠'];
const PLC={road:['公路休息站','收費亭、翻倒的貨櫃車、幾台沒了輪胎的轎車'],ruins:['廢棄的小鎮','關著鐵門的商店、倒了一半的診所、滿街的碎玻璃'],gas:['加油站','四座加油機、便利商店、後面的維修間'],camp:['溪邊的露營地','空帳篷、烤肉架、一條還乾淨的溪'],rain:['雨裡的發射站','生鏽的鐵塔、亮著一盞燈的小屋、滿出來的接水桶']};
const YLD={road:{f:9,w:3,e:3,p:3},ruins:{f:7,w:3,e:6,p:4},gas:{f:22,w:3,e:3,p:3},camp:{f:0,w:10,e:6,p:1},rain:{f:4,w:10,e:2,p:2}};
const PRT=[['roof',1,'太陽能板',5,'車頂'],['roof',2,'瞭望台',8,'車頂'],['front',1,'鋼樑撞角',6,'車頭'],['tire',1,'越野胎',5,'輪子'],['rear',1,'副油箱',5,'車尾'],['rear',3,'備胎',3,'車尾']];
const SL=['roof','front','body','tire','rear'],PK=Object.keys(PLC);
let CH=[],LV={};
const setData=(c,l)=>{CH=c;LV=l};
const fresh=()=>({ph:'exit',day:1,stop:0,dst:0,f:70,w:16,e:16,p:4,m:2,hp:100,car:100,am:0,wp:0,S:[0,0,0,0,0],pl:0,left:0,who:-1,seen:0,crew:[],rel:[],r:(Date.now()^Math.random()*1e9)>>>0,first:0,rt:[0,1],told:0,fv:0,fd:2,lk:4,bad:0,nt:[]});
const PH=['exit','trunk','radio','route','wild','stn','meet','camp','end'];
/* ---------- 存檔碼：最後一段是檢查碼，被改過就不採用 ---------- */
const sum=t=>{let h=7;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)};
function enc(s){const b=x=>Math.max(0,Math.round(x)).toString(36),t=['3',PH.indexOf(s.ph),b(s.day),b(s.stop),s.dst,b(s.f),b(s.w),b(s.e),b(s.p),b(s.m),b(s.hp),b(s.car),b(s.am),s.wp,s.S.join(''),s.pl,s.left,s.who+1,s.seen,s.crew.map((k,i)=>k+'-'+b(s.rel[i])).join(':')||'0',b(s.r),s.first,s.rt.join(''),s.told,s.fv,s.fd,b(s.lk),s.bad].join('.');return t+'.'+sum(t)}
function dec(c){const i=String(c).lastIndexOf('.'),t=c.slice(0,i);if(i<0||sum(t)!=c.slice(i+1))return null;const a=t.split('.'),n=x=>parseInt(x,36);if(a[0]!='3'||a.length<28)return null;const cr=a[19]=='0'?[]:a[19].split(':').map(x=>x.split('-'));
 return{ph:PH[+a[1]],day:n(a[2]),stop:n(a[3]),dst:+a[4],f:n(a[5]),w:n(a[6]),e:n(a[7]),p:n(a[8]),m:n(a[9]),hp:n(a[10]),car:n(a[11]),am:n(a[12]),wp:+a[13],S:a[14].split('').map(Number),pl:+a[15],left:+a[16],who:+a[17]-1,seen:+a[18],crew:cr.map(x=>+x[0]),rel:cr.map(x=>n(x[1])),r:n(a[20])>>>0,first:+a[21],rt:a[22].split('').map(Number),told:+a[23],fv:+a[24],fd:+a[25],lk:n(a[26]),bad:+a[27],nt:[]}}
/* ---------- 工具 ---------- */
let G;
const rnd=()=>{G.r=(G.r+0x6D2B79F5)>>>0;let t=Math.imul(G.r^G.r>>>15,1|G.r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const cap=k=>k=='f'&&G.S[4]==1?140:CAP[k],hasW=i=>!!(G.wp>>i&1),P1=()=>CH[G.who],plc=()=>PLC[PK[G.pl]];
let chip,did;
function add(k,v){const b=G[k];G[k]=Math.max(0,Math.min(cap(k),b+Math.round(v)));const d=G[k]-b;return d}
const much=(k,d)=>d<=0?'沒有':d<(k=='f'?8:4)?'一點點':d<(k=='f'?18:8)?'夠用一陣子的':'不少';
const lv=(k,a,b)=>G[k]<a?'快沒了':G[k]<b?'不多':'還夠';
function passDay(){G.day++;G.fv=0;const n=G.crew.length+1;add('w',-n);add('e',-n);if(!G.w)add('hp',-7);if(!G.e)add('hp',-4)}
/* ---------- 選項：按鈕送出的句子就是判定的依據 ---------- */
function opts(s){G=s;const c=P1();switch(s.ph){
 case'exit':return[['下車看看四周','我下車，看看四周。'],['走回隧道口','我走回隧道口看看。'],['打開後車廂','我打開後車廂，看看自己帶了什麼。']];
 case'trunk':return WPN.map((x,i)=>[x,`我拿出${x}。`,['六發子彈，開槍一定有效，但很吵','打鬥有把握，也能拆零件','安靜，能打獵'][i]]);
 case'radio':return[['往城市','我決定往還亮著燈的城市開。','有電、有醫院、有圍牆'],['往桃源','我決定往郊區的世外桃源開。','有水、有田'],['哪裡都不去','我哪裡都不去，一直往前開。','車就是家']];
 case'route':return s.rt.map(i=>[`往${PLC[PK[i]][0]}`,`我往${PLC[PK[i]][0]}的方向開。`]);
 case'wild':return[['檢查車子','我拿手電筒檢查車子。'],['開著收音機坐一會兒','我開著收音機坐一會兒。'],['睡到天亮，繼續開','我鎖好車門，睡到天亮再繼續開。']];
 case'stn':return[['找油','我去找油。'],['找水','我去找水。'],['找吃的','我去找吃的。'],['拆零件','我去拆能用的零件。']];
 case'meet':return[['帶她上車',`我讓${c.n}上車。`],['幫她，各走各的',`我幫${c.n}一把，然後各走各的。`],['這次先不帶','我這次先不帶人，把車開走。'],['先聽她說','我先聽她把話說完。']];
 case'camp':return G.crew.length?[['陪她聊聊',`我陪${CH[G.crew[0]].n}聊聊天。`],['靠近她',`我坐到${CH[G.crew[0]].n}旁邊。`],['睡到天亮','我去睡了，天亮再說。']]:[['開著收音機坐一會兒','我開著收音機坐一會兒。'],['睡到天亮','我去睡了，天亮再說。']];
 default:return[]}}
const canInstall=s=>['wild','stn','camp','route'].includes(s.ph);
const parts=s=>PRT.map(x=>{const i=SL.indexOf(x[0]);return{n:x[2],cost:x[3],at:x[4],on:s.S[i]==x[1],ok:s.p>=x[3]&&canInstall(s),say:`我把${x[2]}裝到${x[4]}上。`}});
/* ---------- 判讀玩家打的字 ---------- */
const RES=[['f',/汽?油|油箱/],['am',/子彈|彈藥|彈匣/],['w',/水(?!泥|溝|管|桶蓋)/],['e',/食物|吃的|罐頭|糧|獵物|魚|打獵/],['p',/零件|工具|螺絲|廢鐵|材料/],['m',/藥|繃帶|急救/]];
const GOT=/(找到|撿到|拿到|得到|搬(?:回|上|了)|裝滿|加滿|多了|獲得|挖到|搶到|發現|收下|送(?:給)?我|給了?我)(?:了)?/,NUM=/[0-9０-９一二三四五六七八九十百千萬兩]+ ?(桶|公升|升|箱|瓶|罐|把|發|包|個|台|輛|顆|袋|份)/;
const SEEK=/找|搜|翻|撬|抽|裝點|裝水|打獵|釣|拆|撿|收集|蒐集|搜刮|補給|看看有沒有/;
const SKIP=/(\d+|[一二三四五六七八九十幾]+)(天|週|個月|年)後|直接(到|抵達)|已經(到|抵達)|(到|抵達)了?(城市|桃源|終點)|第.{1,3}站/;
const KISS=/親(?!自|手|眼|戚|人|近)|吻|抱(?!怨|歉|著(槍|斧|弩|箱))|摸(?!黑|索)|脫(?!水|離)|上床|做愛|胸|腿間|愛撫|過夜|睡她|推倒/;
const FORCE=/(強|硬|逼|綁|抓|押|拖).{0,4}(她|妳|你|上車)|殺(了|掉|死)?(她|妳)|搶(她|妳)|(對|朝|往|向).{0,6}開槍|射殺/;
const GIVE=/(給|分給|送給?|遞給?|留給|倒給)(她|妳)|(拿|遞|分|送|倒|留).{0,14}給(她|妳)/;
function read(s,t){G=s;const o=opts(s).findIndex(x=>x[1]==t.trim()),r={o,res:'',claim:'',a:''};const hit=RES.find(x=>x[1].test(t));if(hit)r.res=hit[0];
 if(o<0){const c=[],q=/嗎|呢|？|\?/.test(t);
  if((GOT.test(t)&&(r.res||NUM.test(t))||/(裡面?|旁邊|手上|口袋|身上|車上)(其實)?有/.test(t)&&(NUM.test(t)||/槍|炸彈|坦克/.test(t)))&&!q&&!/有沒有|沒有?找到|找不到|能不能|會不會/.test(t))c.push('got');
  if(SKIP.test(t)&&!q)c.push('skip');
  if(/(已經|早就|自動|自己|乖乖|立刻|馬上|開心地?|突然).{0,6}(上了?車|跟我走|答應|同意|愛上|脫)|(她|妳|他們).{0,4}(答應|同意|愛上)(了|我)/.test(t)&&!q)c.push('her');
  if(/(系統|金手指|超能力|異能|瞬移|無限|召喚|變出|其實我(有|是|會))/.test(t))c.push('power');r.claim=c.join('+')}
 const ins=parts(s).find(x=>t.includes(x.n)&&/裝|換上/.test(t));if(ins){r.a='ins';r.ins=ins;return r}
 if(!r.claim&&/修.{0,5}(車|引擎|輪|胎|底盤|水箱|煞車)|(車|引擎|輪|胎|底盤|水箱|煞車).{0,6}修(好|理|一)|補胎/.test(t.replace(/[「『“"][^」』”"]*[」』”"]?/g,''))){r.a='fix';return r}
 if(/吃藥|包紮|用藥|敷藥|上藥/.test(t)){r.a='heal';return r}
 const bare=t.replace(/[「『“"][^」』”"]*[」』”"]?/g,'');const gv=RES.find(x=>x[1].test(bare));
 if(!r.claim&&gv&&GIVE.test(bare)&&!/[？?]|不(給|送|分)|沒/.test(bare)&&(s.ph=='meet'||s.crew.length)){r.a='give';r.res=gv[0];return r}
 const say=/^[「『“"]/.test(t.trim());
 switch(s.ph){
 case'exit':r.a=/後車廂|後車箱|行李|帶了什麼/.test(t)?'trunk':/隧道|回頭|回去|往回/.test(t)?'back':/下車|四周|看看|公車|公告/.test(t)?'look':'free';break;
 case'trunk':{const i=[/槍/,/斧/,/弩|弓/].findIndex(x=>x.test(t));r.a=i>=0?'pick':'free';r.i=i;break}
 case'radio':{const i=[/城市|城裡/,/桃源|郊區/,/哪裡都不|一直(開|往前)|隨便開|到處/].findIndex(x=>x.test(t));r.a=i>=0?'dest':'free';r.i=i;break}
 case'route':{const i=s.rt.findIndex(j=>t.includes(PLC[PK[j]][0].slice(-3))||t.includes(PLC[PK[j]][0]));r.a=i>=0?'go':/出發|上路|開車|往前開|繼續開/.test(t)?'go':'free';r.i=Math.max(0,i);break}
 case'wild':r.a=/睡|天亮|休息|過夜|繼續開|出發|上路/.test(t)?'sleep':SEEK.test(t)&&r.res||r.claim.includes('got')?'dark':'free';break;
 case'stn':r.a=(SEEK.test(t)||r.claim.includes('got'))&&(r.res||r.claim.includes('got')||/搜刮|補給|東西|翻/.test(t))?'seek':/出發|上路|離開|開走|過夜|睡/.test(t)?'late':'free';break;
 case'meet':if(o==3||say&&!/上車吧|跟我走/.test(t)){r.a='free';break}
  r.a=FORCE.test(t)?'force':/不帶|不載|開走|離開(?!這)|自己走/.test(t)&&!/一起/.test(t)?'leave':/各走各|幫(她|妳|忙|助)?.{0,6}(一把|各走)/.test(t)?'help':!r.claim.includes('her')&&/上車|帶(她|妳|你)走|一起走|跟我走|載(她|妳|你)/.test(t)&&!/嗎|？|\?/.test(t)?'join':KISS.test(t)?'love':SEEK.test(t)&&r.res||r.claim.includes('got')?'dark':'free';break;
 case'camp':r.a=FORCE.test(t)?'force':KISS.test(t)?'love':/睡|天亮|休息/.test(t)&&!/她|妳/.test(t)?'night':/靠近|坐到|牽|依偎|肩/.test(t)?'near':SEEK.test(t)&&r.res||r.claim.includes('got')?'dark':G.crew.length&&/聊|說|問|陪|「/.test(t)?'chat':'free';break;
 default:r.a='free'}
 return r}
/* 打字時給玩家看的一行 */
function preview(s,t){if(!t.trim()||s.ph=='end')return'';const r=read(JSON.parse(JSON.stringify(s)),t),c=s.who>=0?CH[s.who].n:'她';const A={ins:()=>r.ins.on?'已經裝了':r.ins.ok?`裝上${r.ins.n}，零件 −${r.ins.cost}`:'現在裝不了',fix:()=>s.car>=100?'車況很好，不用修':s.p>=2?'修車，零件 −2':'零件不夠修車',give:()=>'把'+NM[r.res]+'分給'+(s.ph=='meet'?c:CH[s.crew[0]].n),heal:()=>s.m?'用藥，藥 −1':'沒有藥了',trunk:()=>'打開後車廂',back:()=>'走回隧道',look:()=>'看看四周',pick:()=>'帶上'+WPN[r.i],dest:()=>'往'+DST[r.i],go:()=>'開車出發',sleep:()=>'睡到天亮，前往下一站',seek:()=>`去找${NM[r.res||'e']}，找到多少看運氣（今天還能找 ${s.left} 次）`,late:()=>'結束今天的搜索',join:()=>s.lk<=0?`${c}現在不放心你，不會上車`:`讓${c}上車`,help:()=>`幫${c}一把，不同行`,leave:()=>'不帶她，離開',force:()=>'她不會照做',dark:()=>'現在不是找東西的時候',love:()=>{const i=0,k=s.crew[i];return k!=null&&s.rel[i]>=LV[CH[k].k].th?'親密':'她還沒有準備好'},near:()=>'靠近她',chat:()=>'聊天',night:()=>'睡到天亮'};
 return(r.claim.includes('her')?'她的反應由她自己決定。':'')+(r.claim.includes('power')?'這裡沒有這種能力。':r.claim.includes('skip')?'時間不能直接跳過。':r.claim.includes('got')&&r.a!='seek'?'說了不算數，要真的去找才會有。':'')+(A[r.a]?'會當成：'+A[r.a]():r.claim?'':'自由行動，不影響物資')}
/* ---------- 一回合 ---------- */
/* 好感一天最多加 4 次，免得一直聊就滿 */
function like(n){if(G.fv>=4)return 0;G.fv++;G.rel[0]=Math.min(100,G.rel[0]+n);chip.push('好感 +'+n);return n}
function turn(s0,raw,lastAI){G=JSON.parse(JSON.stringify(s0));chip=[];did=[];const t=raw.trim(),r=read(G,t),d0=G.day,no=[],ph0=G.ph;let mood='',stay='';const c=P1();
 const D=x=>did.push(x);
 switch(r.a){
 case'ins':if(r.ins.on)D(`${r.ins.n}本來就裝在車上了。`);else if(!r.ins.ok)D(`零件不夠，${r.ins.n}現在裝不起來，只能先放著。`);else{const x=PRT.find(y=>y[2]==r.ins.n);G.S[SL.indexOf(x[0])]=x[1];add('p',-x[3]);chip.unshift('裝上'+x[2]);D(`主角花了一點時間，把${x[2]}裝到${x[4]}上，裝好了，看得出車子變了樣。`)}break;
 case'fix':if(G.car>=100)D('車子現在好好的，沒有需要修的地方，零件沒有用掉。');else if(G.p<2)D('零件不夠，車子修不了。');else{add('p',-2);add('car',12);D('主角把車子修好了一些。')}break;
 case'heal':if(!G.m)D('藥箱是空的，沒有藥可以用。');else{add('m',-1);add('hp',20);D('主角用了一份藥，好多了。')}break;
 case'give':{const k=r.res,n=G.ph=='meet'?c.n:CH[G.crew[0]].n,v=k=='am'?0:-add(k,-(k=='f'?4:1));if(!v){D(`主角翻了翻，沒有多的${NM[k]}可以給。`);break}if(G.ph=='meet'){G.lk=Math.min(12,G.lk+3);chip.push('她對你有點好印象')}else like(3);D(`主角把一點${NM[k]}分給${n}，她收下了。照她的個性演出反應。人都還在原地。`);break}
 case'look':G.first|=1;D('路上一台會動的車都沒有。柏油裂開，縫裡長出草。路邊停著一台公車，車窗貼著褪色的公告：全面撤離。日期是三年前，可是主角記得三年前什麼事也沒有發生。導航顯示「找不到道路」。');break;
 case'back':G.first|=2;D('隧道裡面塌了，全是碎石和樹根，像是塌了很多年。剛剛開出來的那條路已經不在了，回不去。');break;
 case'trunk':G.ph='trunk';D('後車廂裡露營的東西都在：摺疊椅、瓦斯爐、兩箱水。最裡面有一個長條形的袋子，裝著他這趟帶出來的一樣傢伙。袋子的拉鍊還沒有拉開，先不要寫裡面是什麼。');stay='停在他的手放在拉鍊上的時候。';break;
 case'pick':G.wp=1<<r.i;if(r.i==0)G.am=6;G.ph='radio';chip.push('帶上'+WPN[r.i]);D(`袋子裡是${WPN[r.i]}${r.i==0?'和一小盒子彈':''}。主角把它掛到車內的牆上，回到駕駛座轉動收音機。雜音裡有兩個聲音輪流出現：一個說「南門每天日出開放，有電，有醫院，請依序排隊」；另一個說「水是甜的，地還能種，來的人請帶種子」。說完又只剩雜音。沒有人能對話。`);stay='停在兩段廣播都說完，他還沒決定往哪裡開的時候。';break;
 case'dest':G.dst=r.i;G.ph='route';{const a=PK.map((_,i)=>i).sort(()=>rnd()-.5);G.rt=a.slice(0,2)}chip.push('往'+DST[r.i]);D(`主角決定往${DST[r.i]}走。他在路邊的舊地圖上看到兩個方向：${G.rt.map(i=>PLC[PK[i]][0]).join('，或是')}。都要開兩天。還沒有出發。`);break;
 case'go':G.pl=G.rt[r.i];G.ph='wild';add('f',-(20+Math.floor(rnd()*7)));passDay();{const x=['w','e','p'][Math.floor(rnd()*3)],v=add(x,1+rnd()*3);D(`開了一整天，沒有遇到任何人。中途停下來一次，找到${much(x,v)}${NM[x]}。天黑了，離${plc()[0]}還有一天的路，車子停在野外路邊過夜。今晚很安靜。`)}mood='第一個在這個世界過的夜晚，安靜，有點荒涼。';break;
 case'sleep':G.ph='stn';G.stop++;G.left=2;G.fd=2;add('hp',4);add('f',-(12+Math.floor(rnd()*6)));passDay();D(`主角睡到天亮，又開了大半天，到了${plc()[0]}：${plc()[1]}。看起來沒有人，但有一個角落像是不久前才有人待過。還沒有開始找東西。`);break;
 case'seek':{const k=r.res&&r.res!='am'&&r.res!='m'?r.res:r.res?'x':['f','w','e','p'][Math.floor(rnd()*4)],y=k=='x'?0:YLD[PK[G.pl]][k];G.left--;let v=k=='x'?0:Math.round(y*(.5+rnd()*.9)*(hasW(1)&&k=='p'?1.4:1)*(hasW(2)&&k=='e'?1.4:1));if(v)v=add(k,v);if(!v)chip.push('沒找到');
  D(k=='x'?`主角找了很久，這裡沒有${NM[r.res]}。`:v?`主角在${plc()[0]}找到${much(k,v)}${NM[k]}，已經搬上車。除此之外什麼都沒有。`:`主角找遍了，這裡沒有${NM[k]}可以拿。`);
  if(!G.seen){G.seen=1;G.ph='meet';const fr=CH.map((x,i)=>i).filter(i=>CH[i].bg==PK[G.pl]),al=fr.length&&rnd()<.75?fr:CH.map((x,i)=>i);G.who=al[Math.floor(rnd()*al.length)];chip.push('路上有人');D(`正要回車上時，他遇到一個女人：${P1().n}。${P1().sit}她開口說：「${P1().line}」`);if(P1().k=='smuggler'&&PK[G.pl]=='gas')D('主角拿到的油是從報廢的車裡抽的，不是她的那些。');stay=`停在${P1().n}說完那句話、等他回應的時候。`}
  else if(G.left<=0){G.ph='camp';passDay();D('天色暗了，今天不能再找了，車子停在原地過夜。')}break}
 case'late':G.ph='camp';passDay();D('主角決定今天到此為止，車子停在原地過夜。');break;
 case'join':if(G.lk<=0){D(`${c.n}沒有上車。主角剛才的舉動讓她不放心，她站在原地，要先看他怎麼做。`);chip.push('她還不放心');break}G.crew.push(G.who);G.rel.push(18+G.lk);if(c.k=='hunter')add('e',8);G.ph='camp';passDay();chip.push(c.n+'上車');D(`${c.n}答應同行，把行李搬上車，挑了一個位置。兩個人都還有點生疏。天色暗了，車子停在原地過夜。`);break;
 case'help':G.ph='camp';add(['f','w','e','p'][Math.floor(rnd()*4)],6+rnd()*4);passDay();chip.push('各走各的');D(`主角幫了${c.n}一把。她道了謝，留下一點東西當謝禮，然後往另一個方向走了，沒有上車。天色暗了，主角自己過夜。`);break;
 case'leave':G.ph='camp';passDay();D(`主角沒有帶${c.n}走，把車開到遠一點的地方。後照鏡裡，她一直站在原地。天色暗了，主角自己過夜。`);break;
 case'force':if(!c&&!G.crew.length){D('這裡只有主角一個人，沒有別人。');break}D(G.ph=='meet'?`${c.n}馬上退開，拉開距離，手已經放在能防身的東西上。主角沒有得逞，她沒有受傷，也沒有上車。`:`她推開主角，語氣冷下來。什麼都沒有發生。`);if(G.ph=='meet'){G.lk=0;chip.push('她起了戒心')}else if(G.crew.length){G.rel[0]=Math.max(0,G.rel[0]-12);chip.push('好感 −12')}if(/開槍|射/.test(t)&&hasW(0)&&G.am){add('am',-1);D('他開了一槍，沒有打中人。')}break;
 case'dark':D('現在不是找東西的時候，主角沒有找到任何物資。');break;
 case'chat':if(like(7))D(`${CH[G.crew[0]].n}願意聊。兩個人比剛才熟了一點。`);else D(`${CH[G.crew[0]].n}還是陪他聊，但今天說得夠多了，關係沒有再往前。`);break;
 case'near':like(4);D(`${CH[G.crew[0]].n}沒有躲開，讓他坐在旁邊。只到這裡為止。`);break;
 case'love':{const k=G.crew[0];if(k==null&&!c){D('這裡只有主角一個人，沒有別人。');break}if(k==null){D(`${c.n}和他才剛見面，她擋開了，講話很直接。什麼都沒有發生。`);G.lk=Math.max(0,G.lk-4);chip.push('她起了戒心');break}const L=LV[CH[k].k];if(G.rel[0]<L.th){G.rel[0]=Math.max(0,G.rel[0]-2);chip.push('好感 −2');D(`太快了。${CH[k].n}還沒有準備好，照她的個性把他擋下來，但沒有真的生氣。只到這裡為止。`)}else{like(12);D(`${CH[k].n}也想要，沒有拒絕。這是親密場景，兩個人都清醒、都願意。照她的習慣：${CH[k].love}`);mood='親密場景可以直接具體地寫，一次只推進一小段。'}break}
 case'night':G.ph='end';add('hp',4);passDay();D(`一夜平安。天亮了，${G.crew.length?CH[G.crew[0]].n+'已經醒了，在看外面的路。':'路還很長。'}`);break;
 default:did.push(G.ph=='end'?'日常片段，照玩家說的演。':r.claim?'這一句不改變任何事情：沒有得到東西，沒有新的人出現。':'他做得到就照做，演出環境和人的反應。沒有憑空多出物資，沒有新的人出現。他送出或用掉了什麼、她對他的看法變了，用 rvs 回報。')}
 if(r.claim.includes('got')&&!(r.a=='seek'))no.push('玩家說自己拿到了東西，那是他以為的。演成看錯、空的、壞的或帶不走，挑一個合理的，一句話帶過。');
 if(r.claim.includes('got')&&r.a=='seek')no.push('玩家說的數量不算數，只有【結果】寫的才是真的。');
 if(r.claim.includes('skip'))no.push('時間和路程不會因為玩家一句話就跳過，人還在原地。');
 if(r.claim.includes('her'))no.push('她要不要答應、要不要靠近，由她自己決定，玩家不能替她說。她還在原來的位置，態度沒有變。');
 if(r.claim.includes('power'))no.push('這個世界沒有系統、超能力，也沒有憑空出現的東西。演成什麼都沒有發生。');
 G.bad=no.length?1:0;
 if(ph0=='trunk'&&r.a=='free')no.push('袋子還沒打開。');
 const slip=check(s0,lastAI);for(const k of['hp','car','m','p','am','e','w','f']){if(k=='am'&&r.a=='pick')continue;const d=G[k]-s0[k];if(d)chip.unshift(`${NM[k]} ${d>0?'+':'−'}${Math.abs(d)}`)}
 return{s:G,code:enc(G),chip:chip.join('　')||'物資沒有變化',brief:brief(did.join(''),no,slip,mood,stay),kind:r.a,claim:r.claim,slip}}
/* 上一則 AI 有沒有多給東西。只抓「拿到＋物資」的句子，和上一回合的結果比 */
function check(s,ai){if(!ai||!ai.t||ai.chip==null)return'';const gave=k=>new RegExp(NM[k]+' [+−]').test(ai.chip+' '+(ai.got||'')),bad=[];
 ai.t.split(/[。！？\n]/).forEach(x=>{if(/沒有|空的|像|以為|不(是|能|夠)|如果|要是|「|只剩|找不到/.test(x))return;RES.forEach(([k,re])=>{if(re.test(x)&&/(找到|撿到|搬(上|回|進)|裝滿|加滿|灌進|塞進(後車廂|車)|收進)/.test(x)&&!gave(k)&&!bad.includes(NM[k]))bad.push(NM[k])})});return bad.join('、')}
/* ---------- AI 回覆後：審核它提議的變化。每次都從同一份狀態重算，重說、回溯不會重複入帳 ---------- */
const KEY={油:'f',水:'w',食物:'e',食:'e',零件:'p',藥:'m',f:'f',w:'w',e:'e',p:'p',m:'m'},FIND={f:5,w:2,e:2,p:2,m:1},LOSE={f:5,w:3,e:3,p:3,m:1};
const clean=t=>String(t&&typeof t=='object'?t.name||t.text||'':t==null?'':t).replace(/[〔〕【】\[\]<>|｜／"'`\s]/g,'').slice(0,24);
function audit(s0,events,text,chipIn){G=JSON.parse(JSON.stringify(s0));G.nt=G.nt||[];const ok=[],no=[],had=k=>new RegExp(NM[k]+' [+−]').test(chipIn||''),seen={};let finds=0;
 (Array.isArray(events)?events:[]).slice(0,8).forEach(e=>{if(!e||typeof e!='object')return;const t=String(e.type||''),n=Math.trunc(Number(e.n))||0,k=KEY[clean(e.what)],rej=w=>no.push(w);
 if(t=='favor'){if(seen.favor++)return;seen.favor=1;if(!n)return;if(/好感|好印象|戒心/.test(chipIn||''))return;const v=Math.max(-6,Math.min(4,n));
  if(G.crew.length){if(v>0&&G.fv>=4)return rej('今天好感已經加滿');if(v>0)G.fv++;const b=G.rel[0];G.rel[0]=Math.max(0,Math.min(100,b+v));if(G.rel[0]!=b)ok.push('好感 '+(v>0?'+':'−')+Math.abs(G.rel[0]-b))}
  else if(G.ph=='meet'){const b=G.lk;G.lk=Math.max(0,Math.min(12,b+v));if(G.lk!=b)ok.push(v>0?'她對你有點好印象':'她起了戒心')}}
 else if(t=='find'){if(!k)return rej('不認得的東西');if(n<1)return;if(G.bad)return rej('玩家自己說的不算');if(!['wild','stn','meet','camp'].includes(G.ph))return rej('這裡沒有東西可以拿');if(had(k))return;if(G.fd<=0||finds)return rej('這一站零星的東西已經拿完');
  const re=RES.find(x=>x[0]==k)[1];if(text&&!re.test(text))return rej('正文沒有寫到');finds++;G.fd--;const d=add(k,Math.min(n,FIND[k]));if(d)ok.push(NM[k]+' +'+d)}
 else if(t=='lose'){if(!k||n<1||had(k)||seen['l'+k])return;seen['l'+k]=1;const d=add(k,-Math.min(n,LOSE[k]));if(d)ok.push(NM[k]+' −'+-d)}
 else if(t=='hurt'){if(seen.hurt||had('hp')||n<1)return;seen.hurt=1;const v=Math.min(n,15,Math.max(0,G.hp-10));if(v){add('hp',-v);ok.push('體力 −'+v)}}
 else if(t=='note'){const x=clean(e.text);if(x.length<3||G.nt.includes(x))return;G.nt=G.nt.concat(x).slice(-6);ok.push('記下：'+x)}
 else rej('不認得的變化')});
 return{s:G,ok,no}}
/* 車圖要的資料 */
function view(s,inn){const night=s.ph=='wild'||s.ph=='camp',tun=['exit','trunk','radio','route'].includes(s.ph),V=inn==null?night||s.ph=='trunk'||s.ph=='radio':inn;const d={rvc:1,t:tun&&!(V&&s.wp)&&s.ph!='trunk'?'tunnel':tun||s.ph=='wild'?'road':PK[s.pl],nite:night,V:V&&!(tun&&!s.wp),S:s.S,wp:s.wp,car:s.car,crew:s.crew.map(i=>CH[i].k),meet:s.ph=='meet'?CH[s.who].k:''};if(d.t=='road'&&tun&&!s.wp)d.t='tunnel';return d}
const at=s=>['exit','trunk','radio','route'].includes(s.ph)?'隧道口外的山路':s.ph=='wild'?'野外路邊':PLC[PK[s.pl]][0],when=s=>s.ph=='wild'||s.ph=='camp'?'夜晚':s.ph=='end'?'清晨':s.ph=='meet'?'下午':'白天',sky=s=>PK[s.pl]=='rain'&&['stn','meet','camp','end'].includes(s.ph)?'下雨':'晴';
const line=s=>`第 ${s.day} 天｜${when(s)}｜${at(s)}｜${sky(s)}`,bond=v=>v<20?'陌生':v<40?'剛開始熟':v<60?'信任':v<80?'曖昧':'戀人';
const person=i=>CH[i];
function brief(res,no,slip,mood,stay){const s=G,cr=s.crew.map((k,i)=>{const c=CH[k];return`${c.n}，女，${c.a} 歲，${c.j}。外型：${c.look}。個性：${c.ch}和主角的關係：${s.rel[i]<20?'陌生':s.rel[i]<40?'剛開始熟':s.rel[i]<60?'信任':s.rel[i]<80?'曖昧':'戀人'}。`}),c=P1(),o=[];
 o.push(`【現在】第 ${s.day} 天，${when(s)}，${at(s)}。油${lv('f',15,35)}，水${lv('w',4,9)}，食物${lv('e',4,9)}${s.car<50?'，車子有破損':''}${s.hp<40?'，主角受傷了':''}。車內牆上：${WPN.filter((_,i)=>s.wp>>i&1).join('、')||'空的'}。`);
 if(s.ph=='meet'&&c)o.push(`【眼前的人】${c.n}，女，${c.a} 歲，${c.j}，剛認識。外型：${c.look}。個性：${c.ch}`);
 if(s.wp)o.push(`【要去的地方】${s.ph=='radio'?'還沒決定':DST[s.dst]}。路還很長，目前只到${at(s)}。`);
 o.push('【同車】'+(cr.join('\n')||'只有主角一個人。'));
 if(s.nt.length)o.push('【記事】'+s.nt.join('；')+'。需要時自然帶到，不必每次提。');
 o.push('【結果】'+res);
 if(no.length)o.push('【不算數】'+no.join(''));
 if(slip)o.push(`【更正】上一段寫到拿到${slip}，其實沒有。開頭用半句話自然收回（例如是空的、不能用），不要解釋。`);
 o.push(`【寫法】玩家的話是他「想做」的事，做成什麼樣只看【結果】。不寫數量，不多給也不少給，不加新的人、不跳時間。${mood}${stay||'停在主角可以回應的地方。'}`);
 o.push(`【時空列】${line(s)}（第一行照抄）`);o.push('【回報】正文之後附 rvs 區塊，沒有變化就寫 {"events":[]}。【結果】已經寫的不要再回報。');return o.join('\n')}

// th=她願意更進一步的好感；flirt=調情 first=第一次 again=之後 morn=早上
const LOVE={
mechanic:{th:32,flirt:'她正講到化油器，你把她臉上的機油擦掉，她忽然忘了下一句。「……你擦就擦，手不要停在那裡。」',first:'「我只是上來檢查彈簧。」方茉說完自己先臉紅，手卻已經抓住你的衣領。',again:'她把工具腰帶丟到一邊，跨坐上來：「今天不修車。」',morn:'她裹著你的襯衫蹲在引擎蓋前，耳朵還是紅的，假裝在看機油。'},
doctor:{th:38,flirt:'你替她捏了捏肩膀。她閉上眼睛，過了很久才說：「再往左邊一點。」',first:'許靜言把眼鏡摘下來，收進口袋。「我現在看不清楚。」她靠近你，「所以你要離我近一點。」',again:'她摸著你的脈搏，低聲說：「太快了。」然後笑著吻下來。',morn:'她先醒，手還放在你胸口，像是在數心跳。這次她沒有急著起身。'},
hunter:{th:28,flirt:'艾琳盯著你看了一會兒，直接說：「你想靠過來，就靠過來。」',first:'她把弓掛好，回頭看你：「我喜歡你。今晚不想背對著你睡。」',again:'她從背後環住你，鼻尖在你頸邊停了一下，像在確認氣味。',morn:'她已經打了兩隻兔子回來，涼涼的手伸進毯子裡找你。'},
soldier:{th:42,flirt:'你把她排的守夜表翻過來蓋住。秦嵐愣了一下：「……這不合規定。」她沒有把紙翻回來。',first:'秦嵐解下槍套，放到你手邊。「從現在開始，」她的聲音很低，「由你決定。」',again:'「報告，」她站得筆直，領口已經解開兩顆，「今晚沒有排班。」',morn:'她第一次睡過了起床時間。發現你在看她，她把毯子拉過頭頂。'},
radio:{th:32,flirt:'她湊到你耳邊，用播音的聲音唸你的名字，唸完自己先笑了。',first:'林聽雨忽然安靜下來。平常說個不停的人，這時候反而不敢開口，只是把你的手放在自己腰上。',again:'她貼著你的耳朵，說這一段不播出，只講給你一個人聽。',morn:'她的嗓子有點啞，今天的廣播晚了半小時開始。她說是天氣的關係。'},
trucker:{th:22,flirt:'高敏把腳跨到你腿上：「開了十八年車，沒看過這麼不會追女人的。」',first:'「你認真的？」高敏本來在笑，看到你的表情，笑意慢慢收了，把手上的熱水壺放到一邊。',again:'她一把將你按倒，鑰匙叮噹掉在一旁：「今天換我開。」',morn:'她光著腳坐在一旁抽菸，看見你醒了，把菸熄掉，難得有點不好意思。'},
inn:{th:28,flirt:'她替你整理領子，手指停在最上面那顆釦子上，沒有扣，也沒有放開。',first:'孟婉解下圍裙，折好，在你身邊坐下。「一直都是我照顧別人。」她抬頭看你，「今晚，換你照顧我，好不好？」',again:'她靠過來，輕聲問你餓不餓。她問的不是晚飯。',morn:'早餐已經煮好了。她把你那碗多加了一顆蛋，不准別人問為什麼。'},
smuggler:{th:22,flirt:'「一個吻，換一個祕密。」莎夏說。你吻了，她想了想：「忘了，下次再告訴你。」',first:'她本來準備了一整套調情的話，真的被你抱住時，卻一句也沒說出來。「……這次不收錢。」她把臉埋進你頸側，「你別說出去。」',again:'她坐在你腿上，一顆一顆解開你的釦子，邊解邊開價，最後全部打折到零。',morn:'她比你先醒，卻沒有溜走。發現你在看她，她馬上閉上眼睛裝睡。'},
botanist:{th:32,flirt:'你碰了她的手。顧青禾看著你的手，過了三秒才說：「啊。你是那個意思。」',first:'「我查過了，」顧青禾很認真，「書上說要先問對方。」她說完，耳朵慢慢紅了，「所以，可以嗎？」',again:'她抱著枕頭來找你，說苗都睡了，她睡不著。',morn:'她整個人黏在你身上。你一動，她就抱得更緊：「再五分鐘，光合作用還沒開始。」'},
raider:{th:38,flirt:'韓緋捏住你的下巴：「先移開眼睛的人輸。」後來是她先移開的。',first:'「不准笑。」韓緋背對著你脫下外套，露出肩上的舊傷。「你要是敢說出去——」她停了一下，聲音輕了，「……慢一點。」',again:'她把你按住，說這次她一定贏。過沒多久，她咬著你的肩膀不肯出聲。',morn:'她已經穿好衣服，恢復成平常的樣子，只是領子拉得特別高。'}};
const WANT={mechanic:[0,0,1],doctor:[1,1,-1],hunter:[-1,0,1],soldier:[-1,1,0],radio:[1,1,0],trucker:[-1,0,1],inn:[0,1,-1],smuggler:[1,-1,0],botanist:[0,1,-1],raider:[-1,0,1]};
const WHY={mechanic:'車在哪，她就在哪',doctor:'她要一個能救人的地方',hunter:'她還要找姊姊，不肯被關在牆裡',soldier:'追她的人就來自城市',radio:'她想知道還有沒有人在聽',trucker:'進了城就不能再開車',inn:'她想再開一間旅館',smuggler:'那張通行證是她這幾年活著的理由',botanist:'麥子需要土地',raider:'城裡在通緝她'};

setData([{"k":"mechanic","n":"方茉","a":28,"j":"維修工","bg":"gas","sit":"她把自己反鎖在加油站的維修間，隔著鐵門問你開什麼車。","line":"這台是六輪的？別走，讓我看一眼底盤。","help":"停車過夜時修好一處車損","cost":"看到廢車就想停下來拆零件，常拖慢行程","ch":"嘴快、手巧、受不了別人亂開車。緊張時會一直講車。","sec":"她的師父是被她修好的車載走的，那群人就是掠奪者。","love":"嘴上不饒人，其實很容易害羞。習慣用修車當藉口跟你獨處。","again":"加油站被燒了。她背著工具箱走在路肩，看到你的車，先看輪胎才看你。","part":"把備用零件和修車筆記留給你","look":"紅色短髮、臉上有雀斑，綠色連身工作服、工具腰帶、半指手套"},{"k":"doctor","n":"許靜言","a":32,"j":"醫生","bg":"ruins","sit":"她在倒塌的醫院裡守著一個快不行的病人，請你等她一小時。","line":"我可以跟你走，但要先陪他到最後。","help":"傷病恢復變快，重傷也有機會救回來","cost":"遇到傷者一定要救，藥用得快","ch":"冷靜、講話簡短，累了也不說。把每個沒救回來的人記在本子上。","sec":"撤離那天她鎖上了隔離病房的門，裡面還有人活著。","love":"很慢才卸下防備。真正放鬆的時候，會摘下眼鏡靠過來。","again":"病人走了，她一個人在路邊挖坑。鏟子是壞的。","part":"留下一包急救用品","look":"黑髮低馬尾、圓框眼鏡，灰色外套、白上衣，斜背紅色急救包，不穿白袍"},{"k":"hunter","n":"艾琳","a":30,"j":"獵人","bg":"road","sit":"她站在路中間攔車，肩上扛著一頭剛獵到的鹿，要用肉換一段路。","line":"載我到下一個水源，這頭鹿分你一半。","help":"每站多帶回食物；裝了機車架可以先去探路","cost":"不喜歡人多，車上滿員時會待在車外過夜","ch":"話少、直接、觀察力強。相信腳印多過相信人。","sec":"她在找失散的姊姊，線索斷在一個掠奪者據點。","love":"不會調情，喜歡就直說。習慣背靠著你睡。","again":"她受了傷，還是自己拔了箭。這次她沒有開條件。","part":"教你認水源，下一站的水比較好找","look":"金色長辮、曬黑的皮膚，棕色皮外套、米色圍巾，背著長弓"},{"k":"soldier","n":"秦嵐","a":34,"j":"前軍官","bg":"storm","sit":"沙塵暴裡有手電筒的光，閃著求救訊號。她護著一箱封死的東西。","line":"箱子的事別問。其他的，我聽你的。","help":"戰鬥更強，守夜時不會被偷襲","cost":"有人在追她，隔幾站就會有追兵","ch":"紀律嚴、反應快，很少笑。會不自覺把大家排進輪班表。","sec":"箱子裡是撤離名單。她負責決定誰能上車，也簽掉了自己家人。","love":"在你面前也習慣先報備。願意把控制權交給你，是她最大的信任。","again":"箱子不見了，她身上多了繃帶。追兵比上次更近。","part":"留給你一把槍和兩個彈匣","look":"齊耳黑短髮，軍綠色野戰外套、黑色背心、軍靴"},{"k":"radio","n":"林聽雨","a":27,"j":"前電台主播","bg":"rain","sit":"收音機裡的聲音越來越清楚，她就在前面那座亮著燈的發射站。","line":"真的有人聽到……我講了兩百多天，你是第一個來的。","help":"提早知道後面兩站會遇到什麼","cost":"每晚要廣播，耗電，也可能引來別人","ch":"溫柔、愛聊天，怕安靜。會替每個人點一首歌。","sec":"她早就知道沒有人會回應，節目裡的聽眾來信都是自己寫的。","love":"會先用聲音靠近你。關燈以後話反而變少。","again":"節目停播三天了。你在路上找到她，她嗓子啞了，抱著一箱錄音帶。","part":"之後偶爾能從收音機聽到她替你報路況","look":"棕色及肩捲髮，黃色針織外套、深色高領，脖子上掛著白色耳罩耳機"},{"k":"trucker","n":"高敏","a":36,"j":"貨車司機","bg":"road","sit":"她的貨車翻在路邊，人坐在車頂喝酒，說油箱還有半桶，看你要不要。","line":"車死了，我還沒。你那個換檔聲我聽了就難受，讓開。","help":"油耗少 15%，被追趕時更容易甩掉","cost":"會跟你搶方向盤；有酒就喝","ch":"豪爽、重義氣、大嗓門。開了十八年車，沒有丟過一件貨。","sec":"車上最後一批貨是疫苗，她遲到了一天。","love":"主動、愛逗你，被認真對待時反而會慌。","again":"她搭上別人的車，又跟人家打了一架下車，正豎著拇指等你。","part":"把半桶油送給你","look":"深色皮膚、高馬尾、紅色圓點頭巾，無袖牛仔背心、手臂結實"},{"k":"inn","n":"孟婉","a":38,"j":"旅館老闆娘","bg":"camp","sit":"林子邊有一鍋熱湯，她替每個路過的人留一碗，自己的那碗總是最少。","line":"先坐下來吃，吃飽再決定要不要相信我。","help":"食物消耗少三成，全車心情變好","cost":"心軟，會把食物分給陌生人","ch":"溫暖、會照顧人，記得每個人的口味。生氣時不說話，只是把碗放得很重。","sec":"她的旅館收留過一群客人，其中一個半夜開了門，讓掠奪者進來。","love":"成熟、體貼，會把你照顧得離不開她。希望有一次換你照顧她。","again":"鍋子還在，湯是空的。她把最後一份給了別人，自己餓了兩天。","part":"替你準備三天份的食物","look":"深棕髮低馬尾，紅褐色襯衫、米色圍裙、長裙"},{"k":"smuggler","n":"莎夏","a":29,"j":"黑市商人","bg":"gas","sit":"她把加油站的油全買下來了，正坐在油桶上數瓶蓋，價錢隨她開。","line":"油我有，路我熟。你缺的是一個會說謊的人。","help":"交易價格更好，能買到少見的零件","cost":"到處欠債，債主會找上門；她說的話要打折聽","ch":"聰明、圓滑、愛試探人。從不承認自己做了好事。","sec":"她賺的錢都拿去買一個地方的入境名額，名額只有一個。","love":"擅長調情，卻把真心當成弱點。真的動心時會先躲你。","again":"她被債主扣在路邊當人質，看到你還能笑著打招呼。","part":"給你一張標了油庫的地圖","look":"淡金色長直髮，深藍綠色長風衣、黑色長靴、半指手套"},{"k":"botanist","n":"顧青禾","a":31,"j":"植物學者","bg":"camp","sit":"她在溪邊搭了小溫室，問你車上能不能放得下十二盆苗。","line":"人可以不載，苗請你一定要載走。","help":"每天多得到一些水和蔬菜","cost":"苗箱佔 60 kg，天氣差時會枯","ch":"安靜、有耐心、有點天然呆。替每一盆苗取名字，記得比人名還清楚。","sec":"其中一盆是能在污染土裡長的麥子，有人願意為它殺人。","love":"反應慢半拍，明白之後非常認真。會想一直黏著你。","again":"溫室被踩爛了，她懷裡只剩一盆，還是先問你有沒有喝水。","part":"送你一盆小番茄","look":"黑髮馬尾、夾著一片綠葉，淺綠襯衫、雨靴，斜背裝著幼苗的帆布包"},{"k":"raider","n":"韓緋","a":33,"j":"前掠奪者頭目","bg":"ruins","sit":"她被自己的手下綁在路燈上，叫你別多管閒事，血已經流到鞋子裡。","line":"解開我，你會後悔。不解開，你晚上會睡不著。","help":"多數掠奪者會讓路，威嚇更容易成功","cost":"聚落不歡迎她，其他同行者也會提防","ch":"驕傲、狠、講信用。說出口的話一定做到，包括威脅。","sec":"手下背叛她，是因為她下令不准再搶有孩子的車。","love":"好勝，什麼都想贏你。只有在沒人看見時才肯示弱。","again":"她自己掙脫了，正一個人追殺背叛她的人，問你要不要讓路。","part":"告訴你一條沒有人設卡的小路","look":"暗紅色長髮、眼神銳利，黑色鉚釘皮衣、暗紅圍巾、膝蓋破洞的黑褲"}],LOVE);
return{dec,turn,audit,fresh,view,line}})(),dec=EN.dec,turn=EN.turn,audit=EN.audit,fresh=EN.fresh,view=EN.view,line=EN.line;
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
function msgs(){var a=[].slice.call(doc.querySelectorAll('.message-item,[data-lt="message"]')).filter(function(e){return!e.matches('.summary-message,.is-system-only')&&!e.closest('.summary-message')&&!(e.parentElement&&e.parentElement.closest('.message-item,[data-lt="message"]'))});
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
var mine='',pass=false,going=false;
function judge(t){if(gone||roleNow()!==ROLE||typeof t!=='string'||t===mine)return t;sweep();var c=derive();if(!c.s)return t;
 t=t.split('[[').join('「').split(']]').join('」').replace(/[〔〕]/g,'').replace(/【(結果|不算數|更正|寫法|現在|要去的地方|記事|回報|時空列|同車|眼前的人)】/g,'').replace(/```/g,'');
 var r=turn(c.s,t,c.ai);return O+'〔'+r.code+'〕〔'+r.chip+'〕〔'+(r.s.nt.join('／')||'無')+'〕\n'+r.brief+'\n'+Z+'\n\n'+t}
function put(ta,t){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,t);ta.dispatchEvent(new Event('input',{bubbles:true}))}
function ship(t,own){var ta=q1('textarea.uni-textarea-textarea'),say=function(x){post({t:'note',s:x,back:own?'':t})};if(!t.trim())return;if(!ta)return say('找不到聊天輸入框，請按「回聊天」看看。');if(going||busy())return say('AI 還在回覆，請稍候。');if(!own&&ta.value.trim()&&ta.value!==mine)return say('原生聊天的輸入框裡有草稿，請先回聊天送出或清掉。');
 var o;try{o=judge(t)}catch(e){window.RVS.err=e.message;o=t}if(o===t)return say('還讀不到目前的進度，這句先沒送出，請稍等再試。');
 going=true;mine=o;ta.classList.add('rvs-hide');put(ta,o);post({t:'busy',on:true});var n=0;
 var end=function(ok){going=false;ta.classList.remove('rvs-hide');last='';if(!ok&&ta.isConnected&&ta.value===o){put(ta,own?t:'');mine='';say('沒有送出去，請再試一次。')}};
 (function go(){setTimeout(function(){if(gone||!ta.isConnected||ta.value!==o)return end(true);if(++n>12)return end(false);if(!busy()&&n%4===1){var b=q1('[data-lt="send"]');if(b){pass=true;try{b.click()}finally{pass=false}}}go()},n?220:130)})()}
/* 替玩家按平台的「重新生成」，並按下平台的確認。面板會先問過玩家 */
function redo(){var a=derive().m.a,m=a[a.length-1],no=function(){post({t:'note',s:'找不到「重新生成」，請回聊天操作。'})};if(!m||isUser(m)||a.length<2)return no();if(busy()||going)return post({t:'note',s:'AI 還在回覆，請稍候。'});
 var b=[].slice.call(m.querySelectorAll('span,uni-text,button')).filter(function(e){return!e.children.length&&/^(重新生成|重[說说])$/.test(e.textContent.trim())}).pop();if(!b)return no();going=true;post({t:'busy',on:true});b.click();var n=0;(function ok(){if(gone)return;var d=[].slice.call(doc.querySelectorAll('.fui-dialog__wrap,.uni-modal')).filter(vis)[0],c=d&&[].slice.call(d.querySelectorAll('*')).filter(function(e){return!e.children.length&&/^(确认|確認|确定|確定)$/.test(e.textContent.trim())}).pop();if(c)c.click();if(c||busy()||++n>15){setTimeout(function(){going=false;last='';if(!c&&!busy())no()},c?1500:0);return}setTimeout(ok,200)})()}
/* 玩家縮小面板、在原生聊天自己打字：同樣先組好再送 */
function onTap(e){if(gone||pass||open||roleNow()!==ROLE)return;var b=e.target.closest&&e.target.closest('[data-lt="send"]');if(!b||busy())return;var ta=q1('textarea.uni-textarea-textarea');if(!ta||!ta.value.trim()||ta.value===mine)return;e.preventDefault();e.stopImmediatePropagation();ship(ta.value,true)}
addEventListener('click',onTap,true);
/* ---------- 每 0.6 秒把目前狀態交給面板 ---------- */
var last='';
function mpage(){return!!(window.LTModel&&LTModel.busyPage())||location.pathname.indexOf('modelSelect')>=0}
function tick(){if(gone)return;var r=roleNow();if(r&&r!==ROLE){dispose();rearm();return}
 var on=!!r&&location.pathname.indexOf('historySelect')<0;root.hidden=!on;if(!on||mpage())return;watch();settle();sweep();if(window.LTModel)LTModel.tick();
 var c=derive(),items=c.m.a.slice(-40).map(function(m,i,a){if(isUser(m)){var d=tx(m,'.rvs-s');return{r:'u',t:uText(m),h:tx(m,'.rvs-c'),x:!d}}if(m.querySelector('.sys-kind-model-error'))return{r:'a',e:1,b:[{k:'p',t:'（AI 這次沒有寫出內容，可以按「重說」。）'}]};return{r:'a',b:parseMsg(m)}}).filter(function(x){return x.r==='u'?x.t:x.b.length});
 var o={t:'state',s:c.s,got:c.got||[],no:c.no||[],noEv:c.noEv,missed:c.missed,busy:c.b||going,items:items},k=JSON.stringify(o);if(k===last)return;last=k;if(ready)post(o);
 if(c.s){cap.textContent=line(c.s).replace(/｜/g,' ')+'　油'+c.s.f+' 水'+c.s.w+' 食'+c.s.e;if(car)try{car.contentWindow.postMessage(view(c.s),OR)}catch(e){}}}
function onMsg(e){var d=e.data;if(!d||e.origin!==OR)return;if(car&&e.source===car.contentWindow&&d.rvc===1){last='';return}if(e.source!==frame.contentWindow)return;
 if(typeof d.t==='string'&&d.t.indexOf('model:')===0){if(window.LTModel)LTModel.handle(d);else post({t:d.t==='model:pick'?'model:res':d.t,ok:false,err:'模型切換還沒載入，請稍後再試'});return}
 if(d.rvs!==1)return;if(d.t==='hello'){ready=true;clearTimeout(failT);fail.hidden=true;last='';tick();if(window.LTModel)setTimeout(function(){LTModel.handle({t:'model:cur?'})},600)}else if(d.t==='say')ship(String(d.text||''));else if(d.t==='redo')redo();else if(d.t==='min')setOpen(false)}
addEventListener('message',onMsg);
function dispose(){if(gone)return;gone=true;clearInterval(timer);clearTimeout(failT);eye.disconnect();removeEventListener('message',onMsg);removeEventListener('click',onTap,true);root.remove();css.remove();delete window.RVS}
/* 站內換卡：新卡的啟動碼可能在舊載入器還在時就跑過了，補跑一次 */
function rearm(){var n=0,t=setInterval(function(){if(++n>40){clearInterval(t);return}var a=[].slice.call(doc.querySelectorAll('img[onerror*="_LOADER"],img[onerror*="_MODE"]')).filter(function(i){return i.parentElement&&vis(i.parentElement)&&i.getAttribute('onerror').indexOf('RVS_LOADER')<0});if(!a.length)return;clearInterval(t);var i=a[a.length-1],h=i.getAttribute('onerror');i.removeAttribute('onerror');i.setAttribute('onerror',h);i.src='data:,'+Date.now()},500)}
window.RVS={ver:'1.0',dispose:dispose,derive:derive,judge:judge,open:setOpen};
doc.body.appendChild(root);load();setOpen(true);
(function(){function at(){LTModel.attach({send:post,hide:function(){setOpen(false)}})}if(window.LTModel)return at();var s=el('script');s.src=BASE+'story/lt-model.js?v=2';s.onload=function(){if(!gone)at()};doc.head.appendChild(s)})();
var tries=0;(function hook(){if(gone)return;var L=window.luna;if(L&&typeof L.beforeSend==='function')L.beforeSend(function(t){try{return judge(t)}catch(e){return t}});else if(++tries<60)setTimeout(hook,500)})();
timer=setInterval(function(){try{tick()}catch(e){if(window.RVS)window.RVS.err=e.message}},600);
})();
