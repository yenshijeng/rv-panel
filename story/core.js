/* 末日房車・劇情面板引擎（由聊天版引擎改寫）。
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
if(typeof module!='undefined')module.exports={audit,view,line,bond,person,setData,fresh,enc,dec,opts,parts,read,preview,turn,check,CAPOF:(s,k)=>{G=s;return cap(k)},NM,PK,PLC,WPN,SL,DST};
