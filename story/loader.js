(function(){if(window.RVS)return;
var EN=(function(){/* 末日房車・劇情面板引擎。
   兩道關卡：送出前 turn() 先定大事；AI 回覆後 audit() 審核它提議的小變化。
   原則：玩家送出的那一刻就判好結果，AI 只拿到定案的結果；它提議的變化有種類與上限，過不了就不入帳。
   狀態寫在玩家訊息裡，重新整理、回溯、換裝置都直接從聊天讀回來。
   劇情資料另外放：js/events.js（途中與夜晚）、js/arc.js（專屬劇情）、js/love.js、js/iso.js。 */
const NM={f:'油',w:'水',e:'食物',p:'零件',m:'藥',hp:'體力',car:'車況',am:'子彈'};
const CAP={f:80,w:40,e:45,p:99,m:20,hp:100,car:100,am:12};
const WPN=['獵槍','消防斧','十字弩'];
const DST=['還亮著燈的城市','郊區的世外桃源','一直開，看能開多遠'],DS=['城市','桃源','一直開'];
const PLC={road:['公路休息站','收費亭、翻倒的貨櫃車、幾台沒了輪胎的轎車'],ruins:['廢棄的小鎮','關著鐵門的商店、倒了一半的診所、滿街的碎玻璃'],gas:['加油站','四座加油機、便利商店、後面的維修間'],camp:['溪邊的露營地','空帳篷、烤肉架、一條還乾淨的溪'],rain:['雨裡的發射站','生鏽的鐵塔、亮著一盞燈的小屋、滿出來的接水桶'],storm:['沙塵裡的交流道','吹歪的路牌、半埋在沙裡的轎車、一座能擋風的橋洞']};
const YLD={road:{f:9,w:3,e:3,p:3},ruins:{f:7,w:3,e:6,p:4},gas:{f:22,w:3,e:3,p:3},camp:{f:0,w:10,e:6,p:1},rain:{f:4,w:10,e:2,p:2},storm:{f:6,w:1,e:1,p:3}};
const TW=[26,20,19,17,10,8];
const PRT=[['roof',1,'太陽能板',5,'車頂',60],['roof',2,'瞭望台',8,'車頂',90],['front',1,'鋼樑撞角',6,'車頭',120],['front',2,'絞盤',5,'車頭',70],['body',1,'焊接鋼板',10,'車身',300],['tire',1,'越野胎',5,'輪子',80],['rear',1,'副油箱',5,'車尾',90],['rear',2,'機車架',6,'車尾',150],['rear',3,'備胎',3,'車尾',40],['tank',1,'加大水箱',10,'車底',120],['wash',1,'熱水淋浴間',8,'車內門邊',60],['bunk',1,'上下鋪',6,'車內床位',30],['door',1,'隔間拉門',4,'床和廚房之間',15],['awn',1,'側邊遮雨棚',5,'車側',25]];
const PUSE={太陽能板:'安靜的夜晚，聊天更容易熟',瞭望台:'多睡一人，半夜較不怕偷襲',鋼樑撞角:'衝卡和打鬥更有把握（和絞盤二選一）',絞盤:'拖得動廢車，零件拿得多，修理和脫困更有把握（和撞角二選一）',焊接鋼板:'車子受損減半，很重很耗油',越野胎:'涉水、逃跑更有把握',副油箱:'多裝一些油',機車架:'出發前先知道前面有什麼',備胎:'不怕爆胎',加大水箱:'水可以裝到兩倍，人多時很有用',熱水淋浴間:'一天能洗一次熱水澡，水 −3，大家心情都會好',上下鋪:'多睡一人，少一個人睡前座',隔間拉門:'兩人獨處時，別人不會吃味',側邊遮雨棚:'每晚睡醒，體力多恢復 3'};
const SL=['roof','front','body','tire','rear','tank','wash','bunk','door','awn'],PK=Object.keys(PLC),FAR=99;
/* 終點的樣子，還有結局 */
const DP=[['城市南門','高牆、一排探照燈、一扇真的開著的門'],['桃源','還在的田、還在的屋子、一口乾淨的井']],FIN=['','門在身後關上','第四根手指','燈點起來了','第一場雪','週五晚上','替這裡取個名字'],HOMEAT=['','城裡的住處','城裡的住處','桃源','桃源','原本的城市',''];
const T_={ev:.6,dmg:1.35};
let CH=[],LV={};
const setData=(c,l)=>{CH=c;LV=l};
const Z10=()=>[0,0,0,0,0,0,0,0,0,0];
const fresh=()=>({ph:'exit',day:1,stop:0,dst:0,f:70,w:16,e:16,p:4,m:2,hp:100,car:100,am:0,wp:0,S:[0,0,0,0,0,0,0,0,0,0],pl:0,left:0,who:-1,seen:0,crew:[],rel:[],fv:[],r:(Date.now()^Math.random()*1e9)>>>0,first:0,rt:[],fd:2,lk:4,bad:0,ni:0,ds:2,en:0,mt:1,lj:0,ev:'',ea:-1,eb:-1,q:[],bk:'',ul:0,un:0,met:Z10(),arc:['','','','','','','','','',''],la:0,fi:0,tl:0,sf:0,fl:0,to:-1,hot:0,lv:0,tr:0,end:20,tun:0,fin:0,lg:0,sk:0,gn:0,sq:0,fm:0,ou:0,ln:0,ws:0,pt:0,pb:0,nt:[]});
/* fl：1 掠奪者記仇　2 打鬥加成　4 說清楚了，不吃醋　8 槍聲　16 已經救過一次　32 莎夏不靠通行證　64 已經攤開來說過　128 追兵來過
   sq：今晚誰睡前座　fm：主角自己睡前座　ou：進城時請誰在外面等　ln：篇幅 0 標準 1 長　ws：今天洗過澡了　pt：車身的畫是誰畫的（人物編號＋1）　pb：畫過的人
   end：終點在第幾站（99 是一直開）　tun：0 沒聽過隧道　1 記下位置　2 沒理會　3 決定不回去　lg：這段路或這一站就是終點　sk／gn：問過不走的人／願意一起走的人 */
const PH=['exit','trunk','radio','route','wild','stn','meet','camp','end','ev','over'];
/* ---------- 存檔碼：最後一段是檢查碼，被改過就不採用 ---------- */
const sum=t=>{let h=7;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)};
const NUMS=['day','stop','dst','f','w','e','p','m','hp','car','am','wp','pl','left','who','seen','r','first','fd','lk','bad','ni','ds','en','mt','lj','ea','eb','ul','un','la','fi','tl','sf','fl','to','hot','lv','tr','end','tun','fin','lg','sk','gn','sq','fm','ou','ln','ws','pt','pb'],NEG={who:1,ea:1,eb:1,to:1};
function enc(s){const b=x=>Math.max(0,Math.round(x)).toString(36);const t=['4',PH.indexOf(s.ph),NUMS.map(k=>b(s[k]+(NEG[k]||0))).join(','),s.S.join(''),s.crew.map((k,i)=>[k,b(s.rel[i]),b(s.fv[i])].join('-')).join(',')||'0',s.rt.join(',')||'0',s.ev||'0',s.q.join(',')||'0',s.bk||'0',s.met.join(''),s.arc.map((a,i)=>a?i+a:'').filter(Boolean).join(',')||'0'].join('.');return t+'.'+sum(t)}
function dec(c){const i=String(c).lastIndexOf('.'),t=c.slice(0,i);if(i<0||sum(t)!=c.slice(i+1))return null;const a=t.split('.'),n=x=>parseInt(x,36),l=x=>x=='0'?[]:x.split(',');if(a[0]=='3')return old(a);if(a[0]!='4'||a.length<11)return null;
 const s=fresh(),v=a[2].split(',');s.ph=PH[+a[1]];NUMS.forEach((k,j)=>{if(v[j]!=null)s[k]=n(v[j])-(NEG[k]||0)});s.r=s.r>>>0;s.S=a[3].padEnd(10,'0').split('').map(Number);const cr=l(a[4]).map(x=>x.split('-'));s.crew=cr.map(x=>+x[0]);s.rel=cr.map(x=>n(x[1]));s.fv=cr.map(x=>n(x[2]));s.rt=l(a[5]);s.ev=a[6]=='0'?'':a[6];s.q=l(a[7]);s.bk=a[8]=='0'?'':a[8];s.met=a[9].split('').map(Number);l(a[10]).forEach(x=>s.arc[+x[0]]=x.slice(1));if(!s.ph)return null;
 /* 只有第一章時的存檔：沒有終點資料，第一章玩完的直接接第二章 */
 if(v.length<40){if(s.dst==2)s.end=FAR;if(s.ph=='end'){G=s;s.ph='route';routes()}}return s}
/* 第一站試玩時的舊存檔碼：接得上，試玩結束的那一局會繼續往下開 */
function old(a){if(a.length<28)return null;const n=x=>parseInt(x,36),s=fresh(),cr=a[19]=='0'?[]:a[19].split(':').map(x=>x.split('-'));Object.assign(s,{ph:PH[+a[1]],day:n(a[2]),stop:n(a[3]),dst:+a[4],f:n(a[5]),w:n(a[6]),e:n(a[7]),p:n(a[8]),m:n(a[9]),hp:n(a[10]),car:n(a[11]),am:n(a[12]),wp:+a[13],S:a[14].padEnd(10,'0').split('').map(Number),pl:+a[15],left:+a[16],who:+a[17]-1,seen:+a[18],end:+a[4]==2?FAR:20,crew:cr.map(x=>+x[0]),rel:cr.map(x=>n(x[1])),fv:cr.map(()=>0),r:n(a[20])>>>0,first:+a[21],rt:a[22].split('').map(x=>x+'201'),fd:+a[25],lk:n(a[26]),bad:+a[27],ni:1});s.crew.forEach(k=>s.met[k]=3);if(s.ph=='end'){G=s;s.ph='route';routes()}return s}
/* ---------- 工具 ---------- */
let G,chip,did,mood,stay,gain={};
const rnd=()=>{G.r=(G.r+0x6D2B79F5)>>>0;let t=Math.imul(G.r^G.r>>>15,1|G.r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[Math.floor(rnd()*a.length)],D=x=>{if(x)did.push(x)};
const cap=k=>k=='f'&&G.S[4]==1?140:k=='w'&&G.S[5]==1?80:CAP[k],hasW=i=>!!(G.wp>>i&1),P1=()=>CH[G.who],plc=()=>G.lg&&G.dst<2?DP[G.dst]:PLC[PK[G.pl]],flag=b=>!!(G.fl&b);
const ci=k=>CH.findIndex(c=>c.k==k),has=k=>G.crew.includes(ci(k)),free_=k=>(G.arc[ci(k)]||'').length>=8,burden=k=>has(k)&&G.stop>=3&&!free_(k);
/* 床睡得下 3 位，瞭望台、上下鋪各多 1 位，前座再擠 2 位，總共最多 6 位 */
const seats=()=>3+(G.S[0]==2?1:0)+(G.S[7]?1:0),most=()=>Math.min(6,seats()+2),tight=()=>G.crew.length>seats();
/* 今晚誰睡前座：上車、下車、換車頂都重新算。艾琳怕擠，自己會去前座 */
function front(){const n=Math.max(0,G.crew.length-seats()-(G.fm?1:0)),h=ci('hunter'),want=G.crew.filter(k=>k==h&&!free_('hunter')).concat(G.crew.filter(k=>G.sq>>k&1),G.crew.slice().reverse());return[...new Set(want)].slice(0,n)}
const mask=a=>a.reduce((m,k)=>m|1<<k,0);
/* 睡過一晚的結果：睡前座的人好感少一點，下一晚換人；主角自己去睡，大家都記得 */
function bunk(){const F=front(),h=ci('hunter');let x='';if(G.fm){if(tight()){G.crew.forEach(k=>rchip(k,addRel(k,2)));x='主角在前座睡了一晚，脖子有點僵，床上的人都睡得比平常好。'}}F.forEach(k=>{if(k==h||G.lv&&G.crew.indexOf(k)==ti())return;const r=relOf(k);if(r>20)rchip(k,addRel(k,-Math.min(2,r-20)))});if(F.length)x+=`${F.map(k=>CH[k].n).join('、')}昨晚睡在前座，${F.includes(h)&&F.length==1?'她說那裡比較安靜。':['精神比平常差一點。','先去弄了杯熱的來喝。','說夢到自己在開車。','把座椅調回原位才下車。','被太陽第一個曬醒。','說前座的門會漏風。'][G.day%6]}這件事一句帶過就好。`;
 const rest=G.crew.filter(k=>!F.includes(k));G.sq=mask(rest.slice(0,Math.max(0,G.crew.length-seats())));return x}
const ti=()=>Math.max(0,G.crew.indexOf(G.to)),T1=()=>CH[G.crew[ti()]],relOf=k=>G.rel[G.crew.indexOf(k)]||0,lovers=()=>flag(4)?G.crew.filter(k=>relOf(k)>=80).slice(0,2):[],ready=i=>G.rel[i]>=LV[CH[G.crew[i]].k].th;
const night=s=>s.ph=='wild'||s.ph=='camp'||s.ph=='ev'&&(s.bk=='wild'||s.bk=='camp'),wild=s=>s.ph=='wild'||s.ph=='ev'&&s.bk=='wild';
function add(k,v){const b=G[k];G[k]=Math.max(0,Math.min(cap(k),b+Math.round(v)));if(G[k]>b)gain[k]=1;return G[k]-b}
const much=(k,d)=>d<=0?'沒有':d<(k=='f'?8:4)?'一點點':d<(k=='f'?18:8)?'夠用一陣子的':'不少';
const lv=(k,a,b)=>G[k]<a?'快沒了':G[k]<b?'不多':'還夠';
const list=(o)=>Object.keys(o).filter(k=>o[k]>0).map(k=>much(k,o[k])+NM[k]).join('、');
function addRel(k,v){const i=G.crew.indexOf(k);if(i<0)return 0;if(v>0&&burden('raider')&&CH[k].k!='raider')v*=.85;const b=G.rel[i];G.rel[i]=Math.max(0,Math.min(100,Math.round(b+v)));return G.rel[i]-b}
const rchip=(k,d)=>{if(d)chip.push(`${CH[k].n}好感 ${d>0?'+':'−'}${Math.abs(d)}`)};
/* 平常相處的好感：每人一天最多 14，免得一直聊就滿 */
const DAILY=14;
function like(n,i){if(i==null)i=ti();n=Math.min(n,DAILY-G.fv[i]);if(n<=0)return 0;G.fv[i]+=n;const d=addRel(G.crew[i],n);rchip(G.crew[i],d);return d||1}
const weight=()=>{let w=has('botanist')&&!free_('botanist')?60:0;PRT.forEach(x=>{if(G.S[SL.indexOf(x[0])]==x[1])w+=x[5]});return w};
function passDay(){G.day++;G.fv=G.crew.map(()=>0);G.hot=0;G.lv=0;G.tr=0;G.fm=0;G.ws=0;const m=G.crew.length+1,fl=x=>Math.floor(x+rnd());const nw=m-(has('botanist')?1:0),ne=fl(m*(has('inn')?.7:1)-(has('botanist')?.8:0)),dw=nw+add('w',-nw),de=ne+add('e',-ne);
 if(dw>0){add('hp',-Math.min(16,dw*6));D('水喝完了，嘴唇都裂了。')}if(de>0){add('hp',-Math.min(10,de*4));D('食物吃完了，肚子一直在叫。')}if(!dw&&!de)add('hp',has('doctor')?3:1)}
/* ---------- 事件：從代碼還原標題、內文與選項 ---------- */
const nm=(t,a,b)=>t.replace(/\{a\}/g,a>=0&&CH[a]?CH[a].n:'').replace(/\{b\}/g,b>=0&&CH[b]?CH[b].n:'');
function evt(s){G=s;const c=s.ev,k=c[0];let t='',x='',o=[],raid=0;
 if(k=='L'){const e=LOC[PK[+c[1]]][+c[2]];[t,x,o]=e}
 else if(k=='N'){const e=NIGHT[parseInt(c[1],36)];t=e[2];x=e[3];o=e[4];raid=['raid','pity','track','seen'].includes(e[0])}
 else if(k=='A'){const e=ARC[CH[+c[1]].k].a[+c[2]-1];t=e.t;x=e.x;o=e.o}
 else if(k=='C'){t='一台一樣的車';x='路邊停著一台和你同款的露營車，車門開著，桌上擺著兩副碗筷。駕駛座上有一本里程紀錄，每一站都寫了日期，寫到第 19 站就停了。裡面夾著一張便利商店的發票，是你原本那個世界的店，日期是去年。你不是第一個從隧道出來的人。';o=[['帶走紀錄本','',null,'第一頁寫著：「出了隧道以後，先找水，再找油，最後才找人。但最好有人。」',{rel:2,safe:1}],['搬走能用的東西','',null,'車主保養得很好。你忍不住先把碗筷收進櫃子裡。',{p:6,f:16}],['把車門關上，不動它','',null,'你敲了敲車頂，像在跟同鄉打招呼。',{rel:5}]]}
 else if(k=='B'){const h=Math.round(s.f/3),w=-Math.round(s.w/3),e=-Math.round(s.e/3);t='設卡';x='三台改裝車橫在路上，旗子上畫著一隻沒有眼睛的狗。是掠奪者，有自己的地盤和規矩：過路，留下三分之一。';o=[['交出三分之一','',null,'他們數得很仔細，還給你開了一張收據。',{f:-h,w,e,raw:1}],['跟他們談','talk',.5,'帶頭的人笑了：「就當交個朋友。」他只拿走一桶油。',{f:-8},'談到一半，他抬手看錶。「時間到。」他們動手拿走三分之一，還推了你一把。',{f:-h,e,hp:-6,raw:1}],['衝過去','fight',.45,'路障飛了起來。後面的人罵著你的車牌。',{car:-10,grudge:1},'車頭卡在鐵架上，硬拖了一百公尺才甩開。',{car:-24,hp:-8,grudge:1}]];if(has('raider'))o=[['讓韓緋出面','',null,'韓緋搖下車窗。設卡的人臉色變了，自己把路障搬開。',{f:10,rel:3}]].concat(o)}
 else if(k=='F'){t='大岔路';x='高架橋斷成兩截，橋下是交換消息的地方。往城市的車隊在排隊，有個從桃源方向走回來的老人，還有一輛車停在正中間，車主說他在這裡停了兩個月。你只來得及找一個人問。';o=[['問排隊的人','',null,'「一台車收四個人，開車的也算。」他壓低聲音，「多出來的要在外面等，十天才再開一次名單。」',{}],['問老人','',null,'他的鞋底是濕的泥。「水是真的，地也是真的。」他想了想，「就是沒有人。」',{}],['問停在中間的人','',null,'「兩邊都有人回來，」他說，「回來的人都不說話。你要是不想選，路是開不完的。」他把多的油給了你。',{f:20}]]}
 else if(k=='D'){t='一間上鎖的獵具行';x='鐵門被車撞歪了一半，剛好夠你側身進去。架上幾乎空了，櫃台後面還剩下幾樣東西。車內的牆上只掛得下兩把。';const n=WPN.filter((_,i)=>s.wp>>i&1).length;o=n>1?[]:WPN.map((w,i)=>[`拿走${w}`,'',null,`你把${w}掛到車內的牆上，和原本那把並排。`,i?{take:i+1}:{take:1,am:4}]).filter((_,i)=>!(s.wp>>i&1));if(s.wp&1)o.push(['只拿子彈','',null,'抽屜最裡面有一個沒拆過的紙盒。',{am:5}]);o.push(['把架子拆了當零件','',null,'你把架子一根一根拆下來，手上都是灰。',{p:5}])}
 else if(k=='T'){t='現在還能改道';x=s.stop==8?`橋下有三條路。原本要去的是${DST[s.dst]}。在這裡改道，不用多繞。`:`路口的牌子還看得清楚。原本要去的是${DST[s.dst]}。${s.dst==2?'想要有個終點，現在可以決定。':'從這裡改道，要多走兩站。'}`;o=[['照原路走','',null,'你把地圖折好，方向沒有變。',{}]];[0,1,2].forEach(d=>{if(d!=s.dst)o.push([['改去城市','改去桃源','哪裡都不去，一直開下去'][d],'',null,`你打了方向燈，雖然後面沒有車。新的方向：${DST[d]}。`,{dst:d+1}])})}
 else if(k=='G'){const a=+c[1],p=Math.min(.9,.45+relOf(a)/100);t=CH[a].n+'要下車';x=`${CH[a].n}已經把東西收好了。${WHY[CH[a].k]}。她等著聽你怎麼說。`;o=[['請她留下來','talk',p,'她把行李放回架子上。「你欠我一次。」',{relA:8},'她抱了你一下，然後下了車。',{gone:1}],['祝她順利','',null,'她走出幾步，又回來把一包東西放在你手上，才真的離開。',{e:4,gone:1}]]}
 else if(k=='R'){const a=+c[1],b=+c[2];t='要說清楚嗎';x=`早上，${CH[a].n}和${CH[b].n}同時看著你，又同時移開眼睛。${CH[b].n}先開口：「我們談過了。你也該說點什麼。」`;o=[['兩個人我都不想放手','',null,`${CH[a].n}看了${CH[b].n}一眼：「我可以。妳呢？」${CH[b].n}想了想，說床要換大一點的。`,{relA:5,relB:5,open:1}],[`我選${CH[a].n}`,'',null,`${CH[b].n}點點頭，說她知道了，然後一整天都坐在離你最遠的位子。`,{relA:10,relB:-12}],[`我選${CH[b].n}`,'',null,`${CH[a].n}點點頭，說她知道了，然後一整天都坐在離你最遠的位子。`,{relB:10,relA:-12}]]}
 else if(STORY[k]){const e=STORY[k](s);t=e.t;x=e.x;o=e.o;raid=e.raid||0}
 else if(c=='X0'){t='槍聲引來的人';x='後照鏡裡多了兩台機車。他們聽見了上次的槍聲，知道這附近有人帶著好東西。';raid=1;o=[['甩掉他們','tire',.6,'你鑽進一條窄路，機車的聲音越來越遠。',{f:-3},'他們追了很久，還在你的車門上留下幾個洞。',{car:-10,f:-4}],['丟一箱補給給他們','',null,'他們停下來搶箱子，沒有再追。',{e:-4,w:-3}]]}
 else if(c=='X1'){t='後面有車';x='後照鏡裡有一台深色的車，已經跟了二十公里。秦嵐看了一眼：「是來找我的。」';raid=1;o=[['甩掉它','tire',.6,'你連轉三個彎，再抬頭時，後面只剩灰塵。',{f:-4,rel:2},'它咬得很緊，擦撞了兩次才放棄。',{car:-12,f:-4}],['停車，讓秦嵐處理','fight',.6,'她走過去，說了一句話。那台車掉頭走了。',{f:6},'對方先動了手。',{hp:-10}]]}
 if(hasW(0)&&s.am)o=o.flatMap(z=>{const g=GUNT[z[0]];return g&&s.am>=g[3]?[z,[g[0],'gun',null,g[1],{...g[2],am:-g[3]}]]:[z]});
 const N=y=>nm(y,s.ea,s.eb);return{t:N(t),x:N(x).replace(/\n/g,''),raid,o:o.filter(z=>!(z[7]=='crew'&&!s.crew.length)).map(z=>({t:N(z[0]),tag:z[1],p:z[2],w:N(z[3]||''),we:z[4]||{},l:N(z[5]||''),le:z[6]||{},ws:z[8],ls:z[9],pr:prob(z,raid)}))}}
/* ---------- 第二、三章主線 ---------- */
const KEEP=/^[AGRTFDCHOQUYEV]/,names=a=>a.map(k=>CH[k].n).join('、'),TUNO=['照地圖去找那條隧道','',null,'你翻到紀錄本的最後一頁，照著地圖開進山裡。',{tunnel:1}];
const havenNeed=s=>[['水',has('botanist')||s.p>=6,'懂種植的人，或一些零件'],['糧食',has('botanist')||has('inn')||s.e>=20,'會張羅吃的人，或更多食物'],['醫療',has('doctor')||s.m>=5,'醫生，或更多藥'],['防守',has('soldier')||has('raider')||has('hunter')||s.S[2]==1,'能打的人，或車身鋼板']];
const STORY={
 H:s=>{const T=[['被趕出來的人','路邊坐著一個穿乾淨外套的男人，手背上蓋著紅章。他說城裡有熱水、有電影，也有一扇只往裡開的門。'],['沒人收的信','郵筒旁散落一地的信，寄件地址都是桃源。信裡寫著收成很好、請快點來。最近的一封，是八個月前。'],['念里程數的人','收音機裡有人在念里程數，一站一站地念。念到第十站時，數字和你們的一樣。']][s.dst];return{t:T[0],x:T[1],o:[['停下來弄清楚','',null,'知道得越多，車裡越安靜。不過心裡有了底。',{rel:3,safe:1}],['留下一點東西，繼續開','',null,'你留下一點東西，也帶走一點東西。',{e:-2,f:16,rel:4}],['先顧自己的補給','',null,'你翻遍附近，把能用的都搬上車。',{w:12,e:9}]]}},
 O:s=>({t:'里程紀錄的主人',x:'一個男人在路邊修一台腳踏車。他先看你的車，再看你的鞋，手上的扳手停了下來。「你也是從隧道出來的？」他就是第三站那台同款露營車和那本里程紀錄的主人。他說隧道會換地方，他找了一年，有一次只差半天。',o:[['告訴他，你看過他的車','',null,'「她是這裡的人，她選擇留在某個地方。」他說，「我選擇繼續找。後來發現我們都沒有錯。」他把工具全送給你。',{p:7,rel:5}],['載他一段','',null,'他在副駕駛座睡得很熟，夢話裡有一個你也住過的城市。下車時，座位上留了一條乾淨的毯子和一袋食物。',{f:-4,e:14,rel:4}],['問他後不後悔','',null,'「看到燈的時候會。」他想了想，「不是城裡的燈，是別人家的燈。」他把水壺裝滿還給你。',{w:12,hp:4,rel:3}]]}),
 Q:s=>{const T=[['入口的規矩','一張城門公告被風吹到擋風玻璃上：每車四人，含駕駛，其餘的人登記候補。通緝名單印在背面。'],['空的村子','你們遇到從桃源離開的最後一戶。「不是地方不好，」婦人說，「是人不夠。要留下來，得有水、有糧、有人會醫病、有人守得住。」'],['油價','路邊的油開始用食物換，一天一個價錢。站務說，再往前走，會更貴。']][s.dst];return{t:T[0],x:T[1],o:[['跟車上的人談談','',null,s.crew.length?'每個人都說了一點真話。':'你跟自己談了談，結論是先吃飯。',{rel:6,hp:4}],['先把補給備好','',null,'能換的都換了。',{f:20,w:8,e:8}]]}},
 U:s=>({t:'隧道又出現了',x:'路邊有人在烤火，講昨晚看到的怪事。「山壁上多了一條隧道。我白天才走過那裡，明明沒有。」他把手靠近火，「裡面有光，還有很多車子的聲音。好多好多車。」沒有人相信他。只有你停下了手上的事。',o:[['問清楚位置，記在地圖上','',null,'你把位置寫在紀錄本最後一頁，然後合起來。還不用現在決定。到了終點之前，都可以去找它。',{tun:1}],['當作沒聽見','',null,'你把水喝完，說該上路了。可是整個晚上，你都記得那個位置。',{tun:2}]]}),
 Z:s=>{const k=['raider','soldier','smuggler'].find(burden),T={raider:'韓緋的舊部把路堵了。帶頭的人說，只要她下車。',soldier:'追秦嵐的人這次開了三台車。他們要她，也要那只箱子。',smuggler:'莎夏的債主親自來了，帶著帳本和七個人。'};return{raid:1,t:'追上來的人',x:k?T[k]:flag(1)?'那面沒有眼睛的狗旗又出現了。他們記得你的車牌。':'是第五站設卡的那群掠奪者。這次他們想要整台車。',o:[['一起打回去','fight',.5,'天亮時，路上只剩你們的車。',{f:30,p:4,rel:8},'你們逃了出來，每個人身上都有傷。',{hp:-18,car:-18}],['全速甩開','tire',.55,'車子發出從沒聽過的聲音，但它撐住了。',{f:-10,rel:3},'後輪中彈，你用輪框又開了三公里。',{car:-22,f:-10}],['用補給換一條路','',null,'他們拿走一半。沒有人受傷。',{f:-Math.round(s.f/2),w:-Math.round(s.w/2),e:-Math.round(s.e/2),raw:1}]]}},
 Y:s=>({t:`第 ${s.stop} 站`,x:`你在紀錄本上寫下新的數字：${s.stop} 站，${s.day} 天。再往前，油更少，路更長。這裡沒有名字，風很小，看得到很遠的地方。`,o:[['繼續開','',null,'你把紀錄本合起來，發動了車子。',{}],['夠了，去城市','',null,'你在地圖上圈出城市的位置。還有五站。',{dst:1}],['夠了，去桃源','',null,'你在地圖上圈出桃源的位置。還有五站。',{dst:2}],['停在這裡，不走了','',null,'你熄了火。',{fin:6}]].concat(s.tun==1?[TUNO]:[])}),
 E:s=>{if(s.dst==1){const q=havenNeed(s),n=q.filter(x=>x[1]).length,m=q.filter(x=>!x[1]);return{t:'桃源',x:`水是甜的。田還在，屋子也還在，只是一個人都沒有。門上掛著一塊木牌：「來的人，請把燈點起來。」要在這裡過冬，得有水、有糧食、有醫療、守得住，四樣至少要有三樣。${m.length?'現在還缺'+m.map(x=>x[0]+'（要'+x[2]+'）').join('、')+'。':'四樣都有了。'}`,o:[n>2?['把燈點起來，留下來','',null,'你把燈點了起來。',{fin:3}]:['硬是留下來','',null,'缺的東西，以後再想辦法。',{fin:4}],['記住這裡，繼續開','',null,'你把木牌擺正，回到駕駛座。',{turn:1}]].concat(s.tun==1?[TUNO]:[])}}
  const pass=has('smuggler')&&relOf(ci('smuggler'))>=40&&!flag(32),mx=pass?4:3,c=s.crew.filter(k=>CH[k].k!='raider'),ex=c.length-mx-c.filter(k=>s.ou>>k&1).length,over=ex>0,nw=c.filter(k=>!(s.ou>>k&1));
  return{t:'南門，日出',x:`門真的開著，裡面真的有燈。守衛伸出四根手指：「連你，四個。多的人登記名字，十天後再開一次門。」${pass&&c.length>3?'莎夏把一張皺掉的通行證拍在桌上：「五個。別看我，我今天心情好。」':''}${over?`車上的人比名額多${['零','一','兩','三'][ex]||ex}個，沒有人先開口。`:''}${has('raider')?'韓緋的臉就印在門邊的通緝名單上。她把領子拉高：「你們走正門。我有我的路。」':''}`,o:(!s.crew.length?[['自己一個人進城','',null,'你把名字寫在登記簿上，走了進去。',{fin:1}]]:!over?[['大家一起進城','',null,'守衛數了兩次，揮手放行。',{fin:1}]]:nw.map(k=>[`請${CH[k].n}先在外面等十天`,'',null,`${CH[k].n}點點頭，說車子交給她。`,ex>1?{wait:k+1}:{fin:1,out:k+1}]).concat(has('soldier')?[['讓秦嵐去談','',null,'秦嵐跟守衛說了三分鐘的話。',{fin:2}]]:[])).concat([['掉頭，繼續開','',null,'你把車頭轉了過來。沒有人問要去哪裡。',{turn:1}]],s.tun==1?[TUNO]:[])}},
 V:s=>{const kn=s.crew.filter(k=>s.tl>>k&1),no=s.crew.filter(k=>!(s.tl>>k&1)),go=s.crew.filter(k=>s.gn>>k&1);return{t:'隧道口',x:`霧裡真的有一條隧道，另一頭的光是橘色的。聽得到喇叭聲，很多很多，有人在按，有人在罵。是塞車。那是你原本的世界。隧道不會停很久。${no.length?names(no)+'不知道這是什麼地方，看著你，等你解釋。':''}${go.length?names(go)+'已經坐進副駕駛座，等你開車。':''}`,o:kn.filter(k=>!(s.sk>>k&1)&&!(s.gn>>k&1)).map(k=>[`問${CH[k].n}要不要一起走`,'',null,'',{ask:k+1}]).concat(no.filter(k=>relOf(k)>=45).map(k=>[`告訴${CH[k].n}你從哪裡來`,'',null,'',{told:k+1}]),[[go.length?'一起開進去，回家':s.crew.length?'自己開進去，回家':'開進去，回家','',null,'你踩下油門。',{fin:5}],['留在這個世界','',null,'你站在洞口聽了很久，直到分得出每一種喇叭聲。然後霧散了，山壁又只是山壁。沒有人問你為什麼。',{notun:1}]])}}};
/* 結局的文字。寫完就定案，後面是尾聲 */
function finish(n,out){const all=G.crew.slice(),L=all.slice().sort((a,b)=>relOf(b)-relOf(a))[0],lv=L!=null&&relOf(L)>=80,ra=has('raider'),W=all.length?'他們':'主角';let x='';
 if(n==1){const o=all.filter(k=>k===out-1||G.ou>>k&1),i=all.filter(k=>!o.includes(k)&&CH[k].k!='raider');x=`門在身後關上。${W}領到鑰匙、幾張熱水券，和一張寫著規矩的紙。${i.length?names(i)+'站在主角旁邊，誰也沒有先開口。':'只有主角一個人。'}${o.length?`${names(o)}在門外替他們看著車。第十天，門又開了，主角站在最前面等她。`:''}${ra?'第三天晚上有人敲窗，韓緋坐在陽台上，問有沒有吃的。':''}`}
 else if(n==2)x='門開了，所有人都進得去，只有秦嵐往軍營的方向走。「每週日放假。」她把輪班表塞給主角，上面的每個週日都圈了起來。';
 else if(n==3)x=(havenNeed(G).every(q=>q[1])?'第一個冬天過得比想像中暖。春天時，遠處出現了一對車燈，'+W+'把門口的木牌擦乾淨，多煮了一鍋飯。':'第一個冬天很難過，但是'+(all.length?'所有人都':'主角')+'撐到了春天。融雪那天，田裡長出第一株芽。')+(lv?`${CH[L].n}把主角的外套掛在她的旁邊，從此沒有再移開。`:'');
 else if(n==4)x='地方是真的，可是缺的東西也是真的。撐到第一場雪，'+(all.length?'大家都':'主角')+'瘦了一圈。車子還停在門口，油箱是滿的，隨時可以再上路。';
 else if(n==5){const g=all.filter(k=>G.gn>>k&1),l=all.filter(k=>!g.includes(k));x=`隧道比平常長。出來的時候，前面是一整排紅色的車尾燈，有人不耐煩地按了喇叭。手機跳出十七則訊息，日期只過了兩天。${g.length?`${names(g)}趴在車窗上，看著滿街的燈，眼睛一直沒有眨。`:'主角在路邊停下來，把車裡每一個空位都看了一遍。'}${l.length?`${names(l)}留在隧道的另一頭，把霧看到散了才走。`:''}${g.length?'後來：'+g.map(k=>HOMEL[CH[k].k]).join(''):l.length?'後來主角每次上山，都會特地走那條隧道。':''}`;G.rel=G.rel.filter((_,i)=>g.includes(G.crew[i]));G.fv=G.fv.filter((_,i)=>g.includes(G.crew[i]));l.forEach(k=>G.met[k]=2);G.crew=g}
 else x=`這裡沒有名字，所以${W}替它取了一個。${lv?CH[L].n+'在主角旁邊伸了個懶腰。':'天黑以後，星星很多。'}`;
 if(n!=5){if(G.tun==3)x+='主角本來可以回去的，他已經很久沒有想起這件事了。';const d=G.crew.filter(k=>free_(CH[k].k)).slice(0,3);if(d.length)x+='後來：'+d.map(k=>ARC[CH[k].k].end.replace(/你/g,'主角')).join('')}
 G.fin=n;G.ph='end';G.ev='';G.bk='';G.q=[];G.hot=0;G.ou=0;chip.push('結局：'+FIN[n]);D(`這是這一局的結局「${FIN[n]}」，照這個寫，可以比平常長一點，好好收尾：${x}`);stay='寫到結局的最後一個畫面就停。'}
const MOD={fight:()=>(has('soldier')?.2:0)+(has('raider')?.15:0)+(has('hunter')?.1:0)+(G.S[1]==1?.1:0)+(flag(2)?.1:0)+(hasW(1)?.12:0)+(hasW(2)?.05:0)+(hasW(0)&&G.am?.05:0),talk:()=>(has('smuggler')?.12:0)+(has('inn')?.1:0)+(has('raider')?.05:0),fix:()=>(has('mechanic')?.2:0)+(G.S[1]==2?.1:0),tire:()=>(G.S[3]?.25:0)+(G.S[1]==2?.15:0)+(has('trucker')?.1:0)};
const prob=(z,raid)=>z[2]==null?1:Math.min(.95,z[2]+(MOD[z[1]]?MOD[z[1]]():0)+(hasW(2)&&QUIET.includes(z[0])?.2:0)+(raid&&G.S[0]==2?.12:0)+(raid&&night(G)&&(G.fm||front().length)?.08:0));
/* 結果入帳 */
function eff(e,ev){const A=G.ea,B=G.eb;for(const k in e){let v=e[k];
 if(k=='raw')continue;
 if(k=='day'){for(let i=0;i<v;i++)passDay();chip.push(`多花 ${v} 天`)}
 else if(k=='rel')G.crew.forEach(c=>rchip(c,addRel(c,v)));
 else if(k=='relA'||k=='relB'){const c=k=='relA'?A:B;if(c>=0)rchip(c,addRel(c,v))}
 else if(k=='safe'){G.sf=2;chip.push('接下來兩段路較安全')}
 else if(k=='grudge')G.fl|=1;else if(k=='open')G.fl|=4;else if(k=='nopass')G.fl|=32;else if(k=='tease'){if(night(G))mood='氣氛很近，可以曖昧，但還沒有更進一步。'}
 else if(k=='gun'){if(hasW(0))add('am',6);else G.fl|=2;chip.push('打鬥更有把握')}
 else if(k=='take'){G.wp|=1<<(v-1);chip.push('帶上'+WPN[v-1])}
 else if(k=='fm'){G.fm=1;chip.push('今晚你睡前座')}else if(k=='swap'){G.sq=mask(front().map(x=>x==A?B:x))}
 else if(k=='gone'){if(A>=0)drop(A,2)}
 else if(k=='dst')reroute(v-1,G.stop==8||G.ev=='Y');
 else if(k=='tun'){G.tun=v;chip.push(v==1?'記下隧道的位置':'沒有理會')}
 else if(NM[k]){if(ev&&!e.raw){if(v>0&&'fwe'.includes(k))v*=T_.ev;if(v<0&&(k=='hp'||k=='car'))v*=T_.dmg}if(k=='car'&&v<0&&G.S[2])v/=2;if(k=='hp'&&v<0&&has('soldier'))v*=.7;add(k,v)}}}
function drop(k,m){const i=G.crew.indexOf(k);if(i<0)return;G.crew.splice(i,1);G.rel.splice(i,1);G.fv.splice(i,1);G.met[k]=m;if(G.to==k)G.to=-1;chip.push(CH[k].n+'下車')}
function reroute(d,free){if(d==G.dst)return;const o=G.dst;G.dst=d;G.end=d==2?FAR:o==2?Math.max(20,G.stop+5):G.end+(free?0:2);chip.push(d==2?'一直開下去':'改往'+DS[d]);const dn=[];G.crew.slice().forEach(k=>{const w=(WANT[CH[k].k]||[0,0,0])[d];if(w>0){rchip(k,addRel(k,6))}else if(w<0){dn.push(CH[k].n);if(relOf(k)>=40)rchip(k,addRel(k,-6));else G.q.unshift('G'+k)}});if(dn.length)D(dn.join('、')+'不太想去那裡，看著窗外，沒有說話。')}
/* 開始一件事。bk 是處理完要回去的階段 */
function begin(code,bk){G.ev=code;G.bk=bk;G.ph='ev';if(code[0]=='N'){const e=NIGHT[parseInt(code[1],36)],m=G.crew;const F=front(),cw=['crowd','seen'].includes(e[0])&&F.length;G.ea=cw?F[0]:m.length?pick(m):-1;const r=m.filter(x=>x!=G.ea&&!(cw&&F.includes(x)));G.eb=r.length?pick(r):-1}else if(code=='Z'){const k=['raider','soldier','smuggler'].find(burden);G.ea=k?ci(k):-1;G.eb=-1}else if('AGR'.includes(code[0])){G.ea=+code[1];G.eb=code[0]=='R'?+code[2]:-1}else{G.ea=G.crew.length?G.crew[ti()]:-1;G.eb=-1}const e=evt(G);chip.push(e.t);D(`這時遇到一件事（「你」就是主角，照這個演）：${e.x}`);stay='停在主角要決定怎麼做的時候。不要替他選，不要先寫後果。'}
function follow(bk){if(G.q.length)begin(G.q.shift(),bk);else{G.ev='';G.ph=bk;G.bk='';if(bk=='camp'||bk=='wild')D(/天亮|早上|清晨/.test(did.join(''))?'事情過去了，天還沒完全亮，還能再休息一會。':'事情過去了，還是同一個晚上。')}}
function resolve(i,own){const e=evt(G),o=e.o[i],bk=G.bk,code=G.ev,ok=o.tag=='gun'||rnd()<o.pr;D(own||`玩家選擇：${o.t}。${o.p==null?'':ok?'成功了。':'沒有成功。'}結果（照這個演）：${ok?o.w:o.l}`);const E=ok?o.we:o.le;if(o.tag=='gun')G.fl|=8;if(code=='Z')G.fl|=128;
 if(E.ask||E.told){const k=(E.ask||E.told)-1,n=CH[k].n;did=[];if(E.told){G.tl|=1<<k;rchip(k,addRel(k,10));D(`主角在隧道口把祕密告訴${n}：另一頭是他原本的世界。她的反應（照這個演）：${TELL[CH[k].k]}`)}else if(relOf(k)>=80){G.gn|=1<<k;chip.push(n+'願意一起走');D(`主角問${n}要不要一起走。她看著那片光，很久沒有說話，然後繞到副駕駛座，拉開門，坐了進去。「我沒看過塞車。你最好說話算話。」還沒有開進隧道。`)}else{G.sk|=1<<k;chip.push(n+'想留下來');D(`主角問${n}要不要一起走。她搖搖頭，替他把衣領拉好。${STAY[CH[k].k]}她是認真的，主角還沒有決定自己走不走。`)}stay='停在隧道口，主角還沒有開進去。';return}
 if(E.wait){const k=E.wait-1;G.ou|=1<<k;did=[];chip.push(CH[k].n+'在外面等');D(`主角請${CH[k].n}先在城外等十天。她點點頭，把行李放回車上，說車子她會看著。名額還是不夠，守衛還在等，主角還要再選一個人。`);stay='停在主角還要再選一個人的時候，不要替他選。';return}
 if(E.tunnel){did=[];D('主角照著紀錄本最後一頁的地圖，把車開進山裡。');G.ev='';begin('V',bk);return}
 if(E.fin){did=[];finish(E.fin,E.out);return}
 if(E.notun){G.tun=3;chip.push('留在這個世界');G.q.unshift(G.lg?'E':'Y')}
 if(E.turn){G.ou=0;G.lg=0;G.pl=0;reroute(2,1);D('車子停在離門口有一段路的地方過夜，明天再上路。')}
 if(code[0]=='A'){const k=+code[1],p=+code[2];G.arc[k]=(G.arc[k]||'').slice(0,(p-1)*4)+p+i+(ok?1:0)+G.stop.toString(36);G.la=G.stop;if(p==2)D(ARC[CH[k].k].free)}
 if(code=='B'&&!E.raw&&!ok)G.fl|=1;const b4={...G};eff(E,1);D(changed(b4));if(E.hp<0&&burden('doctor')&&G.m&&rnd()<.5){add('m',-1);add('hp',8);D('許靜言沒有多問，直接打開藥箱替他處理傷口。')}
 if(code[0]=='R')G.fl|=64;G.ev='';if(code=='F')G.q.unshift('T');if(code=='T'&&G.stop==15){D((G.crew.length?'他們':'主角')+'在一座沒人的休息站停了一整晚，把車裡裡外外清過一遍'+(G.crew.length?'，也把欠彼此的話說了一些':'')+'。主角在紀錄本上寫下第十五站。');const m=G.crew.length+1;add('f',26);add('w',m*4);add('e',m*4);add('p',4);add('m',1);chip.push('第二章　同車的人・完')}if(code=='T'&&G.stop==8){D('橋下的人湊了一頓飯，主角把車加滿，在紀錄本上寫下第八站。');const m=G.crew.length+1;add('f',26);add('w',m*4);add('e',m*4);add('p',4);add('m',1);chip.push('第一章　上路・完')}
 if(down())return;if(G.ph=='ev'||G.ph==bk)follow(bk)}
/* 把實際的增減講給 AI 聽，免得正文和數字對不上 */
function changed(b){const g=[],l=[];for(const k of['f','w','e','p','m','am']){const d=G[k]-b[k];if(d>0)g.push(k=='am'?'幾發子彈':much(k,d)+NM[k]);else if(d<0)l.push(k=='am'?'子彈':NM[k])}return(g.length?`主角因此得到${g.join('、')}。這一段就要寫到東西已經搬上車，不要留到之後才去拿。`:'')+(l.length?`用掉或失去一些${l.join('、')}。`:'')+(G.hp<b.hp-3?'主角受了傷。':'')+(G.car<b.car-3?'車子受損了。':'')}
/* 用自己的辦法處理：看用的是哪一種手段 */
const WAY=[['fight',/打(?!開|聽|招呼|電話|包|掃|算|獵|水)|揍|攻擊|砍|制伏|撲|踢|威脅|嚇|埋伏|偷襲|動手|瞄準|大喊|吼|拿.{0,4}(槍|斧|弩)/],['tire',/衝|加速|油門|甩|逃|跑/],['fix',/修|撬|拆|敲開|切開|踹開|撞開/],['talk',/談|勸|說服|問|商量|道歉|交涉|拜託|解釋|幫|救|扶/],['leave',/離開|繞過|不管|開走|不理|走人|裝作/]];
let named=0;
function improvise(w,gun){const e=evt(G),bk=G.bk;let best={};e.o.forEach(o=>{const v=['f','w','e','p','m'].reduce((a,k)=>a+Math.max(0,o.we[k]||0),0);if(v>(best.v||0))best={v,o}});if(KEEP.test(G.ev))return false;if(w=='soft'){const a=G.ea;D('玩家用自己的方式回應：照他說的演，在場的人照個性反應。演完，剛才那件事就過去了，不要再回到同一個畫面。');if(a>=0&&(G.to<0||G.to==a||!named))rchip(a,addRel(a,3));G.ev='';follow(bk);return true}
 if(w=='leave'){if(G.ev=='B'){D('主角掉頭改走小路，掠奪者沒有追上來，可是多繞了一天。');G.ev='';eff({day:1,f:-10,raw:1});if(!down())follow(bk);return true}D('主角沒有插手，離開了現場。沒有得到什麼，也沒有損失。');G.ev='';follow(bk);return true}
 const p=gun?.95:Math.min(.9,.5+(MOD[w]?MOD[w]():0)),ok=rnd()<p;if(gun){add('am',-1);G.fl|=8}D(`玩家用自己的辦法處理（照他說的做法演過程）。${ok?'有效，事情解決了。':'沒有成功，主角吃了虧，不過人脫身了。'}`);
 if(ok&&e.raid&&w=='talk'){eff({e:-2,raw:1});D('對方拿了一點食物就走了，沒有動手。')}else if(ok){const g={},b4={...G};if(best.o)for(const k of['f','w','e','p','m'])if(best.o.we[k]>0)g[k]=Math.max(1,Math.round(best.o.we[k]*.6));eff(g,1);D(changed(b4)||'沒有得到物資。')}else{const b4={...G};eff({hp:-7,car:e.raid||G.ev=='B'?-7:0},1);D(changed(b4))}if(G.ev=='B')G.fl|=1;G.ev='';if(!down())follow(bk);return true}
/* 倒下：第一次有人救，第二次就到這裡 */
function down(){if(G.hp>0&&G.car>0)return false;if(!flag(16)){G.fl|=16;G.ev='';G.q=[];['f','w','e'].forEach(k=>G[k]=Math.max(k=='f'?20:(G.crew.length+1)*3,Math.round(G[k]/2)));G.hp=45;G.car=Math.max(45,G.car);G.day+=2;G.ph=night(G)&&G.bk!='wild'?'camp':G.bk=='wild'?'wild':'camp';G.bk='';chip.push('撐過來了，這樣的機會只有一次');if(G.crew.length){const c=T1();D(`主角倒下了，不記得經過。醒來已經是兩天後的晚上，${c.n}坐在旁邊，眼睛是紅的，手上都是機油和血。「兩天。」她說，「不准再有下次。」`);addRel(G.crew[ti()],8)}else D('主角倒下了，不記得經過。醒來已經是兩天後的晚上，身上蓋著一條陌生的毯子，旁邊放著一壺水。不知道是哪個路過的人留下的，人已經走了。');return true}
 G.ph='over';G.ev='';G.q=[];chip.push('這趟車開到這裡');D(G.car<=0?'車子最後一次熄火，再也沒有發動。主角把紀錄本放在駕駛座上，車門沒有關。這是這一局的結局，安靜地寫完它。':'主角把車停在路邊，想著只休息一下。紀錄本翻開在最後一頁。這是這一局的結局，安靜地寫完它，不寫血腥。');stay='寫到最後一個畫面就停。';return true}
/* ---------- 路線、開車、到站、過夜 ---------- */
const last=s=>s.dst<2&&s.stop+1==s.end;
function routes(){if(last(G)){const p=G.dst?3:0;G.rt=[p+'200',p+'300'];return}const w=PK.map((k,i)=>TW[i]*(CH.some((c,j)=>c.bg==k&&!G.met[j])?1.3:1)*(i==G.pl&&G.stop?.4:1)),r=[];while(r.length<3){let x=rnd()*w.reduce((a,b)=>a+b,0),i=0;while(i<5&&(x-=w[i])>0)i++;if(r.some(y=>+y[0]==i))continue;let js=[0,1,2,3].filter(j=>!(G.ul>>(i*4+j)&1));if(!js.length){js=[0,1,2,3];G.ul&=~(15<<(i*4))}r.push([i,r.length==0?2:r.length==1?3:ri(2,3),pick(js),rnd()<(mainAt(G.stop+1)?.45:.8)?1:0].join(''))}G.rt=r}
const mainAt=n=>G.dst<2&&n>=G.end?'E':({3:'C',5:'B',8:'F',10:'H',13:'O',15:'Q'})[n]||(!flag(128)&&n==(G.dst<2?G.end-3:17)?'Z':G.dst==2&&n>19&&n%5==0?'Y':'');
const sight=()=>G.S[4]==2||has('radio');
function forage(n,mul){const got={},cnt={},y=YLD[PK[G.pl]],m=G.crew.length+1;for(let i=0;i<n;i++){const v={f:G.f<60?2:.7,w:G.w<m*4?6:G.w<m*8?3:.5,e:G.e<m*4?6:G.e<m*8?3:.5,p:G.p<6?2.2:1};const x=['f','w','e','p'].sort((a,b)=>y[b]*v[b]*.55**(cnt[b]||0)-y[a]*v[a]*.55**(cnt[a]||0))[0];cnt[x]=(cnt[x]||0)+1;const d=add(x,y[x]*mul*.75**(cnt[x]-1)*(.7+rnd()*.7));if(d>0)got[x]=(got[x]||0)+d}return got}
function drive(first){G.ni++;let use=(11+rnd()*4)*(1+weight()*.0007)*(has('trucker')?.85:1)*(G.stop>19?1+Math.min(.45,(G.stop-19)*.03):1);if(G.sf&&first)G.sf--;
 if(G.f<use){G.f=14;add('hp',-10);passDay();D('開到一半沒油了，車子停在路中間。主角提著空桶走了大半天，才找到夠開到下一個地方的油，晚了一天。');chip.push('半路沒油，多花 1 天')}else add('f',-use);
 const m=G.crew.length+1,g={};for(let i=0;i<1+(m>2?1:0);i++){const x=G.w<m*5?'w':G.e<m*5?'e':pick(['w','e','p','f']),d=add(x,x=='f'?3+rnd()*4:x=='p'?1:.4+rnd()*1.6+m*.3);if(d>0)g[x]=(g[x]||0)+d}if(has('hunter')||hasW(2)){const d=add('e',1);if(d>0)g.e=(g.e||0)+d}
 const say=[];if(has('mechanic')&&G.car<100)add('car',5);
 if(first&&G.stop>=3){if(burden('mechanic')&&rnd()<.18){add('p',4);passDay();say.push('方茉看到一台報廢的車，拿著扳手就下去了，拆到天黑才心滿意足地回來，多耗了一天')}
  if(burden('inn')&&G.e>8&&rnd()<.2){add('e',-3);say.push('孟婉看到路邊有個餓著肚子的老人，還沒問主角就把鍋子端下車了')}
  if(burden('smuggler')&&rnd()<.15){add('f',-8);say.push('一台機車追上來跟莎夏要三年前的帳，她笑著說記錯人了，最後還是付了油')}
  if(burden('trucker')&&G.e>6&&rnd()<.18){add('e',-2);say.push('高敏拿兩個罐頭跟路人換了一瓶酒，心情很好')}}
 if(rnd()<.1){if(G.S[4]==3)say.push('輾過碎玻璃爆了一次胎，換上備胎繼續開');else{eff({car:-7});say.push('輾過碎玻璃爆了一次胎，花了點時間補好')}}
 const way=(list(g)?`中途停下來一次，找到${list(g)}。`:'')+(say.length?say.join('。')+'。':'');if(down())return;
 if(G.ni<G.ds){G.ph='wild';G.bk='';const n=G.ds-G.ni;D(`開了一整天${G.crew.length?'':'，沒有遇到任何人'}。${way}天黑了，離${plc()[0]}還有${n>1?'兩天':'一天'}的路，車子停在野外路邊過夜。`);nightfall('wild')}
 else arrive(way)}
function nightfall(bk){if(G.lg&&bk=='wild'&&G.ni==G.ds-1){D('遠處看得到燈火，明天就到了。今晚每個人都還醒著，都像有話要說。沒有別人會來。');mood='到終點前的最後一晚，安靜，時間都是他們的。';return}if(G.lg&&bk=='camp')return D('今晚很安靜。');if(bk=='camp'&&G.stop>1&&nextArc()==innNight())return begin(innNight(),'camp');const idx=bk=='camp'?G.ds-1:G.ni-1;if(G.stop+(bk=='wild'?1:0)>1){if(flag(8)){G.fl&=~8;if(rnd()<.4)return begin('X0',bk)}
  if(burden('soldier')&&bk=='wild'&&G.ni==1&&G.stop%5==4)return begin('X1',bk);
  if(idx==G.en){const m=G.crew.length;let p=NIGHT.map((e,i)=>i).filter(i=>m>=NIGHT[i][1]&&!(G.un>>i&1)&&(!['crowd','seen'].includes(NIGHT[i][0])||tight())&&(!(NIGHT[i][0] in RIG)||rigged(NIGHT[i][0])));if(G.sf||hasW(2)&&rnd()<.3)p=p.filter(i=>!['raid','pity','track','seen'].includes(NIGHT[i][0]));if(PK[G.pl]=='rain'||PK[G.pl]=='storm')p=p.filter(i=>NIGHT[i][0]!='stars');if(p.length){const cw=p.filter(i=>['crowd','seen'].includes(NIGHT[i][0])||NIGHT[i][0] in RIG),i=pick(cw.length&&rnd()<.5?cw:p);G.un|=1<<i;return begin('N'+i.toString(36),bk)}G.un=0}}
 D('今晚很安靜，不會有人來。');mood=mood||(G.crew.length?'安靜的夜晚，沒有人打擾，時間都是他們的。':'安靜，有點荒涼。')}
function arrive(way){G.stop++;G.left=2;G.fd=2;G.seen=0;G.ph='stn';G.bk='';chip.push(`到了第 ${G.stop} 站`);D(`又開了大半天。${way}到了${plc()[0]}：${plc()[1]}。`);const m=mainAt(G.stop);if(m=='E'){G.left=0;G.mt=0;G.seen=1;begin('E','camp');return}
 if(G.stop==1){D('看起來沒有人，但有一個角落像是不久前才有人待過。還沒有開始找東西。');return}
 const n0=nextArc(),a=n0==innNight()?'':n0;if(m)G.q.push(m);else if(a)G.q.push(a);else{G.ul|=1<<(G.pl*4+G.lj);G.q.push('L'+G.pl+G.lj)}if(G.stop==7)G.q.push('D');if(G.stop>15&&!G.tun&&!m)G.q.push('U');if(G.stop==12||G.stop==15)G.q.push('T');follow('stn')}
/* 孟婉的第一段發生在深夜，留到過夜時才觸發 */
const RIG={wash:6,bunk:7,door:8,awn:9,winch:1,paint:0},rigged=k=>k=='paint'?G.pt>0:k=='winch'?G.S[1]==2:!!G.S[RIG[k]],innNight=()=>'A'+ci('inn')+'1';
function nextArc(){if(G.la&&G.stop<12&&G.stop-G.la<2)return'';const c=G.crew.map(k=>{const a=G.arc[k]||'',r=relOf(k);return a.length==4&&r>=65&&G.stop-parseInt(a[3],36)>=3?['A'+k+'2',r+100]:!a&&r>=40?['A'+k+'1',r]:null}).filter(Boolean).sort((x,y)=>y[1]-x[1]);return c[0]?c[0][0]:''}
function endDay(x){const n=G.crew.length+(G.left>0?1:0);G.left=0;if(n){const g=forage(n,.62);if(list(g))D(`${G.crew.length?'天黑前，大家各自去附近找，又帶回':'天黑前，主角又順手找到'}${list(g)}。`)}G.ph='camp';D(x||'天色暗了，車子停在原地過夜。');nightfall('camp')}
function whoCome(){const f=CH.map((_,i)=>i).filter(i=>!G.crew.includes(i)&&G.met[i]<2),same=f.filter(i=>!G.met[i]&&CH[i].bg==PK[G.pl]),ag=f.filter(i=>G.met[i]==1),nw=f.filter(i=>!G.met[i]);if(same.length&&(rnd()<.8||!ag.length))return pick(same);if(ag.length&&G.stop>1&&rnd()<.6)return pick(ag);return nw.length?pick(nw):ag.length?pick(ag):-1}
function meet(){G.seen=1;const i=whoCome();if(i<0)return false;const ag=G.met[i]==1,c=CH[i];G.who=i;G.ph='meet';G.lk=ag?6:4;chip.push(ag?'又遇到'+c.n:'路上有人');D(ag?`正要回車上時，主角又遇到${c.n}。${c.again}她認得他。`:`正要回車上時，主角遇到一個女人：${c.n}。${c.sit.replace(/你/g,'主角')}她開口說：「${c.line}」`);if(c.k=='smuggler'&&PK[G.pl]=='gas')D('主角拿到的油是從報廢的車裡抽的，不是她的那些。');stay=`停在${c.n}說完話、等他回應的時候。`;return true}
/* ---------- 選項：按鈕送出的句子就是判定的依據 ---------- */
const VAL={f:1,w:1.8,e:2.3,p:5.5,m:14};
const canTrade=s=>s.ph=='camp'&&s.tr<2&&(!s.lg&&['gas','camp'].includes(PK[s.pl])||s.stop==8);
function deals(s){if(!canTrade(s))return[];const m=s.crew.length+1,sc={f:s.f/50,w:s.w/(m*7),e:s.e/(m*7),p:s.p/9,m:s.m/3},k=Object.keys(sc).sort((a,b)=>sc[b]-sc[a]).filter(x=>s[x]*VAL[x]>=14),l=Object.keys(sc).sort((a,b)=>sc[a]-sc[b])[0];return k.filter(x=>x!=l&&sc[x]>sc[l]).slice(0,1).map(x=>[x,l])}
function opts(s){G=s;const c=P1(),z=T1(),n=z&&z.n,oth=s.crew.filter((_,i)=>i!=ti());switch(s.ph){
 case'exit':return[['下車看看四周','我下車，看看四周。'],['走回隧道口','我走回隧道口看看。'],['打開後車廂','我打開後車廂，看看自己帶了什麼。']];
 case'trunk':return WPN.map((x,i)=>[x,`我拿出${x}。`,['六發子彈，開槍一定有效，但很吵','打鬥有把握，也能拆零件','安靜，能打獵'][i]]);
 case'radio':return[['往城市','我決定往還亮著燈的城市開。','有電、有醫院、有圍牆'],['往桃源','我決定往郊區的世外桃源開。','有水、有田'],['哪裡都不去','我哪裡都不去，一直往前開。','車就是家']];
 case'route':if(last(s))return[['走近路',`我走近路，往${DP[s.dst][0]}開。`,`2 天，下一站就是${DP[s.dst][0]}`],['走遠路',`我走遠路，往${DP[s.dst][0]}開。`,'3 天，多一個晚上']];return s.rt.map(r=>{const k=PK[+r[0]];return[`往${PLC[k][0]}`,`我往${PLC[k][0]}的方向開。`,`${r[1]} 天`+(sight()&&s.stop?(mainAt(s.stop+1)?'':'，前面有「'+LOC[k][+r[2]][0]+'」')+(+r[3]?'，有人的動靜':''):'')]});
 case'end':{const o=[];if(z){o.push([s.hot?`繼續抱著${n}`:`陪${n}聊聊`,s.hot?`我繼續抱著${n}。`:`我陪${n}聊聊天。`]);if(!s.hot){if(ready(ti()))o.push([`和${n}過夜`,`我想和${n}一起過夜。`]);if(lovers().length>1)o.push(['和她們一起過夜','我想和她們一起過夜。',names(lovers())]);oth.forEach(k=>o.push([`去找${CH[k].n}`,`我去找${CH[k].n}。`]))}}if(s.fin!=5&&!s.hot)o.push(['把車開回路上','我把車開回路上，繼續往前開。','結局之後，再開下去']);return o}
 case'wild':case'camp':{const o=[];if(z){o.push([s.hot?`繼續抱著${n}`:`陪${n}聊聊`,s.hot?`我繼續抱著${n}。`:`我陪${n}聊聊天。`]);if(!s.hot)o.push([`靠近${n}`,`我坐到${n}旁邊。`]);if(!s.hot&&ready(ti()))o.push([`和${n}過夜`,`我想和${n}一起過夜。`,s.fi>>s.crew[ti()]&1?'':'第一次']);if(!s.hot&&lovers().length>1)o.push(['和她們一起過夜','我想和她們一起過夜。',names(lovers())]);if(!s.hot&&s.rel[ti()]>=45&&!(s.tl>>s.crew[ti()]&1))o.push(['說出你從哪裡來',`我告訴${n}，我是從另一個世界開車穿過隧道來的。`]);if(!s.hot)oth.forEach(k=>o.push([`去找${CH[k].n}`,`我去找${CH[k].n}。`]))}else{if(s.ph=='wild'&&s.stop==0)o.push(['檢查車子','我拿手電筒檢查車子。']);o.push(['開著收音機坐一會兒','我開著收音機坐一會兒。'])}
  if(!s.hot&&s.S[6]&&!s.ws&&s.w>=3){o.push(['燒水洗澡',z?'我燒一鍋水，大家輪流洗澡。':'我燒一鍋水洗澡。','水 −3']);if(z&&ready(ti()))o.push([`和${n}一起洗`,`我想和${n}一起洗澡。`,'水 −3'])}if(!s.hot)deals(s).forEach(d=>o.push([`跟附近的人換${NM[d[1]]}`,`我拿一些${NM[d[0]]}，跟附近的人換${NM[d[1]]}。`,'用'+NM[d[0]]+'換']));if(!s.hot&&tight()&&!s.fm){const F=front();o.push(['我去睡駕駛座','今晚我睡駕駛座，床讓給妳們。','體力恢復少一點，她們會記得']);if(F.length)o.push([`讓${CH[F[0]].n}睡床`,`今晚讓${CH[F[0]].n}睡床，換個人睡前座。`,'今晚她睡前座'])}const z9=s.ph=='wild'?['睡到天亮，繼續開','我鎖好車門，睡到天亮再繼續開。']:['睡到天亮','我去睡了，天亮再說。'];o.splice(1,0,z9);return o}
 case'stn':return[['找油','我去找油。'],['找水','我去找水。'],['找吃的','我去找吃的。'],['拆零件','我去拆能用的零件。'],['今天到此為止','今天先不找了，我們休息。']];
 case'meet':{const n0=s.crew.length,sw=s.crew.slice().sort((a,b)=>relOf(a)-relOf(b)).map(k=>[`請${CH[k].n}下車，換${c.n}`,`我請${CH[k].n}下車，讓${c.n}上車。`,n0>=most()?'車上真的坐不下了':'床睡滿了']),o=n0>=most()?sw:n0>=seats()?[['擠一下，讓她上車',`大家擠一下，讓${c.n}上車。`,'床滿了，前座輪流睡']].concat(sw.slice(0,2)):[['帶她上車',`我讓${c.n}上車。`]];return o.concat([['幫她，各走各的',`我幫${c.n}一把，然後各走各的。`],['這次先不帶','我這次先不帶人，把車開走。'],['先聽她說','我先聽她把話說完。']])}
 case'ev':return evt(s).o.map(o=>[o.t,/[。」！？]$/.test(o.t)?o.t:o.t+'。',o.tag=='gun'?'一定成功，但很吵':o.p==null?'':`成功率 ${Math.round(o.pr*100)}%`]);
 default:return[]}}
const canInstall=s=>['wild','stn','camp','route'].includes(s.ph);
const onto=a=>a+(/^(車[頂頭身尾]|輪子)$/.test(a)?'上':'');
/* 車身彩繪：每個人畫的都不一樣，順序照 chars.js */
const ART=[['一支長了翅膀的扳手','修過的車都跑得遠'],['一隻包著繃帶的熊','會好起來的'],['月亮底下的一匹狼','晚上也有人看著'],['雪山上展翅的鷹','看得遠的人走在前面'],['一台往外冒音符的收音機','有人在聽'],['一台著火的貨車','擋路的自己讓開'],['一碗冒著熱氣的湯','餓了就上來'],['一隻戴墨鏡的黑貓','這台車不好騙'],['一整排開著的花','這裡也長得出東西'],['一面狗旗，狗的眼睛睜得很大','牠看得見自己在追誰']],
DRAW=/彩繪|塗鴉|(?<![計企規策])畫(?!面|家|質).{0,12}(車身|車上|車子|車側|車外|圖案)|(車身|車上|車子|車側|車外).{0,12}((?<![計企規策])畫(?!面|家|質)|噴漆|塗)|換.{0,8}(來|她)?.{0,4}(?<![計企規策])畫(一幅|畫|$)/;
const artist=s=>{G=s;if(!s.crew.length)return-1;const a=s.crew.filter(k=>!(s.pb>>k&1)),c=s.crew[ti()];return a.includes(c)||!a.length?c:a[0]};
const paintPart=s=>{const k=artist(s),c=k>=0&&CH[k].n;return{n:'車身彩繪',cost:2,at:'車身外面',use:k<0?'要有同行者才能畫':(s.pt?'現在是'+CH[s.pt-1].n+'畫的。':'')+'每個人畫的都不一樣'+(s.pb>>k&1?'':`，${c}第一次畫，好感 +6`),on:false,ok:s.p>=2&&canInstall(s)&&!s.hot&&k>=0&&s.pt!=k+1,say:k<0?'':`我請${c}在車身上畫一幅畫。`}};
const parts=s=>PRT.map(x=>{const i=SL.indexOf(x[0]),need=x[0]=='wash'&&!s.S[5]?'要先裝加大水箱':x[0]=='roof'&&x[1]!=2&&s.S[0]==2&&s.crew.length>(s.S[7]?6:5)?'拆掉瞭望台，車上的人會睡不下':'';return{need,n:x[2],cost:x[3],at:x[4],use:PUSE[x[2]],on:s.S[i]==x[1],ok:s.p>=x[3]&&canInstall(s)&&!need,say:`我把${x[2]}裝到${onto(x[4])}。`}});
/* ---------- 判讀玩家打的字 ---------- */
const ALIAS={熱水淋浴間:/淋浴間|淋浴|浴室/,上下鋪:/上下?[鋪舖]/,隔間拉門:/拉門|隔間/,側邊遮雨棚:/雨棚|遮陽棚/,鋼樑撞角:/撞角/,絞盤:/絞盤|絞車/,焊接鋼板:/鋼板/},BATH=/(洗|沖|泡)(個|一個|了|一下|完|好)?.{0,3}澡|淋浴|沖涼|一起(洗|沖)(?!碗|衣|菜|車)/;
const RES=[['f',/汽?油(?!門)|油箱/],['am',/子彈|彈藥|彈匣/],['w',/水(?!泥|溝|管|桶蓋|窪)/],['e',/食物|吃的|罐頭|糧|獵物|魚|打獵/],['p',/零件|工具|螺絲|廢鐵|材料/],['m',/藥|繃帶|急救/]];
const GOT=/(找到|撿到|拿到|得到|搬(?:回|上|了)|裝滿|加滿|多了|獲得|挖到|搶到|發現|收下|送(?:給)?我|給了?我)(?:了)?/,NUM=/[0-9０-９一二三四五六七八九十百千萬兩]+ ?(桶|公升|升|箱|瓶|罐|把|發|包|個|台|輛|顆|袋|份)/;
const SEEK=/找|搜|翻|撬|抽|裝點|裝水|打獵|釣|拆|撿|收集|蒐集|搜刮|補給|看看有沒有/;
const SKIP=/(\d+|[一二三四五六七八九十幾]+)(天|週|個月|年)後|直接(到|抵達)|已經(到|抵達)|(到|抵達)了?(城市|桃源|終點)|第.{1,3}站/;
const KISS=/親(?!自|手|眼|戚|人|近)|吻|抱(?!怨|歉|著(槍|斧|弩|箱))|摸(?!黑|索|過去)|脫(?!水|離)|上床|做愛|胸|腿間|愛撫|一起過夜|和.{1,4}過夜|睡她|推倒/;
const FORCE=/(強|硬|逼|綁|抓|押|拖).{0,4}(她|妳|你|上車)|殺(了|掉|死)?(她|妳)|搶(她|妳)|(對|朝|往|向).{0,2}(她|妳).{0,4}開槍|射殺/;
const GIVE=/(給|分給|送給?|遞給?|留給|倒給)(她|妳)|(拿|遞|分|送|倒|留).{0,14}給(她|妳)/;
const TELLR=/(從|來自).{0,8}(另一個|別的|沒有末日的|原本的|不同的)世界|我.{0,6}(是|從).{0,4}(穿越|隧道).{0,6}來|從哪裡來的(事|祕密|秘密)/;
const TRI=/她們|妳們|三個人|三人|兩個都/;
const bareOf=t=>t.replace(/[「『“"][^」』”"]*[」』”"]?/g,'');
const grams=t=>{const a=new Set,x=t.replace(/[，。！？、：「」\s]/g,'');for(let i=0;i<x.length-1;i++)a.add(x.slice(i,i+2));return a};
const soft=c=>{const e=c[0]=='N'&&NIGHT[parseInt(c[1],36)];return!!e&&(e[1]>0||e[0]=='crowd')};
/* 事件裡打的字對到哪個做法：先看是不是同一句，再看用詞重疊，最後看手段 */
function evRead(s,t,r){const e=evt(s),b=bareOf(t),q=/嗎|[？?]/.test(b);if(r.o>=0){r.a='opt';r.i=r.o;return}if(r.claim.includes('power')||r.claim.includes('skip')||r.claim.includes('got'))return;if(!b.trim()||q)return;
 let bi=-1,bs=0;const wy=WAY.find(x=>x[1].test(b)),neg=/不(?!知|過|錯|小心|管|理|遠|久)|(?<![分特個])別(?!人|處|的|條|輛|台|家)|沒(?!人)/;const bp=b.split(/[，。！；、]/).filter(x=>x.trim()&&!neg.test(x)).join('，')||b;e.o.forEach((o,i)=>{const on=neg.test(o.t),b1=on?b:bp;if(neg.test(b1)!=on)return;const g=grams(o.t),h=grams(b1);let n=0;g.forEach(x=>{if(h.has(x))n++});const w=[...new Set(o.t.replace(/[，。！？、：「」\s的了著把他她你我們跟下上去來]/g,''))],oc=w.filter(x=>b1.includes(x)).length/w.length,v=w.length<3?(b1.includes(o.t)&&(o.t.length>2||b1.length<7)?1:0):Math.max(n/Math.max(2,g.size),oc*.75*(wy&&wy[0]!='leave'&&MOD[o.tag]&&o.tag!=wy[0]?.5:1));if(v>bs){bs=v;bi=i}});if(bs>=.42){r.a='opt';r.i=bi;return}
 /* 沒有危險的夜晚：用自己的方式回應也算數，事情會往下走 */
 if(soft(s.ev)){if(!/^我?(先|再)?(想|看|聽|等|觀察|猶豫)/.test(b.trim())&&b.replace(/[^\u4e00-\u9fff]/g,'').length>3){r.a='own';r.way='soft'}return}
 if(/不要|不想|(?<![分特個])別(?!人|處|的|條|輛|台|家)/.test(b))return;if(/開槍|開一槍|扣(下)?扳機|射(他|牠|向|擊)/.test(b)&&hasW(0)&&s.am){const g=e.o.findIndex(o=>o.tag=='gun');if(g>=0){r.a='opt';r.i=g;return}if(!KEEP.test(s.ev)){r.a='own';r.way='fight';r.gun=1;return}}
 if(/^我?(先|再)?(想|看|聽|等|觀察|猶豫)/.test(b.trim()))return;let w=WAY.find(x=>x[1].test(b));if(!w)return;if(w[0]=='leave'&&e.raid)w=WAY[1];const same=e.o.map((o,i)=>[o,i]).filter(x=>x[0].tag==w[0]);if(same.length==1){r.a='opt';r.i=same[0][1];return}if(!KEEP.test(s.ev)){r.a='own';r.way=w[0]}}
function read(s,t){G=s;const o=opts(s).findIndex(x=>x[1]==t.trim()),r={o,res:'',claim:'',a:'free',to:-1};const hit=RES.find(x=>x[1].test(t));if(hit)r.res=hit[0];if(r.res=='w'&&!RES[2][1].test(t.replace(/水箱/g,'')))r.res='';
 const nmd=s.crew.find(k=>t.includes(CH[k].n)||t.includes(CH[k].n.slice(1))&&CH[k].n.length>2);if(nmd!=null)r.to=nmd;
 if(o<0){const c=[],q=/嗎|呢|？|\?/.test(t);
  if((GOT.test(t)&&(r.res||NUM.test(t))||/(裡面?|旁邊|手上|口袋|身上|車上)(其實)?有/.test(t)&&(NUM.test(t)||/槍|炸彈|坦克/.test(t)))&&!q&&!/有沒有|沒有?找到|找不到|能不能|會不會/.test(t))c.push('got');
  if(SKIP.test(t)&&!q)c.push('skip');
  if(/(已經|早就|自動|自己|乖乖|立刻|馬上|開心地?|突然).{0,6}(上了?車|跟我走|答應|同意|愛上|脫)|(她|妳|他們).{0,4}(答應|同意|愛上)(了|我)/.test(t)&&!q)c.push('her');
  if(/(系統|金手指|超能力|異能|瞬移|無限|召喚|變出|其實我(有|會))/.test(t))c.push('power');r.claim=c.join('+')}
 if(s.ph=='ev'){if(/吃藥|包紮|用藥|敷藥|上藥/.test(bareOf(t))&&!/她|妳/.test(t)&&o<0){r.a='heal';return r}evRead(s,t,r);return r}if(s.ph=='over')return r;
 const bare=bareOf(t),pt=o<0&&/裝|換上|加蓋|隔出|做|搭|弄|釘/.test(t)&&parts(s).find(x=>/裝|換上/.test(t)&&t.includes(x.n)||x.n=='加大水箱'&&/(裝|換)(上|個|一個|大|新)?.{0,4}水箱|水箱.{0,3}裝(上|到|起)/.test(t)&&!/裝滿|裝水/.test(t)||ALIAS[x.n]&&!x.on&&ALIAS[x.n].test(bare)&&/(?<![假服包])裝(?!作|睡)|加蓋|隔出|(做|搭|弄|釘)(個|一個|一間|一張|一片|一道)/.test(bare)&&!/嗎|[？?]/.test(bare));if(pt){r.a='ins';r.ins=pt;return r}
 if(canInstall(s)&&!s.hot&&DRAW.test(bare)&&!/嗎|[？?]|不(要|想|用|准)?畫|別畫|看(著|了)?|欣賞/.test(bare)){r.a='paint';if(nmd==null)r.to=artist(s);G=s;return r}
 if(!r.claim&&/修.{0,5}(車|引擎|輪|胎|底盤|水箱|煞車)|(車|引擎|輪|胎|底盤|水箱|煞車).{0,6}修(好|理|一)|補胎/.test(bare)){r.a='fix';return r}
 if(/吃藥|包紮|用藥|敷藥|上藥/.test(bare)&&!/她|妳/.test(bare)){r.a='heal';return r}
 if(s.ph!='meet'&&s.crew.length&&/下車|離開|走人/.test(t)&&/(請|叫|趕|要).{0,8}下車|(請|叫|趕).{0,6}(離開|走人)|滾/.test(t)&&(nmd!=null||s.crew.length==1&&/她|妳/.test(t))&&!/嗎|[？?]|不要|別/.test(t)&&canInstall(s)){r.a='kick';r.to=nmd!=null?nmd:s.crew[0];return r}
 if(s.ph=='route'&&s.stop&&/改(去|往|道|到|成)|不去.{0,6}了|哪裡都不去|掉頭/.test(bare)){const D3=[/城/,/桃源|郊區/,/哪裡都不|一直開/],m=/改(?:去|往|道去|到|成)([^，。！；]{1,12})/.exec(bare),c=bare.replace(/(城市|城裡|桃源|那裡)?(先|就)?不去(?!哪).{0,6}?了/g,'');let d=m?D3.findIndex(x=>x.test(m[1])):-1;if(d<0)d=D3.findIndex(x=>x.test(c));if(d>=0&&d!=s.dst){r.a='turn';r.i=d;return r}}
 if(canTrade(s)&&/換/.test(bare)){const m=/(?:拿|用|把).{0,6}?(油|水|食物|罐頭|零件|藥).{0,14}換.{0,6}?(油|水|食物|罐頭|零件|藥)/.exec(bare);if(m){const g=x=>RES.find(y=>y[1].test(x))[0];r.sw=[g(m[1]),g(m[2])];if(r.sw[0]!=r.sw[1]){r.a='trade';return r}}}
 const gv=RES.find(x=>x[1].test(bare));
 if(!r.claim&&gv&&(GIVE.test(bare)||nmd!=null&&/給/.test(bare))&&!/[？?]|不(給|送|分)|沒/.test(bare)&&(s.ph=='meet'||s.crew.length)){r.a='give';r.res=gv[0];return r}
 const say=/^[「『“"]/.test(t.trim())&&!bare.trim();
 /* 誰睡前座 */
 if(canInstall(s)&&s.crew.length&&!s.hot&&!/嗎|呢|[？?]|不(想|要|用|睡)/.test(bare)){const fr=/前座|駕駛座|副駕/;if(s.fm&&/我.{0,8}(回|去|過去|躺|爬|睡|擠).{0,4}床/.test(bare)){r.a='back2';return r}if(/我(今晚|今天|來|去|就|自己|也|可以|到)*(睡|躺|擠|窩).{0,6}(前座|駕駛座|副駕)|(前座|駕駛座|副駕).{0,4}(我來睡|我睡|讓我睡)|床.{0,2}讓給(她|妳)/.test(bare)){if(/天亮/.test(bare)&&night(s)){r.a='sleep';r.me=1}else r.a='mefront';return r}if(nmd!=null&&/睡|躺|換|去/.test(bare)&&(/床/.test(bare)||fr.test(bare))){r.a='bunk';r.to=nmd;r.bed=/床/.test(bare.slice(bare.indexOf(CH[nmd].n.slice(1)),bare.indexOf(CH[nmd].n.slice(1))+9))?1:0;if(tight())return r}}
 /* 洗澡：要有淋浴間。跟誰一起洗，晚上才算親密 */
 if(s.S[6]&&canInstall(s)&&BATH.test(bare)&&!FORCE.test(t)&&!/不(想|要|用)?洗|別洗|洗過|洗完/.test(bare)){const two=s.crew.length&&/(和|跟|陪|找).{0,8}一起|一起(洗|沖|淋|泡)|(和|跟|陪).{1,8}(洗|沖|淋浴)/.test(bare)&&!/大家|輪流|(她|妳)們.{0,4}一起/.test(bare);if(two&&night(s)){r.a='love';r.bath=1;return r}if(two||!/嗎|[？?]/.test(bare)){if(s.hot&&!two){}else{r.a='bath';r.two=two?1:0;return r}}}
 switch(s.ph){
 case'exit':r.a=/後車廂|後車箱|行李|帶了什麼/.test(t)?'trunk':/隧道|回頭|回去|往回/.test(t)?'back':/下車|四周|看看|公車|公告/.test(t)?'look':'free';break;
 case'trunk':{const i=[/槍/,/斧/,/弩|弓/].findIndex(x=>x.test(t));r.a=i>=0?'pick':'free';r.i=i;break}
 case'radio':{const i=[/城市|城裡/,/桃源|郊區/,/哪裡都不|一直(開|往前)|隨便開|到處/].findIndex(x=>x.test(t));r.a=i>=0?'dest':'free';r.i=i;break}
 case'end':{const cr=s.crew.length;r.a=cr&&FORCE.test(t)?'force':s.hot&&cr?/停下(?!來?.{0,2}(看|問|等|聽))|不要了|穿上|起身|到此為止|去找|睡著|睡了|睡吧|晚安|天亮/.test(t)?'cool':'love':cr&&KISS.test(t)?'love':s.fin!=5&&!/嗎|[？?]/.test(t)&&/開回路上|再(次)?上路|繼續往前開|重新上路/.test(bare)?'on':cr&&/聊|陪|去找/.test(bare)?'chat':'free';break}
 case'route':if(last(s)){r.a=/嗎|[？?]/.test(t)?'free':/遠路/.test(t)?'go':!say&&/近路|出發|上路|開車|往前開|繼續開|南門|桃源|城市/.test(t)?'go':'free';r.i=/遠路/.test(t)?1:0;break}{const i=s.rt.findIndex(j=>{const n=PLC[PK[+j[0]]][0];return t.includes(n)||t.includes(n.slice(-3))});r.a=/嗎|[？?]/.test(t)?'free':i>=0?'go':!say&&/出發|上路|開車|往前開|繼續開/.test(t)?'go':'free';r.i=Math.max(0,i);break}
 case'stn':r.a=(SEEK.test(bare)||r.claim.includes('got'))&&(r.res||r.claim.includes('got')||/搜刮|補給|東西|翻/.test(t))?'seek':/出發|上路|離開|開走|過夜|睡|到此為止|不找了|休息/.test(bare)?'late':FORCE.test(bare)&&s.crew.length?'force':'free';break;
 case'meet':{const sw=/下車/.test(t)&&s.crew.find(k=>t.includes(CH[k].n));if(sw!=null&&sw!==false&&!/嗎|[？?]/.test(t)){r.a='swap';r.to=sw;break}if(/先聽她/.test(t)||say&&!/上車吧|跟我走/.test(t))break;
  r.a=FORCE.test(t)?'force':/不帶|不載|開走|離開(?!這)|自己走/.test(t)&&!/一起/.test(t)?'leave':/各走各|幫(她|妳|忙|助)?.{0,6}(一把|各走)/.test(t)?'help':!r.claim.includes('her')&&/上車|帶(她|妳|你)走|一起走|跟我走|載(她|妳|你)|擠(一下|一擠|得下|上來|進來)/.test(t)&&!/嗎|？|\?|擠不下/.test(t)?'join':KISS.test(t)?'love':SEEK.test(t)&&r.res||r.claim.includes('got')?'dark':'free';break}
 case'wild':case'camp':{const cr=s.crew.length,zz=/睡(?!她|袋|衣|得|不|床|前座)|天亮|休息|出發|上路|繼續開/.test(bare)&&!/嗎|呢|[？?]/.test(bare);if(s.hot&&cr){r.a=FORCE.test(t)?'force':/睡著|睡了|睡吧|睡覺|晚安|天亮|睡到/.test(t)?'sleep':/停下(?!來?.{0,2}(看|問|等|聽))|不要了|穿上|起身|到此為止|去找|離開床/.test(bare)?'cool':'love';break}
  r.a=cr&&FORCE.test(t)?'force':cr&&(s.lv||s.crew.some((_,i)=>ready(i)))&&/我.{0,8}睡著了|一起睡著了/.test(bare)?'sleep':cr&&KISS.test(t)?'love':o>=0&&zz||zz&&!/她|妳|陪/.test(bare)?'sleep':cr&&TELLR.test(t)?'tell':cr&&/靠近|坐到|牽|依偎|肩/.test(t)?'near':SEEK.test(bare)&&r.res||r.claim.includes('got')?'dark':cr&&/聊|說|問|陪|「|找/.test(t)?'chat':'free';break}
 }return r}
/* 打字時給玩家看的一行 */
function preview(s,t){if(!t.trim()||s.ph=='over')return'';const g=JSON.parse(JSON.stringify(s)),r=read(g,t);G=g;if(r.to>=0)G.to=r.to;const c=s.who>=0?CH[s.who].n:'她',n=T1()?T1().n:'她';const A={paint:()=>r.to<0?'要有同行者才能畫':s.pt==r.to+1?'車上現在就是她畫的':s.p<2?'零件不夠湊顏料':`請${CH[r.to].n}畫${ART[r.to][0]}，零件 −2`,ins:()=>r.ins.on?'已經裝了':r.ins.ok?`裝上${r.ins.n}，零件 −${r.ins.cost}`:'現在裝不了'+(r.ins.need?'，'+r.ins.need:''),fix:()=>s.car>=100?'車況很好，不用修':s.p>=2?'修車，零件 −2':'零件不夠修車',give:()=>'把'+NM[r.res]+'分給'+(s.ph=='meet'?c:n),heal:()=>s.m?'用藥，藥 −1':'沒有藥了',trunk:()=>'打開後車廂',back:()=>'走回隧道',look:()=>'看看四周',pick:()=>'帶上'+WPN[r.i],dest:()=>'往'+DST[r.i],on:()=>'把車開回路上，一直開下去',go:()=>`開車出發，往${last(s)?DP[s.dst][0]:PLC[PK[+s.rt[r.i][0]]][0]}，要 ${s.rt[r.i][1]} 天`,seek:()=>`去找${NM[r.res||'e']}，找到多少看運氣（今天還能找 ${s.left} 次）`,late:()=>'結束今天的搜索',back2:()=>'你回床上擠著睡',mefront:()=>'今晚你睡前座'+(tight()?'，體力恢復少一點，她們會記得':''),bunk:()=>r.bed?`今晚讓${CH[r.to].n}睡床`:`今晚讓${CH[r.to].n}睡前座`,join:()=>s.crew.length>=most()?'車上真的坐不下了，要先請一位下車':s.lk<=0?`${c}現在不放心你，不會上車`:s.crew.length>=seats()?`擠一下，讓${c}上車，前座輪流睡`:`讓${c}上車`,swap:()=>`請${CH[r.to].n}下車，讓${c}上車`,help:()=>`幫${c}一把，不同行`,leave:()=>'不帶她，離開',force:()=>'她不會照做',dark:()=>'現在不是找東西的時候',bath:()=>r.two?'白天先說好，晚上再一起洗':s.ws?'今天洗過澡了':s.w<3?'水不夠洗澡':'燒水洗澡，水 −3',love:()=>r.bath&&!s.hot?s.ws?'今天洗過澡了':s.w<3?'水不夠洗澡':TRI.test(t)&&lovers().length>1?'和'+names(lovers())+'一起洗澡，水 −3':ready(ti())?'和'+n+'一起洗澡，水 −3':n+'還沒有準備好':s.hot==2||TRI.test(t)&&lovers().length>1?'和'+names(lovers())+'親密':s.crew.length?ready(ti())?'親密':n+'還沒有準備好':'她還沒有準備好',near:()=>'靠近'+n,chat:()=>'和'+n+'聊天',sleep:()=>s.ph=='wild'?'睡到天亮，繼續開':'睡到天亮',cool:()=>'停下來休息',tell:()=>G.rel[ti()]>=45?`告訴${n}你從哪裡來`:n+'大概會當成玩笑',kick:()=>`請${CH[r.to].n}下車`,turn:()=>r.i==2?'不去了，一直開下去':'改往'+DST[r.i]+(s.dst==2?`，終點在第 ${Math.max(20,s.stop+5)} 站`:'，要多走兩站'),trade:()=>`用${NM[r.sw[0]]}換${NM[r.sw[1]]}`,opt:()=>{const o=evt(s).o[r.i];return o.t+(o.p==null||o.tag=='gun'?'':`（成功率 ${Math.round(o.pr*100)}%）`)},own:()=>r.way=='soft'?'用自己的方式回應她':r.way=='leave'?s.ev=='B'?'掉頭繞路，多花 1 天':'不插手，離開':`用自己的辦法處理（成功率 ${Math.round((r.gun?.95:Math.min(.9,.5+(MOD[r.way]?MOD[r.way]():0)))*100)}%）`};
 return(r.claim.includes('her')?'她的反應由她自己決定。':'')+(r.claim.includes('power')?'這裡沒有這種能力。':r.claim.includes('skip')?'時間不能直接跳過。':r.claim.includes('got')&&r.a!='seek'?'說了不算數，要真的去找才會有。':'')+(A[r.a]?'會當成：'+A[r.a]():r.claim?'':s.ph=='ev'?'先說說話或看看情況，事情還沒解決':'自由行動，不影響物資')}
/* ---------- 一回合 ---------- */
function turn(s0,raw,lastAI){G=JSON.parse(JSON.stringify(s0));gain={};chip=[];did=[];mood='';stay='';const t=raw.trim(),r=read(G,t),no=[],ph0=G.ph;named=r.to>=0;if(r.to>=0&&G.crew.includes(r.to))G.to=r.to;if(G.crew.length&&!G.crew.includes(G.to))G.to=G.crew[0];const c=P1(),me=()=>T1();
 switch(r.a){
 case'opt':resolve(r.i);break;
 case'own':if(!improvise(r.way,r.gun))D('這一句沒有改變局面，事情還沒有解決。');break;
 case'ins':if(r.ins.on)D(`${r.ins.n}本來就裝在車上了。`);else if(!r.ins.ok)D(r.ins.need&&canInstall(G)?`${r.ins.n}現在裝不了：${r.ins.need}。`:canInstall(G)?`零件不夠，${r.ins.n}現在裝不起來，只能先放著。`:'現在不是動車子的時候。');else{const x=PRT.find(y=>y[2]==r.ins.n),i=SL.indexOf(x[0]),o=PRT.find(y=>y[0]==x[0]&&y[1]==G.S[i]);G.S[i]=x[1];add('p',-x[3]);G.f=Math.min(G.f,cap('f'));chip.unshift('裝上'+x[2]);D(`主角花了一點時間，${o?'拆下'+o[2]+'，':''}把${x[2]}裝到${onto(x[4])}，裝好了，看得出車子變了樣。${x[0]=='wash'?'洗澡水是用瓦斯爐燒的，不會用到車子的油，要省的是水。':''}`)}break;
 case'fix':if(G.car>=100)D('車子現在好好的，沒有需要修的地方，零件沒有用掉。');else if(G.p<2)D('零件不夠，車子修不了。');else{add('p',-2);add('car',has('mechanic')?18:12);D(has('mechanic')?'方茉搶過扳手，和主角一起把車子修好了一些。':'主角把車子修好了一些。')}break;
 case'heal':if(!G.m)D('藥箱是空的，沒有藥可以用。');else{add('m',-1);add('hp',has('doctor')?30:20);D(has('doctor')?'許靜言替主角處理了傷口，好多了。':'主角用了一份藥，好多了。')}break;
 case'give':{const k=r.res,n=G.ph=='meet'?c.n:me().n,v=k=='am'?0:-add(k,-(k=='f'?4:1));if(!v){D(`主角翻了翻，沒有多的${NM[k]}可以給。`);break}if(G.ph=='meet'){G.lk=Math.min(12,G.lk+3);chip.push('她對你有點好印象')}else like(3);D(`主角把一點${NM[k]}分給${n}，她收下了。照她的個性演出反應。人都還在原地。`);break}
 case'trade':{const[a,b]=r.sw,n=Math.max(1,Math.round(14/VAL[a]));if(G[a]<n){D(`附近的人看了看，主角的${NM[a]}太少，換不成。`);break}G.tr++;add(a,-n);const d=add(b,14/VAL[b]*(has('smuggler')?1.35:1)*(.85+rnd()*.3));D(`附近有人在地上鋪了一塊布換東西。主角拿出一些${NM[a]}，換到${much(b,d)}${NM[b]}。${has('smuggler')?'價錢是莎夏殺下來的。':''}`);break}
 case'kick':{const k=r.to,n=CH[k].n;drop(k,1);D(`主角請${n}下車。她把自己的東西收好，照她的個性說了最後一句話，然後離開。她真的走了。`);break}
 case'look':G.first|=1;D('路上一台會動的車都沒有。柏油裂開，縫裡長出草。路邊停著一台公車，車窗貼著褪色的公告：全面撤離。日期是三年前，可是主角記得三年前什麼事也沒有發生。導航顯示「找不到道路」。');break;
 case'back':G.first|=2;D('隧道裡面塌了，全是碎石和樹根，像是塌了很多年。剛剛開出來的那條路已經不在了，回不去。');break;
 case'trunk':G.ph='trunk';D('後車廂裡露營的東西都在：摺疊椅、瓦斯爐、兩箱水。最裡面有一個長條形的袋子，裝著他這趟帶出來的一樣傢伙。袋子的拉鍊還沒有拉開，先不要寫裡面是什麼。');stay='停在他的手放在拉鍊上的時候。';break;
 case'pick':G.wp=1<<r.i;if(r.i==0)G.am=6;G.ph='radio';chip.push('帶上'+WPN[r.i]);D(`袋子裡是${WPN[r.i]}${r.i==0?'和一小盒子彈':''}。主角把它掛到車內的牆上，回到駕駛座轉動收音機。雜音裡有兩個聲音輪流出現：一個說「南門每天日出開放，有電，有醫院，請依序排隊」；另一個說「水是甜的，地還能種，來的人請帶種子」。說完又只剩雜音。沒有人能對話。`);stay='停在兩段廣播都說完，他還沒決定往哪裡開的時候。';break;
 case'dest':{G.dst=r.i;G.end=r.i==2?FAR:20;G.ph='route';const a=PK.map((_,i)=>i).filter(i=>PK[i]!='storm').sort(()=>rnd()-.5).slice(0,2);G.rt=a.map(i=>i+'201');chip.push('往'+DST[r.i]);D(`主角決定往${DST[r.i]}走。他在路邊的舊地圖上看到兩個方向：${a.map(i=>PLC[PK[i]][0]).join('，或是')}。都要開兩天。還沒有出發。`);break}
 case'turn':reroute(r.i);routes();D(`主角改了方向，新的目的地是${DST[r.i]}。${r.i==2?'':'要多繞一段路。'}還沒有出發。`);if(G.q.length)follow('route');break;
 case'on':G.fin=0;G.dst=2;G.end=FAR;G.lg=0;G.ph='route';G.tr=0;G.fl|=128;passDay();routes();chip.push('再次上路');D(`${G.crew.length?'他們':'主角'}把車開回路上，這次沒有要去哪裡。前面有三個方向：${G.rt.map(x=>PLC[PK[+x[0]]][0]).join('、')}。還沒有出發。`);break;
 case'go':{const x=G.rt[r.i];G.lg=last(G)?1:0;G.pl=+x[0];G.ds=+x[1];G.lj=+x[2];G.mt=+x[3];G.ni=0;G.en=ri(0,G.ds-1);D(`主角往${plc()[0]}的方向開。`);drive(1);if(G.stop==0)mood='第一個在這個世界過的夜晚，安靜，有點荒涼。';break}
 case'sleep':{if(r.me)G.fm=1;const k=G.lv&&me();if(!G.fm)add('hp',4);if(G.S[9])add('hp',3);const mo=bunk()+(k?`早上：${LV[k.k].morn}`:'');if(ph0=='wild'){passDay();if(down())break;D('一夜平安，睡到天亮。'+mo);drive()}else{passDay();if(down())break;G.ph='route';routes();D(`一夜平安，天亮了。${mo||(G.crew.length?me().n+'已經醒了，在看外面的路。':'')}${last(G)?`下一站就是${DP[G.dst][0]}了。有一條近路，也有一條慢一點的遠路。還沒有出發。`:`主角攤開地圖，有三個方向可以走：${G.rt.map(x=>PLC[PK[+x[0]]][0]).join('、')}。還沒有出發。`}`);if(G.q.length)follow('route')}break}
 case'seek':{const k=r.res&&r.res!='am'&&r.res!='m'?r.res:r.res?'x':pick(['f','w','e','p']),y=k=='x'?0:YLD[PK[G.pl]][k];G.left--;let v=k=='x'?0:Math.round(y*(.6+rnd()*.9)*(hasW(1)&&k=='p'?1.4:1)*(G.S[1]==2&&k=='p'?1.3:1)*(hasW(2)&&k=='e'?1.4:1)*(1+.12*G.crew.length));if(v)v=add(k,v);const full=k!='x'&&!v&&y;if(!v)chip.push(full?'裝不下了':'沒找到');
  D(k=='x'?`主角找了很久，這裡沒有${NM[r.res]}。`:v?`主角在${plc()[0]}找到${much(k,v)}${NM[k]}，已經搬上車。除此之外什麼都沒有。`:full?`這裡有${NM[k]}，可是車上已經裝滿，帶不走更多。`:`主角找遍了，這裡沒有${NM[k]}可以拿。`);
  if(!G.seen&&G.mt&&meet());else if(G.left<=0)endDay();break}
 case'bath':if(r.two){D(`現在是白天，外面還有事要做。${me().n}照自己的個性回了一句，要洗也等晚上。`);break}if(G.ws){D('今天已經洗過澡了，水要省著用。');break}if(G.w<3){D('水不夠燒一鍋洗澡水，今天洗不成。');break}G.ws=1;add('w',-3);add('hp',3);G.crew.forEach(k=>rchip(k,addRel(k,2)));D(`${G.crew.length?'他們用淋浴間輪流洗了熱水澡，主角也洗了。每個人都乾乾淨淨，頭髮還是濕的，心情明顯變好。':'主角在淋浴間洗了熱水澡，整個人都鬆開了。'}沒有人一起洗。${night(G)?'還是同一個晚上，還沒有睡著。':''}`);break;
 case'paint':{const k=r.to;if(!(k>=0)){D('車上只有主角一個人。車身那一大片先空著，等有人一起再畫。');break}const n=CH[k].n;if(G.pt==k+1){D(`車身上現在就是${n}畫的${ART[k][0]}。`);break}if(G.p<2){D('零件不夠，湊不出顏料和刷子，今天畫不成。');break}const old=G.pt;G.pt=k+1;add('p',-2);chip.unshift(`車身畫上${ART[k][0]}`);if(!(G.pb>>k&1)){G.pb|=1<<k;rchip(k,addRel(k,6))}D(`${n}用舊油漆在車身外面畫了一幅畫：${ART[k][0]}。畫的意思是「${ART[k][1]}」，她照自己的個性解釋，或不好意思解釋。${old?`原本${CH[old-1].n}畫的那幅被蓋掉了${G.crew.includes(old-1)?`，${CH[old-1].n}可以抗議一句`:''}。`:''}這一段寫到畫完，畫留在車上。`)}break;
 case'back2':G.fm=0;chip.push('今晚你睡床');D(`主角回到床上，跟大家擠著睡。${front().length?names(front())+'換到前座去。':''}她們的反應照個性。只是擠著睡，沒有更進一步。還沒有睡著。`);break;
 case'mefront':if(G.fm){D('主角本來就說好今晚睡前座。');break}G.fm=1;chip.push('今晚你睡前座');D(`主角今晚去睡駕駛座，${tight()?'把床讓給她們。她們的反應照個性，嘴上不一定會說謝謝。':'床空出一個位子。'}${night(G)?'還是同一個晚上，還沒有睡著。':'現在還沒到晚上，只是先說好。'}`);break;
 case'bunk':{const F=front(),k=r.to,n=CH[k].n;if(r.bed){if(!F.includes(k)){D(`${n}今晚本來就睡床。`);break}const j=G.crew.filter(x=>!F.includes(x)),o=j[0];G.sq=mask(F.map(x=>x==k?o:x));if(front().includes(k)){D(`${n}搖搖頭，說前座比較安靜，她喜歡那裡。`);break}chip.push(n+'睡床');D(`今晚換${n}睡床，${CH[o].n}去睡前座。兩個人的反應照個性。${night(G)?'還沒有睡著。':'現在還沒到晚上，只是先說好。'}`)}else{if(F.includes(k)){D(`${n}今晚本來就睡前座。`);break}G.sq=mask([k].concat(F.slice(1)));if(!front().includes(k)){D(`前座已經有人了，${n}還是睡床。`);break}chip.push(n+'睡前座');D(`今晚換${n}睡前座${F.length?`，${CH[F[0]].n}去睡床`:''}。反應照個性。${night(G)?'還沒有睡著。':'現在還沒到晚上，只是先說好。'}`)}break}
 case'late':D('主角決定今天到此為止。');endDay();break;
 case'swap':drop(r.to,1);D(`主角請${CH[r.to].n}下車，把位子讓出來。她照自己的個性道別，拿著行李走了。`);
 case'join':if(G.crew.length>=most()){D(`車上連前座都睡滿了，真的坐不下。${c.n}看了一眼車內，沒有上車，等主角決定。`);chip.push('車上滿了');break}if(G.lk<=0){D(`${c.n}沒有上車。主角剛才的舉動讓她不放心，她站在原地，要先看他怎麼做。`);chip.push('她還不放心');break}{const ag=G.met[G.who]==1,o=(WANT[c.k]||[0,0,0])[G.dst];G.crew.push(G.who);G.rel.push(Math.max(0,15+G.lk+o*3+(ag?4:0)));G.fv.push(0);G.met[G.who]=3;G.to=G.who;if(c.k=='hunter')add('e',8);chip.push(c.n+'上車');D(`${c.n}答應同行，把行李搬上車，挑了一個位置。${G.crew.length>1?'車上原本的人各自跟她打了招呼，反應照每個人的個性。':'兩個人都還有點生疏。'}${tight()?'床已經睡滿，從今晚起大家擠一擠，前座也要睡人，每晚輪流。':''}`);endDay();break}
 case'help':G.met[G.who]=2;eff({mechanic:{p:4},doctor:{m:2},hunter:{w:8},soldier:{gun:1},radio:{safe:1},trucker:{f:25},inn:{e:9},smuggler:{f:20},botanist:{w:4,e:3},raider:{safe:1}}[c.k]);chip.push('各走各的');D(`主角幫了${c.n}一把。臨走前，她${c.part.replace(/你/g,'主角')}，然後往另一個方向走了，沒有上車。`);endDay();break;
 case'leave':G.met[G.who]=G.met[G.who]==1?2:1;D(`主角沒有帶${c.n}走，把車開到遠一點的地方。後照鏡裡，她一直站在原地。`);endDay();break;
 case'force':if(!c&&!G.crew.length){D('這裡只有主角一個人，沒有別人。');break}D(G.ph=='meet'?`${c.n}馬上退開，拉開距離，手已經放在能防身的東西上。主角沒有得逞，她沒有受傷，也沒有上車。`:`${me().n}推開主角，語氣冷下來。什麼都沒有發生。`);G.hot=0;if(G.ph=='meet'){G.lk=0;chip.push('她起了戒心')}else rchip(G.crew[ti()],addRel(G.crew[ti()],-12));if(/開槍|射/.test(t)&&hasW(0)&&G.am){add('am',-1);D('他開了一槍，沒有打中人。')}break;
 case'dark':D('現在不是找東西的時候，主角沒有找到任何物資。');break;
 case'chat':if(like(G.S[0]==1?8:7))D(`${me().n}願意聊。兩個人比剛才熟了一點。`);else D(`${me().n}還是陪他聊，但今天說得夠多了，關係沒有再往前。`);break;
 case'near':{const L=LV[me().k];like(5);D(G.rel[ti()]>=L.th-8?`參考這個反應演，不要照抄：${L.flirt}`:`${me().n}沒有躲開，讓他坐在旁邊。只到這裡為止。`);break}
 case'tell':{const k=G.crew[ti()];if(G.tl>>k&1){D(`${me().n}早就知道主角從哪裡來，也相信他。`);break}if(G.rel[ti()]<45){D(`${me().n}以為主角在開玩笑，沒有當真。`);break}G.tl|=1<<k;rchip(k,addRel(k,10));D(`主角第一次把祕密告訴${me().n}：他來自另一個沒有末日的世界，開車穿過一條隧道就到了這裡。她的反應（照這個演）：${TELL[me().k]}`);break}
 case'cool':G.hot=0;D(`兩個人停下來，靠在一起休息。${me().n}沒有不高興。還是同一個晚上。`);break;
 case'love':{if(!G.crew.length){D(`${c.n}和他才剛見面，她擋開了，講話很直接。什麼都沒有發生。`);G.lk=Math.max(0,G.lk-4);chip.push('她起了戒心');break}if(ph0=='meet'){D('有別人在場，現在不是時候。');break}if(r.bath&&!G.hot&&(G.ws||G.w<3)){D(G.ws?`今天已經洗過澡了，水要省著用，所以今晚不再洗。${ready(ti())?me().n+'捨不得的是水，不是拒絕他：她樂意靠近，可以笑他，或暗示換個地方。':me().n+'的反應照她的個性。'}`:`水不夠燒一鍋洗澡水，今天洗不成。${ready(ti())?me().n+'覺得可惜，並不是拒絕他。':''}`);break}const tub=()=>{if(!r.bath||G.ws||G.w<3)return;G.ws=1;add('w',-3);add('hp',3);D('地點是車上的淋浴間：空間很小，熱水只夠用一陣子。')};const tr=lovers();if(tr.length>1&&(G.hot==2||TRI.test(t))){const st=G.hot!=2;G.hot=2;tub();if(!G.lv){G.lv=1;add('hp',5);tr.forEach(k=>{G.fi|=1<<k;rchip(k,addRel(k,4))})}D(`${st?`${names(tr)}對看了一眼，燈是她們一起關的。三個人事先談好了，都清醒、都願意。這是親密場景。`:`還在親密場景裡，${names(tr)}都願意。接著剛才的地方往下寫，不要重來。`}兩個人的個性、說話和反應要分得清楚。${tr.map(k=>CH[k].n+'的習慣：'+CH[k].love).join('')}`);mood='親密場景可以直接具體地寫，一次只推進一小段，不寫到天亮，不安排別人打斷。';break}
  const i=ti(),k=G.crew[i],L=LV[me().k];
  if(!ready(i)){rchip(k,addRel(k,-2));D(`太快了。${me().n}還沒有準備好，照她的個性把他擋下來，但沒有真的生氣。只到這裡為止。`);break}
  const f1=!(G.fi>>k&1),st=!G.hot;G.hot=1;tub();if(!G.lv){G.lv=1;G.fi|=1<<k;add('hp',5);rchip(k,addRel(k,f1?12:6));if(G.crew.length>1&&!flag(4)){const j=G.crew.filter(x=>x!=k&&relOf(x)>=60);if(j.length&&!G.S[8])rchip(j[0],addRel(j[0],-3));const b=j.find(x=>relOf(x)>=75);if(b!=null&&relOf(k)>=75&&ph0=='camp'&&!flag(64)&&!G.q.length)G.q.push('R'+k+b)}}
  D(`${st?me().n+'也想要，沒有拒絕。這是親密場景，兩個人都清醒、都願意'+(f1?'，這是他們的第一次':'')+'。':'還在親密場景裡，兩個人都願意。'}${st?`開場照這個演：${f1?L.first:L.again}`:'接著剛才的地方往下寫，不要重來。'}她的習慣：${me().love}${st&&!r.bath&&G.S[8]&&G.crew.length>1?'隔間拉門已經拉上，外面的人當作沒聽到，他們得壓低聲音。':''}`);mood='親密場景可以直接具體地寫，一次只推進一小段，不寫到天亮，不安排別人打斷。';break}
 default:D(G.ph=='end'||G.ph=='over'?'結局之後的日常片段，照玩家說的演，不安排新的危險。':G.ph=='ev'?`這一句沒有改變局面。在場的人照情況回應，事情還沒有解決。眼前的事：${evt(G).x}`:r.claim?'這一句不改變任何事情：沒有得到東西，沒有新的人出現。':'他做得到就照做，演出環境和人的反應。沒有憑空多出物資，沒有新的人出現。他送出或用掉了什麼、她對他的看法變了，用 rvs 回報。');if(G.ph=='ev')stay='停在主角還要決定怎麼做的時候。'}
 if(r.claim.includes('got')&&!(r.a=='seek'))no.push('玩家說自己拿到了東西，那是他以為的。演成看錯、空的、壞的或帶不走，挑一個合理的，一句話帶過。');
 if(r.claim.includes('got')&&r.a=='seek')no.push('玩家說的數量不算數，只有【結果】寫的才是真的。');
 if(r.claim.includes('skip'))no.push('時間和路程不會因為玩家一句話就跳過，人還在原地。');
 if(r.claim.includes('her'))no.push('她要不要答應、要不要靠近，由她自己決定，玩家不能替她說。她還在原來的位置，態度沒有變。');
 if(r.claim.includes('power'))no.push('這個世界沒有系統、超能力，也沒有憑空出現的東西。演成什麼都沒有發生。');
 G.bad=no.length?1:0;
 if(r.a!='turn'&&ph0!='route'&&canInstall(s0)&&!s0.fin&&s0.wp&&/改(去|往|道|成).{0,8}(城市|桃源|一直開)|不去(城市|桃源)了/.test(t)&&!/嗎|[？?]/.test(t)){D('要不要改道，今天先說說而已，等早上攤開地圖選路時才真的改。原本的目的地沒有變。');chip.push('早上選路時才能改道')}
 if(ph0=='trunk'&&r.a=='free')no.push('袋子還沒打開。');
 if(G.crew.length&&!G.crew.includes(G.to))G.to=G.crew[0];if(!G.crew.length)G.to=-1;
 const slip=check(s0,lastAI);for(const k of['hp','car','m','p','am','e','w','f']){if(k=='am'&&r.a=='pick')continue;const d=G[k]-s0[k];if(d)chip.unshift(`${NM[k]} ${d>0?'+':'−'}${Math.abs(d)}`)}
 /* 找到的和當天用掉的抵消時，淨增減看不出來；寫明有找到，下一回合才不會誤判 AI 多給 */
 {const x=['f','w','e','p','m'].filter(k=>gain[k]&&G[k]<=s0[k]);if(x.length)chip.push('途中也找到'+x.map(k=>NM[k]).join('、'))}
 return{s:G,code:enc(G),chip:chip.join('　')||'物資沒有變化',brief:brief(did.join(''),no,slip,mood,stay,size(ph0,r.a,s0,t)),kind:r.a,claim:r.claim,slip}}
/* 這一回合寫多長：0 平常　1 遇事、初見、專屬劇情　2 親密　3 結局　4 玩家只回一兩個字，不硬撐長度。第二組是「長」 */
const LEN=[['500～700','700～1000','900～1300','1000～1500','300～500'],['800～1100','1100～1500','1400～1900','1500～2100','500～700']];
const size=(p,a,b,t)=>G.fin&&!b.fin||G.ph=='over'&&p!='over'?3:G.hot&&a=='love'?2:G.ph=='ev'||p=='ev'||G.ph=='meet'&&p!='meet'||['join','swap','tell','trunk','pick','look'].includes(a)?1:a=='free'&&t.replace(/[^\u4e00-\u9fffA-Za-z]/g,'').length<4?4:0;
/* 上一則 AI 有沒有多給東西。只抓「拿到＋物資」的句子，和上一回合的結果比 */
function check(s,ai){if(!ai||!ai.t||ai.chip==null)return'';const gave=k=>new RegExp(NM[k]+' \\+|途中也找到[^　]*'+NM[k]).test(ai.chip+' '+(ai.got||'')),bad=[];
 ai.t.split(/[。！？\n]/).forEach(x=>{if(/熱水|洗澡|淋浴/.test(x)&&!/桶|瓶|箱水/.test(x))return;if(/沒有|空的|像|以為|不(是|能|夠)|如果|要是|「|只剩|找不到|她|他|行李|袋|帶來/.test(x)||CH.some(c=>x.includes(c.n)))return;RES.forEach(([k,re])=>{if(re.test(k=='w'?x.replace(/水箱/g,''):x)&&/(找到|撿到|搬(上|回|進)|裝滿|加滿|灌進|塞進(後車廂|車)|收進)/.test(x)&&!gave(k)&&!bad.includes(NM[k]))bad.push(NM[k])})});return bad.join('、')}
/* ---------- AI 回覆後：審核它提議的變化。每次都從同一份狀態重算，重說、回溯不會重複入帳 ---------- */
const KEY={油:'f',水:'w',食物:'e',食:'e',零件:'p',藥:'m',f:'f',w:'w',e:'e',p:'p',m:'m'},FIND={f:5,w:2,e:2,p:2,m:1},LOSE={f:5,w:3,e:3,p:3,m:1};
const clean=t=>String(t&&typeof t=='object'?t.name||t.text||'':t==null?'':t).replace(/[〔〕【】\[\]<>|｜／"'`\s]/g,'').slice(0,24);
function audit(s0,events,text,chipIn){G=JSON.parse(JSON.stringify(s0));G.nt=G.nt||[];const ok=[],no=[],cin=chipIn||'',had=k=>new RegExp(NM[k]+' [+−]').test(cin),seen={};let finds=0;
 (Array.isArray(events)?events:[]).slice(0,8).forEach(e=>{if(!e||typeof e!='object')return;const t=String(e.type||''),n=Math.trunc(Number(e.n))||0,k=KEY[clean(e.what)],rej=w=>no.push(w);
 if(t=='favor'){if(!n)return;const v=Math.max(-6,Math.min(4,n)),w=clean(e.who);
  if(G.ph=='meet'&&(!w||w==P1().n||!G.crew.some(x=>CH[x].n==w))){if(seen.favor||/好印象|戒心/.test(cin))return;seen.favor=1;const b=G.lk;G.lk=Math.max(0,Math.min(12,b+v));if(G.lk!=b)ok.push(v>0?'她對你有點好印象':'她起了戒心');return}
  if(!G.crew.length)return;const i=w?G.crew.findIndex(x=>CH[x].n==w):ti();if(i<0)return;const c=G.crew[i],N=CH[c].n;if(seen['v'+c]||cin.includes(N+'好感')||cin.includes(N+'上車'))return;seen['v'+c]=1;const g=v>0?Math.min(v,DAILY-G.fv[i]):v;if(v>0&&g<=0)return rej('今天好感已經加滿');if(v>0)G.fv[i]+=g;const d=addRel(c,g);if(d)ok.push(`${N}好感 ${d>0?'+':'−'}${Math.abs(d)}`)}
 else if(t=='find'){if(!k)return rej('不認得的東西');if(n<1)return;if(G.bad)return rej('玩家自己說的不算');if(!['wild','stn','meet','camp'].includes(G.ph))return rej('這時候沒有東西可以拿');if(had(k))return;if(G.fd<=0||finds)return rej('這一站零星的東西已經拿完');
  const re=RES.find(x=>x[0]==k)[1];if(text&&!re.test(text))return rej('正文沒有寫到');finds++;G.fd--;const d=add(k,Math.min(n,FIND[k]));if(d)ok.push(NM[k]+' +'+d)}
 else if(t=='lose'){if(!k||n<1||had(k)||seen['l'+k])return;seen['l'+k]=1;const d=add(k,-Math.min(n,LOSE[k]));if(d)ok.push(NM[k]+' −'+-d)}
 else if(t=='hurt'){if(seen.hurt||had('hp')||n<1)return;seen.hurt=1;const v=Math.min(n,15,Math.max(0,G.hp-10));if(v){add('hp',-v);ok.push('體力 −'+v)}}
 else if(t=='note'){const x=clean(e.text);if(x.length<3||G.nt.includes(x))return;G.nt=G.nt.concat(x).slice(-6);ok.push('記下：'+x)}
 else rej('不認得的變化')});
 return{s:G,ok,no}}
/* 車圖要的資料 */
const start=s=>s.stop==0&&['exit','trunk','radio','route'].includes(s.ph);
function view(s,inn){const nt=night(s)&&s.ev!='E'&&s.ev!='V',tun=start(s),V=inn==null?(s.ph=='wild'||s.ph=='camp')||s.ph=='trunk'||s.ph=='radio':inn;const d={rvc:1,t:tun?(V&&s.wp?'road':'tunnel'):s.ev=='V'?'tunnel':wild(s)?'road':s.fin==5?'home':s.fin==1||s.fin==2||s.lg&&s.dst==0?'gate':s.fin==3||s.fin==4||s.lg&&s.dst==1?'haven':PK[s.pl]=='camp'&&!nt?'campday':PK[s.pl],nite:nt,V:V&&!(tun&&!s.wp),S:s.S,pt:s.pt,wp:s.wp,car:s.car,crew:s.crew.map(i=>CH[i].k),fr:(G=s,front().map(i=>CH[i].k)),meet:s.ph=='meet'?CH[s.who].k:''};return d}
const at=s=>start(s)?'隧道口外的山路':s.fin&&HOMEAT[s.fin]?HOMEAT[s.fin]:s.ev=='V'?'山裡的隧道口':wild(s)?'野外路邊':(s.lg&&s.dst<2?DP[s.dst]:PLC[PK[s.pl]])[0],when=s=>s.ev=='V'?'清晨':s.ev=='E'?'日出':night(s)?'夜晚':s.ph=='end'?'尾聲':s.ph=='route'&&s.stop?'清晨':s.ph=='meet'?'下午':'白天',sky=s=>s.ev=='V'?'起霧':start(s)||wild(s)||s.fin||s.lg?'晴':PK[s.pl]=='rain'?'下雨':PK[s.pl]=='storm'?'風沙':'晴';
const line=s=>s.fin?`尾聲｜${at(s)}`:`第 ${s.day} 天｜${when(s)}｜${at(s)}｜${sky(s)}`,bond=v=>v<20?'陌生':v<40?'剛開始熟':v<60?'信任':v<80?'曖昧':'戀人';
const person=i=>CH[i],evInfo=s=>s.ph=='ev'?evt(JSON.parse(JSON.stringify(s))):null;
/* 專屬劇情發生過什麼：給 AI 記住的一句話 */
function past(s,k){const a=s.arc[k]||'',o=[];for(let j=0;j+4<=a.length;j+=4){const q=ARC[CH[k].k].a[a[j]-1].o[+a[j+1]];if(q)o.push(+a[j+2]?q[8]:q[9]||q[8])}return o.filter(Boolean).join('')}
/* 車上人多時，每回合輪一兩位當重點，免得 AI 每段都把所有人點名一遍 */
function spot(s){const c=s.crew;if(c.length<3)return'';const a=[];if(s.ph=='ev')[s.ea,s.eb].forEach(k=>{if(c.includes(k))a.push(k)});if(s.hot)return'';if(!a.length&&c.includes(s.to))a.push(s.to);const rest=c.filter(k=>!a.includes(k));while(a.length<2&&rest.length)a.push(rest.splice(((s.r>>>4)+s.day)%rest.length,1)[0]);return`【這一段的重點】${names(a)}。說話和動作以她們為主，其他人最多用一句話合起來帶過，或根本不提，不要輪流點名。`}
/* 睡的位置：床滿了才需要講 */
function beds(s){const F=front(),n=s.crew.length;if(n<seats()||s.fin)return'';return`【睡的位置】${tight()||s.fm?`床上：${names(s.crew.filter(k=>!F.includes(k)))||'空著'}${s.fm?'':'、主角'}。前座：${(s.fm?['主角']:[]).concat(F.map(k=>CH[k].n)).join('、')||'沒有人睡'}。`:'床剛好睡滿，前座還空著。'}${n<most()?`車上再擠還能多載 ${most()-n} 個人，要輪流睡前座。`:'車上連前座都滿了，再也載不下人。'}只有提到睡覺或載人時才用得到。`}
function brief(res,no,slip,mood,stay,z){const s=G,who=k=>{const c=CH[k];return`${c.n}，女，${c.a} 歲，${c.j}。外型：${c.look}。個性：${c.ch}`},cr=s.crew.map((k,i)=>`${who(k)}和主角的關係：${bond(s.rel[i])}${s.fi>>k&1?'，已經有過親密關係':''}。${s.tl>>k&1?'她知道主角來自另一個世界。':''}${past(s,k)?'發生過：'+past(s,k):''}`),c=P1(),o=[];
 o.push(`【現在】第 ${s.day} 天，${when(s)}，${at(s)}，${sky(s)}。${s.fin?'':`油${lv('f',15,35)}，水${lv('w',4*(s.crew.length+1),8*(s.crew.length+1))}，食物${lv('e',4*(s.crew.length+1),8*(s.crew.length+1))}`}${s.car<50?'，車子有破損':''}${s.hp<40?'，主角受傷了':''}${s.fin?'':'。'}車上裝著：${PRT.filter(x=>s.S[SL.indexOf(x[0])]==x[1]).map(x=>x[2]+({熱水淋浴間:'（門邊，用瓦斯爐燒水）',隔間拉門:'（隔開床和廚房，床在門裡面）',側邊遮雨棚:'（停車時撐開）',絞盤:'（在車頭，能拖車）'}[x[2]]||'')).join('、')||'還沒有改裝'}。${s.pt?`車身外面畫著${ART[s.pt-1][0]}，是${CH[s.pt-1].n}畫的。`:''}車內牆上：${WPN.filter((_,i)=>s.wp>>i&1).join('、')||'空的'}。`);
 if(s.ph=='meet'&&c)o.push(`【眼前的人】${who(s.who)}${s.met[s.who]==1?'之前見過一次，沒有同行。':'和主角剛認識。'}`);
 if(s.fin)o.push(`【要去的地方】這一局已經有了結局「${FIN[s.fin]}」，現在是之後的日子。${s.fin==5?'主角回到原本的世界，這裡沒有末日，街上有燈、有車、有人。':s.fin<3?'大家都已經進城住下，在門外等過的人也進來了。城裡有電、有熱水、有一間還在放老片的電影院，規矩也多。':''}`);else if(s.wp)o.push(`【要去的地方】${s.ph=='radio'?'還沒決定':DST[s.dst]}。${s.dst==2?'沒有終點':s.lg&&s.ph!='wild'?'已經到門口了':s.end-s.stop<3?'快要到了':s.end-s.stop<9?'已經走了一大半':'路還很長'}，目前在${at(s)}。${s.dst<2&&!s.lg&&s.ph!='radio'?`收音機也說過另一個地方：${DST[1-s.dst]}，車上的人都聽過。`:''}`);
 o.push('【同車】'+(cr.join('\n')||'只有主角一個人。'));
 {const b=beds(s),p=s.ph=='meet'?'':spot(s);if(b)o.push(b);if(p)o.push(p)}
 if(s.nt.length)o.push('【記事】'+s.nt.join('；')+'。需要時自然帶到，不必每次提。');
 o.push('【結果】'+res);
 if(no.length)o.push('【不算數】'+no.join(''));
 if(slip)o.push(`【更正】上一段寫到拿到${slip}，其實沒有。開頭用半句話自然收回（例如是空的、不能用），不要解釋。`);
 o.push(`【寫法】玩家的話是他「想做」的事，已經說過了，不要再寫一次，也不要用【你】寫主角的台詞。做成什麼樣只看【結果】。不寫數量，不多給也不少給，${s.fin?'時段照玩家說的走，不寫剩下多少物資':'不跳時間'}。${s.crew.length?'':'【結果】裡的「你們」只有主角一個人。'}【結果】提到的路人可以出場說話，除此之外不加新的人。${z==4&&s.crew.length?'主角話很少，由同車的一個人主動開口或做一件事，把場面往前帶。':''}${night(s)?'主角沒有說要睡，就不要寫他睡著。':''}${mood}${stay||'停在主角可以回應的地方。'}`);
 o.push(`【篇幅】這一則正文約 ${LEN[s.ln?1:0][z||0].split('～')[1]} 字，不少於 ${LEN[s.ln?1:0][z||0].split('～')[0]} 字，寫夠了再收尾。多的字用在動作、對話、同車的人彼此的反應、聲音氣味和車內外的細節；不替主角說話或決定，不提前演下一件事，不用感想、總結或重複的句子湊字數。`);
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

// 選項：[文字, 標籤, 成功率(null=必成), 成功文字, 成功結果, 失敗文字, 失敗結果, 條件]
const LOC={
road:[
['翻倒的貨車','一輛貨車側翻在路中央。貨還綁得好好的，車底下傳來敲擊聲，有人還活著。',[
 ['先救人','fix',.7,'你們把人拖了出來。他說貨都給你，他只想走路回家。',{e:8,p:3,rel:4},'車身又滑了一下，人沒救成，你的手臂也劃開一道口子。',{hp:-10,rel:2}],
 ['先搬貨','',null,'你們搬走能搬的。離開時，敲擊聲已經停了。',{e:10,p:4,rel:-6}],
 ['繞過去','',null,'你把方向盤打到底，從路肩繞了過去。車裡很久沒有人說話。',{rel:-2}]]],
['轉錯的路標','這個路口的每一塊路標都被轉了方向，連生鏽的螺絲都是新拆的。',[
 ['照太陽的方向走','',.65,'你選對了。後來才看見，錯的那條路盡頭堆滿了空車。',{rel:3},'繞了大半天才回到原路。',{f:-9,day:1}],
 ['找出動手腳的人','fight',.55,'兩個人躲在涵洞裡等車上鉤。他們丟下東西就跑。',{f:14,p:2},'他們先開了槍。',{hp:-10,car:-10}]]],
['對向來車','對面來了一台車，速度和你一樣慢。誰都不敢先踩煞車。',[
 ['停下來，把手伸出窗外','talk',.7,'對方是一對父女。你們隔著車門換了一些東西。',{w:7,e:5},'對方嚇得油門踩到底，擦掉你一側的後照鏡。',{car:-8}],
 ['加速通過','',null,'兩台車交錯而過。你看見對方後座有張小孩的臉。',{f:-2}]]],
['路中間的餐桌','馬路正中央擺著一張餐桌，盤子裡的菜還在冒煙。四周沒有人。',[
 ['坐下來吃','',.6,'吃到一半，一個老人從草叢裡走出來，問你味道怎麼樣。',{e:7,hp:6,rel:4},'菜裡加了東西。你們醒來時，少了好幾樣補給。',{f:-10,e:-5}],
 ['先繞著附近查一圈','fight',.75,'你從背後找到了設局的人，換你拿走他的補給。',{e:8,w:5},'除了一圈腳印，什麼也沒找到。',{}],
 ['直接開走','',null,'後照鏡裡，那張桌子越來越小。',{}]]]],
ruins:[
['反鎖的超市','超市的鐵門從裡面鎖著，門縫塞出一張購物清單，字寫得很工整。',[
 ['照清單去找東西來換','talk',.75,'門開了一道縫。裡面的老太太數得很仔細，也給得很大方。',{e:12,w:5,rel:3},'你們找齊了，可是門再也沒有打開。',{day:1}],
 ['撬開後門','fix',.6,'貨架深處還剩一整箱罐頭。',{e:11,rel:-3},'警報器居然還有電。你們空手跑了出來。',{hp:-6}]]],
['每晚亮燈的樓層','整棟大樓都黑著，只有十一樓固定亮著一盞燈。',[
 ['上去看看','',.6,'是一間沒有人的實驗室，太陽能板還在供電。桌上有藥。',{m:3,p:3},'樓梯塌了一段，你摔了下來。',{hp:-12}],
 ['在樓下等人下來','talk',.5,'下來的是一位看守圖書館的人。他送了你們一些水。',{w:9,rel:3},'天亮時，燈自己熄了。',{}]]],
['藥局裡的父親','藥局還有藥，但有人先到了。他抱著發燒的孩子，手上的刀在抖。',[
 ['把藥讓給他','',null,'他把刀收了起來，告訴你隔壁地下室有什麼。',{f:12,rel:6}],
 ['一人一半','talk',.75,'他想了很久，點了頭。',{m:2,rel:3},'他不相信你，抱著全部的藥衝了出去。',{}],
 ['搶過來','fight',.8,'你拿到了藥。孩子從頭到尾沒有哭。',{m:4,rel:-10},'他比你更不能輸。',{hp:-14,rel:-10}]]],
['撐不久的天花板','倉庫的天花板正在掉灰。你們已經搬了一趟，裡面還有。',[
 ['再搬一趟','',.55,'最後一個人跑出來，倉庫在身後塌了下去。',{p:8,e:5},'有根橫樑比你快。',{hp:-14,p:2}],
 ['見好就收','',null,'你們在外面看著它塌下去。',{p:3,e:2}]]]],
gas:[
['自己加','油槽是滿的，旁邊立著一塊牌子：「自己加，記得留點給後面的人。」',[
 ['加一些，留一些','',null,'你在牌子下面添了一行字：「謝謝。」',{f:24,rel:4}],
 ['全部帶走','',null,'油箱滿了。牌子被風吹倒，沒有人去扶。',{f:60,rel:-6}]]],
['最後一桶油','兩個車隊為了最後一桶油對峙，兩邊都要你選邊站。',[
 ['勸他們平分','talk',.55,'他們真的分了，也分了你一份。',{f:18,rel:4},'兩邊同時罵你。你被夾在中間挨了幾下。',{hp:-8,car:-6}],
 ['趁亂把油滾走','',.5,'他們還在吵，你已經上了公路。',{f:36,rel:-2},'有人往車胎開了一槍。',{car:-14}],
 ['離開','',null,'開出一公里後，後面傳來槍聲。',{}]]],
['還在錄影的監視器','便利店的監視器還在錄影。畫面裡，昨天有一群人在這裡集合，談的是下一段路。',[
 ['把錄影看完','',null,'你記住了他們設卡的位置，接下來幾天可以避開。',{safe:1,w:3}],
 ['拆走設備','fix',.8,'零件都還能用。',{p:6},'一拔電源，整間店都暗了。東西也燒壞了。',{p:1}]]],
['不准打開的箱子','有人願意給你一桶油，請你把一個箱子帶到下一站。條件是不准打開。',[
 ['收下','',null,'箱子不重，偶爾會自己動一下。到了約定的地方，有人把它接走，一句話也沒說。',{f:26}],
 ['當場打開','',.5,'是一窩剛出生的小狗。那個人紅著臉說，他怕你不肯載。',{f:20,rel:6},'他把槍口抬了起來。生意沒了。',{hp:-6}],
 ['拒絕','',null,'他聳聳肩，走向下一台車。',{}]]]],
camp:[
['還溫的營火','營火還是溫的。睡袋有三個，腳印只有兩個人的。',[
 ['沿著腳印找','',.6,'第三個人扭傷了腳，躲在樹後。你送他回去，同伴分了你們一鍋肉。',{e:10,rel:4},'腳印在河邊斷了。',{hp:-3}],
 ['拿走睡袋裡的東西','',null,'東西不多，都還有人的體溫。',{e:5,w:4,rel:-5}]]],
['多得不合理的食物','一群人邀你們一起吃飯。他們的食物多得不合理，也沒有人問你從哪裡來。',[
 ['坐下來一起吃','',.7,'他們在等一個約好回來的車隊，已經等了三個月。食物是留給他們的。',{e:9,hp:8,rel:3},'半夜你發現車門被撬開。',{f:-12,p:-2}],
 ['客氣地拒絕','',null,'他們沒有挽留，只是一直看著你的車。',{}]]],
['可以洗澡的溪','溪水很乾淨，還曬得有點溫。這是幾天來第一次能好好洗澡。',[
 ['大家輪流洗，順便裝水','',null,'水裝滿了，連脾氣也好了不少。',{w:14,hp:8,rel:5}],
 ['邀她一起下水','date',null,'她看了你一眼，先把毛巾放在石頭上，再慢慢走進水裡。',{w:9,hp:8,tease:1},'','', 'crew']]],
['刻滿名字的樹','有人在樹幹上刻了每一個在這裡過夜的人的名字。最新的一行，是三天前。',[
 ['把你們的名字也刻上去','',null,'字刻得歪歪的，可是每個人都摸了一下。',{rel:7}],
 ['找最新那一行的人','',.5,'他還在附近，正缺人幫忙抬東西。',{p:5,w:5},'只找到他留下的一只手套。',{}]]]],
rain:[
['漏水的車頂','車頂開始漏水。全車只剩床上那一塊是乾的。',[
 ['冒雨補車頂','fix',.7,'補好了，還順便接滿了幾桶雨水。',{w:12,car:5},'越補越漏，你淋了一整晚。',{w:8,hp:-8}],
 ['擠在一起等雨停','date',null,'所有人擠在同一張床上，誰的手碰到誰都不太說得清楚。',{w:8,tease:1,rel:3},'','','crew']]],
['淹掉的橋','前面的橋沒在水裡，只看得到兩排欄杆。',[
 ['直接開過去','tire',.55,'水淹到車門，引擎咳了兩聲，還是過去了。',{w:6},'車在橋中間熄了火，你們花了一整晚把它拖上來。',{car:-16,hp:-5}],
 ['等水退','',null,'多等了一天。雨水把每一個桶子都裝滿了。',{w:14,day:1}]]],
['敲門的人','有人敲車門，全身濕透，不肯說從哪裡來，只問能不能待到雨停。',[
 ['讓他進來','talk',.65,'天亮時他走了，桌上留下一把鑰匙和一張手繪的油庫位置。',{f:22,rel:3},'他趁大家睡著，把手伸進了補給箱。',{e:-6,w:-4}],
 ['從窗戶遞毛毯給他','',null,'他把毛毯披在身上，在車邊坐了一夜。',{e:-1,rel:3}],
 ['關燈，裝作沒人','',null,'敲門聲停了。你一直沒有聽見他走開。',{rel:-3}]]],
['沒聽過的頻道','雷打中附近的樹。收音機突然收到一個從沒聽過的頻道，有人在報一串座標。',[
 ['照座標去看看','',.6,'是一個還沒被人發現的儲藏點。',{f:12,e:7,m:1},'那裡只有一具靠著收音機的骸骨。',{f:-6,rel:2}],
 ['回話','talk',.5,'對方愣了很久，然後哭了。他告訴你哪條路安全。',{safe:1,rel:4},'訊號斷了。',{}]]]],
storm:[
['跟著尾燈','能見度只剩一公尺。你跟著前車的尾燈開了一個小時，才發現前車裡沒有人。',[
 ['上那台車看看','',.6,'鑰匙還在。車是自己滑下坡的，油箱還有一半。',{f:20,p:3},'車門一開，風沙灌了進來。',{hp:-9}],
 ['停下來等風過去','',null,'等了一天。風停後，那台車已經不見了。',{day:1}]]],
['地下室的門','風沙吹開一塊地面，露出一扇鐵門。',[
 ['下去','fight',.65,'是一間家庭避難室，主人準備得很周到，只是沒有等到自己來用。',{w:10,e:10},'下面已經有人住了，而且不歡迎你。',{hp:-12}],
 ['在門口留點東西再走','',null,'你放了一罐食物。鐵門在你背後輕輕關上。',{e:-2,rel:4,safe:1}]]],
['同一個橋洞','兩台車擠在同一個橋洞躲風，要共處一整夜。',[
 ['請他們過來喝點熱的','talk',.75,'他們的技師幫你看了一下引擎。',{car:14,rel:3,e:-2},'他們的話太少了。早上，你的零件箱也變輕了。',{p:-4}],
 ['輪流守夜，不說話','',null,'誰都沒有闔眼。',{hp:-3}]]],
['堵死的濾網','濾網全堵了。再不清，引擎會壞；去清的人一定會被沙子刮傷。',[
 ['你去','',null,'你回到車上時，臉和手都是血痕。有人默默替你上了藥。',{hp:-9,rel:6}],
 ['硬撐到風停','tire',.4,'引擎撐住了。',{},'引擎蓋下冒出黑煙。',{car:-18}]]]]};

const NIGHT=[ // [代號, 需要人數, 標題, 內文, 選項]
['raid',0,'半夜的腳步聲','車外有腳步聲，不只一個人。他們在試車門。',[
 ['開燈，把他們嚇走','fight',.6,'三個人影跑得比來的時候快。',{rel:3},'他們沒有被嚇到，還砸破了一片玻璃。',{car:-10,e:-4}],
 ['悄悄發動，直接開走','tire',.7,'等他們反應過來，你已經在五百公尺外。',{f:-4},'輪子空轉了幾秒，後門被拉開，少了一箱東西。',{f:-8,w:-4}],
 ['下車跟他們打','fight',.5,'他們留下了自己的背包。',{e:6,p:3},'你贏了，可是傷得不輕。',{hp:-15}]]],
['pity',0,'抱著孩子的女人','有人站在遠光燈裡，抱著一包像嬰兒的東西，請你下車幫忙。',[
 ['先讓她把布掀開','talk',.8,'布裡是一塊木頭。她罵了一聲，樹叢裡的同夥也跟著散了。',{rel:3},'她一直退，你一直跟。回頭時車門已經開著。',{e:-5,f:-6}],
 ['下車幫忙','',.35,'孩子是真的。她用一張地圖謝謝你。',{safe:1,rel:6},'後腦挨了一下。等你醒來，東西少了一些。',{hp:-10,f:-8}],
 ['繞過去','',null,'她在車後罵得很難聽。你大概猜對了。',{f:-2}]]],
['track',0,'車轍','車燈照到幾道新的車轍，是一整個車隊的。掠奪者今晚就在附近。',[
 ['關燈，換地方停','',null,'你們摸黑開了十公里。遠處的火光慢慢變小。',{f:-6}],
 ['摸過去偷一點油','fight',.5,'他們喝醉了。你把管子插進油箱，手一直在抖。',{f:26},'狗先發現了你。',{hp:-10,car:-8,grudge:1}],
 ['原地不動，全員醒著','',.7,'一夜無事，只是沒有人睡好。',{hp:-3},'巡邏車找到了你們，收走一筆「過路費」。',{f:-12,e:-4}]]],
['engine',0,'不肯發動的車','停車時引擎還好好的，現在轉鑰匙卻一點聲音也沒有。',[
 ['連夜修','fix',.7,'是一條鬆掉的線。天快亮時，它咳了一聲，活了過來。',{car:6},'你拆了又裝，多出兩顆螺絲。',{car:-8,p:-1}],
 ['先睡，天亮再說','',null,'白天看得比較清楚，只是晚了一天才出發。',{day:1}]]],
['cold',1,'零下的夜','氣溫掉得很快，車窗內側結了霜。毯子只有一條。',[
 ['把毯子讓給{a}','',null,'過了一會兒，她掀開毯子的一角：「進來。別讓我講第二次。」',{relA:12,tease:1}],
 ['大家擠在一起睡','',null,'一整晚都有人的腳貼著你的小腿。',{rel:5}],
 ['開引擎取暖','',null,'很暖，就是油表看了心痛。',{f:-8}]]],
['fight2',2,'吵起來了','{a}和{b}為了誰用掉最後的熱水吵了起來。兩個人都看著你。',[
 ['說{a}有道理','',null,'{b}把杯子放得很重。{a}倒是整晚心情很好。',{relA:7,relB:-6}],
 ['說{b}有道理','',null,'{a}說她沒事。她顯然有事。',{relA:-6,relB:7}],
 ['自己去燒一鍋水','',null,'你把兩杯熱水放在她們中間。過了一會兒，有人先笑了。',{f:-2,relA:4,relB:4}]]],
['nightmare',1,'被夢嚇醒','半夜，{a}突然坐起來，喘得很厲害。她說沒事，手卻抓著你的袖子。',[
 ['陪她坐到天亮','',null,'她沒有說夢到什麼，只是後來靠在你肩上睡著了。',{relA:13,hp:-2}],
 ['倒杯水給她，不多問','',null,'她喝完，說了聲謝謝。',{relA:6,w:-1}]]],
['drink',1,'一瓶沒開過的酒','{a}在座位底下找到一瓶沒開過的酒，問你要不要現在就喝掉。',[
 ['開','',null,'喝到最後，她問你：如果路上沒有遇到她，你現在會在哪裡。',{relA:10,tease:1}],
 ['留著，等到了再喝','',null,'她把酒塞回座位底下，用力踩了兩下：「你答應的。」',{relA:7}],
 ['拿去跟人換油','',null,'換到了，不過她三天沒讓你碰她的杯子。',{f:14,relA:-5}]]],
['light',0,'遠處的車燈','遠處有一對車燈，閃了三下，停一停，又閃了三下。',[
 ['閃回去','',.6,'第二天早上，路邊多了一桶水，還有一張寫著「一路平安」的紙。',{w:8,rel:3},'那對車燈開始朝你靠近，你們連夜跑了。',{f:-7}],
 ['不理它','',null,'車燈在天亮前熄了。',{}]]],
['stars',1,'沒有光害的夜空','雲散了。{a}先爬上車頂，把旁邊的位置拍乾淨。',[
 ['上去','',null,'她指著一顆星，說名字是她剛剛取的，用你的名字。',{relA:11,tease:1}],
 ['叫大家都上去','',null,'車頂發出一點聲音，沒有人在意。',{rel:6}]]]];

// 車上擠的時候才有的夜晚。{a} 是今晚睡前座的人，{b} 是睡床的人。只有劇情面板用
const CROWD=[
['crowd',0,'副駕駛座太短','{a}把副駕駛座放到最低，腿還是伸不直。她拍了拍方向盤那邊的位子：「反正你也還沒睡。過來坐一下。」',[
 ['過去陪她','',null,'你們隔著排檔桿看同一段路。說到後來，她的頭靠了過來。',{relA:10,tease:1,hp:-2}],
 ['跟她換，前座你來睡','',null,'她抱著毯子站了一會兒：「你腰痛別找我。」躺上床以後，她又探頭出來看了你一次。',{relA:6,fm:1}],
 ['多給她一條毯子','',null,'她把毯子拉到下巴，說這樣就行了。',{relA:4}]]],
['crowd',0,'誰睡床','{b}抱著枕頭走到前面，說要跟{a}換。{a}說不用。兩個人都很客氣，客氣得有點大聲。',[
 ['讓{b}睡前座','',null,'{b}說到做到，把枕頭塞在車門邊。{a}躺上床，沒多久就睡著了。',{relA:5,relB:3,swap:1}],
 ['你們都去睡床，前座我來','',null,'她們互看一眼，這次誰也沒有客氣。',{rel:3,fm:1}],
 ['照原來的睡','',null,'{b}把枕頭留給了{a}，自己空著手回去。',{relA:3,relB:1}]]],
['crowd',0,'要翻身請先說','床上擠得滿滿的，一個人翻身，全部的人都得跟著翻。前座傳來{a}的笑聲：「我在這裡都聽得到。」',[
 ['喊口令，大家一起翻','',null,'「一、二、三。」整台車晃了一下。黑暗裡有人笑到停不下來。',{rel:4,tease:1}],
 ['把位子讓出來，去睡駕駛座','',null,'你一走，床上馬上傳來舒服的嘆氣聲，過了一會兒，又有人小聲問你冷不冷。',{rel:3,fm:1}],
 ['說說你小時候搭過的夜車','',null,'說到一半，已經沒有人回話了。只剩很整齊的呼吸聲。',{rel:4}]]],
['seen',0,'前座先看到了','{a}在前座搖醒你，手指壓在嘴唇上。路的另一頭有兩道手電筒的光，正往這裡走，離車子還有一段距離。',[
 ['直接發動，開走','tire',.8,'人就在前座，鑰匙一轉就走。後照鏡裡的光停在原地，愈來愈小。',{f:-3,rel:3},'路上有他們先拉好的鐵絲，車頭硬扯了過去。',{car:-10,f:-3}],
 ['熄燈，不出聲，等他們過去','',.75,'光從車窗上掃過去，沒有停。',{rel:3},'其中一個人繞回來試了車門，開走時少了一袋東西。',{e:-4}],
 ['開大燈，按喇叭','fight',.7,'兩個人影丟下東西就跑。',{e:4,p:2},'他們沒有跑，還砸了大燈。',{car:-10}]]]];
NIGHT.push(...CROWD);

// 裝了改裝才有的夜晚。第一格是需要的改裝：wash 淋浴間　bunk 上下鋪　door 隔間拉門　awn 遮雨棚　winch 絞盤　paint 車身彩繪。只有劇情面板用
const HOME=[
['wash',1,'忘了拿毛巾','水聲停了。淋浴間的門開了一條縫，{a}只伸出一隻手：「毛巾。……不准笑。」',[
 ['轉過頭，把毛巾遞過去','',null,'毛巾被抽走了。過了幾秒，門後傳來一句很小聲的「你還真的沒看」。',{relA:8}],
 ['把自己的襯衫一起遞過去','',null,'她出來時穿著那件襯衫，頭髮還在滴水，袖子長得蓋住了手。她沒有說什麼時候要還。',{relA:10,tease:1}],
 ['問她要拿什麼來換','',null,'門後安靜了一下。「你開價。」她的耳朵從門縫裡看得到，是紅的。',{relA:7,tease:1}]]],
['wash',2,'最後一鍋熱水','熱水只夠再燒一鍋。{a}和{b}都還沒洗，兩個人都說對方先，說了三次。',[
 ['讓{a}先洗','',null,'{a}洗得很快，出來時還替{b}留了半鍋。',{relA:6,relB:1,w:-1}],
 ['讓{b}先洗','',null,'{b}洗得很快，出來時還替{a}留了半鍋。',{relA:1,relB:6,w:-1}],
 ['提議她們一起洗，比較省水','',null,'兩個人對看一眼，一起進去了。裡面先是一聲尖叫，然後笑了很久，說水跑進眼睛裡了。',{relA:4,relB:4,w:-1}]]],
['bunk',1,'上鋪探下來的頭','燈關了以後，{a}從上鋪探出頭來，頭髮垂到你的臉旁邊：「你睡了嗎？」',[
 ['說還沒，陪她聊一下','',null,'她就那樣倒掛著講了半天，講到臉都紅了，說是血衝到頭上的關係。',{relA:9}],
 ['伸手把她垂下來的頭髮撥回去','',null,'她忽然不說話了。過了一會兒，梯子響了一聲，她爬了下來。',{relA:10,tease:1}],
 ['閉著眼睛裝睡','',null,'「騙人。」她笑了一聲，躺了回去。上鋪的木板輕輕響了兩下。',{relA:4}]]],
['bunk',2,'誰睡上鋪','{a}說上鋪比較安靜，{b}說上鋪比較暖。枕頭已經各自丟上去了一個。',[
 ['叫她們猜拳','',null,'三戰兩勝變成五戰三勝。最後誰贏了，好像已經不重要。',{rel:4}],
 ['讓{a}睡上鋪','',null,'{a}爬上去，把{b}的枕頭準準地丟回她懷裡。',{relA:6,relB:-2}],
 ['讓{b}睡上鋪','',null,'{b}爬上去，還探出頭來跟{a}說晚安。',{relA:-2,relB:6}]]],
['door',2,'拉門關上以後','{a}把隔間拉門拉上，外面的說話聲馬上變小。她靠著門板：「這樣才有辦法好好跟你說句話。」',[
 ['問她想說什麼','',null,'她想了很久，說的其實是一件很小的事。可是看得出來，她忍了好幾天。',{relA:11}],
 ['先不說話，在她旁邊坐下','',null,'她把肩膀靠過來。隔著一片門板，外面有人在笑，聽起來離得很遠。',{relA:9,tease:1}],
 ['把門留一條縫','',null,'她笑了：「你怕她們亂想？」話還是說了，只是說得比較小聲。',{relA:4,relB:3}]]],
['door',2,'門外咳了一聲','拉門裡，你和{a}正在小聲說話。說到一半，外面的{b}很刻意地咳了一聲。',[
 ['壓低聲音，繼續說','',null,'兩個人的聲音小到要貼著耳朵才聽得見。{a}一邊忍笑，一邊抓著你的手臂。',{relA:9,tease:1}],
 ['拉開門，叫{b}一起進來','',null,'{b}說她只是喉嚨癢，但還是坐了進來，而且坐在你們中間。',{relA:2,relB:7}],
 ['隔著門，問{b}是不是感冒了','',null,'門外安靜了三秒。「……對。」{a}把臉埋進枕頭裡，笑到發抖。',{relA:4,relB:3}]]],
['awn',1,'棚子下的雨','半夜忽然下了一陣雨，打在遮雨棚上，聲音大得要靠很近才聽得到彼此說話。{a}搬了兩張椅子，中間只留一點縫。',[
 ['坐過去，把毯子分她一半','',null,'她靠過來說了一句話，雨太大，你沒聽清楚。她說沒聽到就算了，頭卻一直靠在那裡。',{relA:11,tease:1}],
 ['煮一鍋熱湯，叫大家出來','',null,'湯很淡，可是每個人都喝了兩碗。雨停的時候，還沒有人想進去。',{rel:5,e:-1,hp:3}],
 ['什麼都不說，一起聽雨','',null,'雨下了很久。她後來說，這是她這三年睡前聽過最好的聲音。',{relA:7,hp:3}]]],
['awn',0,'風要把棚子掀走','起風了。遮雨棚的布被吹得鼓起來，一邊的支架已經離開地面。',[
 ['爬上去把它綁好','fix',.7,'繩子綁了三圈。風又吹了一個小時，棚子動也沒動。',{rel:4},'支架彈回來打在肩膀上，棚子最後還是收了下來。',{hp:-6}],
 ['叫大家一起拉住','',null,'每個人抓著一個角，被風拉得東倒西歪，叫得比風還大聲。',{rel:5},'',{},'crew'],
 ['先把棚子收起來','',null,'棚子捲回車頂邊。外面呼呼地吹，車裡很安靜。',{}]]],
['winch',0,'溝裡的車燈','遠處有一對車燈斜斜照著天空。一台小貨車掉進了溝裡，駕駛繞著車子轉圈。看到你們車頭的絞盤，他的眼睛亮了起來。',[
 ['用絞盤把它拉上來','fix',.7,'鋼索繃緊，小貨車一寸一寸爬回路上。駕駛打開後車廂，硬是分了你們一份。',{f:7,e:3,rel:4},'鋼索滑了一下，小貨車又滾回溝裡。駕駛拍拍你的肩膀，說至少有人停下來。',{car:-4,rel:2}],
 ['先談好報酬再拉','talk',.6,'他想了想，把一箱備用零件搬了出來。車拉上來以後，兩邊都很滿意。',{p:5},'他說你們趁火打劫，揮揮手叫你們走。',{rel:-2}],
 ['關掉自己的車燈，不出聲','',null,'那對車燈亮到半夜才熄。車上沒有人說話。',{rel:-2}]]],
['winch',1,'翻倒的貨櫃','路邊有一個翻倒的貨櫃，門朝下壓著。{a}拍了拍車頭的絞盤：「要不要賭賭看裡面有什麼？」',[
 ['把貨櫃拉翻過來','fix',.7,'轟的一聲，門開了。{a}第一個鑽進去，抱著一大堆東西出來，臉上全是灰。',{p:4,e:3,relA:5},'貨櫃動了一下就不動了。鋼索彈回來，在保險桿上留下一道痕。',{car:-4,relA:2}],
 ['跟她打賭，輸的人洗碗','',null,'門只拉開一條縫，裡面全是泡爛的紙箱。{a}笑到蹲在地上，然後把抹布遞給你。',{relA:9}],
 ['今天累了，下次再說','',null,'{a}聳聳肩，臨走前還是回頭看了那個貨櫃一眼。',{relA:1}]]],
['paint',1,'還缺一筆','{a}拿手電筒照著車身那幅畫，看了很久。「總覺得還缺一點什麼。」她把剩下的半罐顏料遞給你。',[
 ['在角落畫上她','',null,'你畫得不太像。她看了半天，說耳朵太大了，然後不准任何人擦掉。',{relA:11,tease:1}],
 ['簽上兩個人的名字','',null,'兩個名字擠在同一個角落，顏料還沒乾，黏在一起了。她說這樣剛好。',{relA:9}],
 ['說現在這樣就很好','',null,'她又看了一會兒，把蓋子蓋回去。「好吧，聽你的。」',{relA:5}]]],
['paint',2,'誰畫歪了','車身那幅畫前面，{a}說左邊歪了，{b}說那叫風格。兩個人說完，一起轉頭看你。',[
 ['說{a}是對的，真的有點歪','',null,'{a}很得意。{b}說你們兩個都不懂，抱著手臂走開了，三分鐘後又走回來。',{relA:7,relB:-1}],
 ['說{b}是對的，那叫風格','',null,'{b}朝{a}攤開手。{a}說下次換她來畫，到時候看誰歪。',{relA:-1,relB:7}],
 ['提議每個人都補一筆','',null,'補到最後，已經看不出原本歪的是哪裡。大家退後三步，一致同意這樣比較好看。',{rel:5}]]]];
NIGHT.push(...HOME);

// 專屬劇情：每人兩段。選項格式同 events.js，第 9、10 格是給 AI 記住的一句話（成功／失敗）
const ARC={
mechanic:{free:'方茉不再見到廢車就停下來。她要找的那一台，已經找到了。',end:'方茉在新的工具牆上掛了兩支扳手，一支刻著她的名字。',a:[
{t:'刻著名字的扳手',x:'路邊有人擺攤賣工具。方茉蹲下來挑了半天，忽然不動了。她手裡那支扳手的柄上，刻著一個很小的「茉」字。\n「這是我師父的。」她說，「那天有人開車來修，我把車修好了。他們走的時候，把他也載走了。」',o:[
['問攤主東西從哪裡來','talk',.7,'攤主指了指北邊：「有個車隊的修車師傅，拿它跟我換了一條菸。少兩根手指，手藝很好。」方茉握著扳手，一整路沒有放開。',{relA:10},'攤主什麼也不肯說，倒是把價錢抬高了一倍。方茉還是買了。',{p:-3,relA:8},0,'她從攤主口中得知，師父還活著，在北邊的車隊裡修車。','她買回了師父的扳手，但還不知道他的下落。'],
['直接把扳手買下來給她','',null,'她說了三次不用，第四次把扳手塞進了腰帶。攤主找錢時說：「賣我的那個人，手藝很好，少兩根手指。」',{p:-2,relA:12},'','',0,'玩家替她買回師父的扳手，她也因此知道師父還活著。'],
['陪她在旁邊坐一會兒','',null,'她把那天修的每一個零件都背給你聽。背到最後一個，她說：「我修得太好了。」',{relA:11,hp:3},'','',0,'她第一次把那天的事完整說出來：她覺得是自己修好了那台車，才害了師父。']]},
{t:'那台沒有拋錨的車',x:'一台改裝車停在路邊，引擎蓋開著。方茉還沒走近就認出來了，是那一台。\n蹲在車頭的老人抬起頭，左手少了兩根手指。他看了她很久，先說的是：「你當年換的那條皮帶，到現在還沒斷過。」',o:[
['幫她把師父帶走','tire',.65,'你把車開到最快。後座的老人一路在聽引擎，最後說：「這台保養得不錯。」方茉低著頭，肩膀抖得很厲害。',{relA:15,rel:3,tease:1},'車隊追了一整夜。老人在半路自己下了車，把工具箱推給她：「走吧，他們需要我，不會拿我怎麼樣。」',{car:-14,p:5,relA:12},0,'她和玩家一起把師父從車隊救了出來，送到安全的聚落。','師父自己選擇留下掩護他們，把工具箱傳給了她。'],
['讓他們兩個把這台車修完','',null,'師徒兩個趴在引擎蓋底下，誰也沒說重要的話。修好時天快亮了，老人把鑰匙拋給她：「出師了。」他說自己已經走不動，這裡至少每天有車修。',{day:1,p:4,car:12,relA:16,tease:1},'','',0,'她和師父一起修完最後一台車。師父說她出師了，自己選擇留在那裡。']]}]},
doctor:{free:'許靜言救人之前，會先看一眼藥箱了。藥不再莫名其妙地變少。',end:'許靜言把那本筆記本翻到背面，從第一頁開始，寫下被救活的人。',a:[
{t:'從外面鎖上的門',x:'這一站有間小屋，門從外面鎖著，裡面有人在敲。許靜言的手已經放在門閂上，卻怎麼也抬不起來。\n「撤離那天，我也鎖過一扇門。」她的聲音很平，「裡面還有人活著。我聽見了。」',o:[
['把手疊在她的手上，一起開','',null,'門後是一家三口，燒早就退了，只是沒有人敢來開門。許靜言一個一個量體溫，量到最小的那個時，她的手終於不抖了。',{m:-1,relA:14},'','',0,'玩家和她一起打開了那扇從外面鎖上的門，裡面的人都還活著。她說出了撤離那天鎖門的事。'],
['你替她開，讓她站遠一點','fix',.8,'門閂鏽住了，你撬了很久。裡面的人都活著。許靜言站在後面，輕聲數著：「一、二、三。」',{relA:11,e:3},'門閂斷了，在你手上劃出一道口子。人都救出來了。她替你縫了四針，每一針都縫得很慢。',{hp:-6,relA:13},0,'玩家替她開了門，救出一家三口。她說出了撤離那天鎖門的事。','玩家為了開門受了傷，她親手替他縫合，也說出了撤離那天鎖門的事。'],
['先隔著門問清楚','talk',.7,'你問了名字、年紀、病了幾天。她聽著聽著，自己把門打開了。',{relA:10,safe:1},'裡面的人哭得說不清楚。她打斷你：「不用問了。」然後把門打開。',{relA:9},0,'問清楚病情之後，她自己打開了門，並說出了撤離那天鎖門的事。','她沒有等問完就自己開了門，並說出了撤離那天鎖門的事。']]},
{t:'妳是鎖門的那個人',x:'一個年輕女人在取水的地方盯著許靜言，盯了很久。\n「妳是那家醫院的醫生。」她說，「鎖門的那個。」\n許靜言把水壺放下，沒有否認。',o:[
['站在她旁邊，一起聽完','',null,'「我們以為死定了。」女人說，「第三天，有人回來把鎖打開，放了一箱水就跑了。我看見她的白袍。」她看著許靜言：「門開著，我們才出得去。活下來四個。」\n那天晚上，許靜言在本子上劃掉了四行。',{relA:17,rel:3,tease:1},'','',0,'當年病房的倖存者告訴她，因為她後來回去開了鎖，有四個人活了下來。她在本子上劃掉了四個名字。'],
['讓她們兩個單獨談','',null,'她們在水邊坐到天黑。回來時許靜言的眼睛是紅的，手裡多了一張紙，上面有四個名字，字跡都不一樣。',{relA:15,w:6,tease:1},'','',0,'她和當年病房的倖存者單獨談了很久，帶回四個活下來的人親手寫的名字。']]}]},
hunter:{free:'艾琳不再半夜睜著眼睛數腳步聲。車上再擠，她也睡得著。',end:'艾琳每到一個新地方，就在門邊的木頭上刻三道痕。第三道是你的。',a:[
{t:'樹上的三道刻痕',x:'艾琳在一棵樹前停下來，用手指摸著樹皮上的三道刻痕，兩長一短。\n「姊姊。」她說。這是她們小時候的記號，意思是往這裡走。刻痕指著一個掠奪者的據點。',o:[
['今晚就摸進去','fight',.6,'關人的房間是空的，牆角也有三道刻痕，是新的。艾琳把額頭靠在牆上，過了一會兒說：「她還會刻。她還好。」',{f:12,e:4,relA:13},'狗叫了，你們翻牆逃出來。艾琳的手臂流著血，卻在笑：「牆上有刻痕。她還活著。」',{hp:-12,relA:13},0,'他們潛入據點，看到姊姊留下的新刻痕，確定她還活著。','他們潛入據點時被發現，受了傷，但看到姊姊的新刻痕，確定她還活著。'],
['天亮後跟著他們的車轍找','',.75,'車轍在河邊分成兩道，比較淺的那一道旁邊有女人的腳印。艾琳蹲著看了很久：「她逃出來了。」',{day:1,relA:12},'下了一場雨，什麼都沒了。艾琳站在雨裡沒有動，直到你把外套披在她身上。',{day:1,w:6,relA:11},0,'他們跟著車轍，發現姊姊已經逃出了據點。','線索被雨沖掉了，是玩家在雨裡陪著她。']]},
{t:'姊姊',x:'樹林裡走出一個女人，和艾琳有一樣的下巴、一樣的弓。她身後有十幾個人，都聽她的。\n「我知道妳在找我。」姊姊說，「刻痕是讓妳知道我活著，不是要妳來。」她停了一下，「不過妳來都來了。留下吧，這裡缺一個會看腳印的人。」',o:[
['讓艾琳自己決定','',null,'艾琳跟姊姊抱了很久，然後走回來，把弓掛回車裡。「我看過她了。」她說，「我想睡的地方在這裡。」',{e:10,relA:18,tease:1},'','',0,'她找到了姊姊。姊姊要她留下，她自己選擇回到玩家的車上。'],
['告訴她，你希望她留在車上','',null,'艾琳盯著你看，像在讀一串很清楚的腳印。「你早點說就好。」她轉頭對姊姊說：「聽到了。我有人了。」',{relA:20,tease:1},'','',0,'她找到了姊姊。玩家親口說希望她留下，她對姊姊說「我有人了」。'],
['請姊姊的人一起吃頓飯','',null,'你們煮了一大鍋。兩姊妹並肩坐著，誰也不說話，連咬肉的樣子都一模一樣。臨走時，後車廂被塞滿了。',{e:-4,w:12,p:4,relA:15,rel:4},'','',0,'她找到了姊姊，兩邊的人一起吃了一頓飯，之後她仍選擇跟玩家走。']]}]},
soldier:{free:'後照鏡裡不再有那台深色的車。秦嵐把輪班表上自己的名字，從每一晚改成了每三晚。',end:'秦嵐把那張名單抄了一份新的，每個名字後面都留了空格，等人回來填。',a:[
{t:'摔開的箱子',x:'一個急轉彎，秦嵐護了一路的箱子從架上摔下來，紙張散了滿地。\n是撤離名單。每一頁右下角都有她的簽名。你撿起腳邊的那張，上面有兩個被劃掉的人，也姓秦。\n「車上只有四十個位子。」她站得很直，「我母親和我弟弟，是第四十一和四十二。」',o:[
['蹲下來，一張一張幫她撿','',null,'你們花了一個小時把名單照順序排好。最後一張放進去時，她說：「你沒有問我後不後悔。」又說：「謝謝。」',{relA:15},'','',0,'玩家看到了撤離名單，知道她親手劃掉了母親和弟弟。他沒有追問，只是幫她一張一張撿起來。'],
['問她，那四十個人後來呢','',null,'「三十八個還活著。」她立刻回答，然後愣住了，像是第一次發現自己記得這個數字。',{relA:14},'','',0,'她說出名單的秘密：為了四十個位子，她劃掉了自己的母親和弟弟。那四十個人裡，三十八個還活著。'],
['說這些紙可以燒掉了','talk',.4,'她拿著打火機，在風裡站了很久，最後只燒了自己簽名的那一角。',{relA:14},'「不行。」她把紙從你手上抽走，語氣很硬，「他們只剩下這個。」晚上她來道歉，站得像在受罰。',{relA:7},0,'她燒掉了名單上自己的簽名，留下了那些名字。','玩家勸她燒掉名單，她拒絕了：那些人只剩下這些名字。']]},
{t:'最後一個名字',x:'深色的車橫在路中間。這次只下來一個男人，槍口朝下。\n「我只問一件事。」他對秦嵐說，「名單上有沒有周以寧？她是我太太。是誰劃掉她的？」\n秦嵐往前走了一步，把手從槍套上移開。',o:[
['讓她自己回答','',null,'「是我。」她把那一頁遞過去，念出每一個被劃掉的名字，最後兩個姓秦。男人看著那兩行，很久很久，把槍收了起來。「我找妳三年，」他說，「不知道妳也在上面。」',{relA:18,f:15,tease:1},'','',0,'追捕她的人是被劃掉者的丈夫。她親口承認，也念出了自己家人的名字，對方放下了槍，不再追她。'],
['站到她前面','fight',.65,'你沒有說話，也沒有讓開。男人看看你，再看看她：「有人肯站在妳前面。」他把槍收了起來，「那妳就好好活著，替他們。」',{relA:19,tease:1},'槍響了，打在你腳邊。秦嵐推開你，把那一頁塞進他手裡。他看到最後兩個姓秦的名字，蹲下去哭了。',{hp:-8,relA:18},0,'玩家擋在她前面，追捕她的人因此收起了槍，不再追她。','對方開了槍，她把名單交給他。看到她家人的名字後，他崩潰痛哭，不再追她。']]}]},
radio:{free:'林聽雨的廣播不再引來麻煩。沿路的人都認得她的聲音，會先閃三下車燈打招呼。',end:'每晚八點，還是聽得到林聽雨的聲音。現在的聽眾來信，她一個人念不完。',a:[
{t:'第一封來信',x:'路邊的信箱裡塞著一封信，收件人寫著「電台的小雨」。\n林聽雨拿著信，沒有拆。「你知道嗎，」她說，「節目裡念的那些來信，都是我自己寫的。每一封都是。」她吸了一口氣，「這封不是。」',o:[
['替她把信念出來','',null,'「小雨妳好。我兒子以前怕黑，聽妳的節目才睡得著。他已經長大了，換我聽。」你念完時，她把臉埋在你肩上，不讓你看。',{relA:15},'','',0,'她收到了第一封真正的聽眾來信，由玩家念給她聽。她承認以前的來信都是自己寫的。'],
['陪她去找寄信的人','',.7,'信封背面有地址。開門的老先生愣了三秒：「妳比聲音還年輕。」他硬塞給你們一袋東西。',{e:8,w:4,relA:14},'房子空了，桌上的收音機還開著，轉在她的頻道。她把它關掉，又打開，讓它繼續響。',{relA:12},0,'她和玩家找到了真正的聽眾，一位每晚收聽的老先生。她承認以前的來信都是自己寫的。','他們找到寄信人的家，人已經不在，收音機卻還轉在她的頻道。'],
['當晚當她的節目來賓','',null,'她訪問了你四十分鐘，問的全是不重要的事。下節目後她小聲說：「這是第一次，對面有人。」',{relA:16,hp:3},'','',0,'玩家當了她節目的第一位來賓。她承認以前的聽眾來信都是自己寫的。']]},
{t:'最高的發射站',x:'山頂的發射站還能用。電只夠播一個小時，可是聲音能傳到整個平原。\n林聽雨戴上耳機，手指放在按鍵上，忽然回頭看你：「如果只剩一個小時，要說什麼才好？」',o:[
['念出一路上遇到的每個名字','',null,'她一個一個念，誰在哪裡、是不是平安。念到最後一個是你。山下的平原上，有一盞車燈閃了三下。然後是第二盞、第三盞，一直亮到天邊。',{relA:18,rel:4,safe:1,tease:1},'','',0,'她在最高的發射站念出一路上所有人的名字，整個平原的車燈都閃了三下回應她。'],
['什麼都不說，放一首歌','',null,'她把麥克風放到你們中間，放了那首你們都會的老歌。唱到第二段，頻道裡出現了別人的聲音，很小、走音，跟著一起唱。',{relA:17,hp:6,tease:1},'','',0,'她在最高的發射站放了一首老歌，頻道裡有陌生人跟著唱。她終於知道一直有人在聽。'],
['把麥克風拿過來，對她說','',null,'你說了一句話，整個平原都聽見了。她關掉麥克風的時候，手抖得按了兩次才按準。',{relA:21,tease:1},'','',0,'玩家用最後一小時的廣播，當著整個平原對她說了一句心裡話。']]}]},
trucker:{free:'高敏把酒瓶裡剩下的倒進了水溝。補給箱不再少東西。',end:'高敏又有了一台貨車。車門上漆著一行字：「可能會晚一天，但一定到。」',a:[
{t:'過期的冷藏箱',x:'倉庫角落有一個冷藏箱，貼著高敏的公司標籤。她蹲在前面，很久沒有大聲說話。\n「疫苗。」她說，「路斷了，我繞了一天。到的時候，收貨的地方已經沒有人了。」溫度計早就停了，「過期三年了。我還是想把它送到。」',o:[
['「地址給我，出發。」','',null,'你們多開了一天。收貨處的門關著，她把箱子端端正正放在門口，敬了個不太標準的禮。回到車上，她第一次讓你全程開車。',{day:1,f:-10,relA:16},'','',0,'玩家陪她繞路，把遲到三年的疫苗送到了當年的收貨處門口。'],
['先打聽收貨的人還在不在','talk',.65,'「學校的那個老師？」有人說，「還在啊，往西搬了。」高敏抓著那個人的肩膀，把人家搖得頭暈。',{relA:14},'沒有人知道。她把標籤撕下來，折好，放進胸前的口袋。',{relA:11},0,'她遲送的那批疫苗，收貨的老師原來還活著，往西邊搬了。','沒打聽到收貨人的下落，她把貨運標籤收在胸前的口袋裡。'],
['幫她把箱子埋了','',null,'她挖得很快，像在跟誰賭氣。填平以後，她倒了半瓶酒在土上，另外半瓶沒有喝。',{relA:12},'','',0,'玩家陪她把過期的疫苗埋了，她把半瓶酒倒在土上，另外半瓶沒有喝。']]},
{t:'請簽收',x:'鎮上有間很小的學校，七個孩子在院子裡追一顆漏氣的球。\n門口的老師看見高敏背心上的標誌，愣住了：「妳是送疫苗的那位司機。」\n高敏張了張嘴。你從沒看過她說不出話。',o:[
['把送貨單遞給老師','',null,'「那天路斷了，我們就知道等不到了。」老師說，「我們當天就搬走了，大家都沒事。」她在三年前的送貨單上簽了名，「可是妳還是來了。」高敏把單子舉到太陽下看，看了一遍又一遍。',{relA:19,rel:3},'','',0,'當年的收貨老師和孩子們都平安。老師在遲到三年的送貨單上簽了名，她終於送完了那趟貨。'],
['讓孩子們坐上車繞一圈','',null,'七個孩子擠在車上尖叫。高敏開得比平常慢，每按一次喇叭，後面就笑一次。老師在旁邊告訴你，那天他們早就撤走了，沒有人因為她晚到而出事。',{f:-6,e:6,relA:18,rel:5},'','',0,'當年的孩子們都平安長大，她載著他們繞了一圈，才知道沒有人因為她遲到而出事。']]}]},
inn:{free:'孟婉還是會多煮一碗，不過現在會先算好自己車上的份。',end:'孟婉的新旅館沒有裝門閂。櫃台上寫著：「先吃飯，再說話。」',a:[
{t:'半夜的門',x:'一個老人來借宿，孟婉照樣盛了湯。可是夜深了，她搬了張椅子坐在車門邊，手裡握著門閂。\n「我的旅館，有一晚門是從裡面打開的。」她說，「開門的客人，那天喝了我三碗湯。」',o:[
['搬椅子坐到她旁邊','',null,'你們一起守到天亮。老人睡得很熟，還會說夢話。太陽出來時，孟婉的頭靠在你肩上，手已經放開了門閂。',{hp:-2,relA:16},'','',0,'玩家陪她守了一整夜的門。她說出旅館被人從裡面開門、讓掠奪者進來的事。'],
['「今晚的門我來鎖，你去睡。」','',null,'她看了你很久，把門閂交到你手上。那是她這幾年第一次一覺睡到天亮。醒來時，她發現自己身上蓋著你的外套。',{relA:17},'','',0,'她把門閂交給玩家，幾年來第一次安心睡著。她說出了旅館那一晚的事。'],
['請老人離開','',null,'老人道了謝，慢慢走進黑暗裡。孟婉把他沒喝完的湯倒掉，洗碗洗了很久。',{relA:-3,safe:1},'','',0,'玩家請借宿的老人離開。她沒有反對，可是整晚沒有說話。']]},
{t:'那位客人',x:'有個男人遠遠看到孟婉就停下腳步，然後走過來，跪在地上。\n「那天是我開的門。」他說，「他們抓了我女兒。」他身後站著一個十來歲的女孩，緊緊抓著他的衣角。\n孟婉手上的湯勺，一直沒有放下。',o:[
['等她決定','',null,'她看著那個女孩，過了很久，拿出兩個碗，盛得很滿。「先吃。」她說，「吃完，把那天的客人名字都告訴我。我一個一個去道歉。」',{e:-3,relA:19},'','',0,'當年開門的客人是為了救女兒。她給那對父女盛了湯，也向他問來了那晚客人的名字。'],
['替她問出那句話','talk',.7,'「你為什麼不告訴她？」你問。男人說：「她會幫我。那她也會死。」孟婉閉上眼睛，湯勺終於放了下來。',{relA:18,w:5},'男人說不出話，只是一直磕頭。最後是女孩開口：「阿姨，湯很好喝。那天很好喝。」孟婉把她抱進懷裡。',{relA:18},0,'那位客人說，沒告訴她是怕她也會死。她放下了。','是那個女孩的一句話，讓她放下了當年的事。'],
['握住她空著的那隻手','',null,'她的手很冷。她讓你握著，對男人說：「我不原諒你。可是你女兒瘦了。」她把整鍋湯都給了他們，那天晚上換你煮飯給她吃。',{e:-4,relA:21},'','',0,'她沒有原諒當年開門的人，但把整鍋湯給了他的女兒。那晚換玩家煮飯給她吃。']]}]},
smuggler:{free:'莎夏的帳本撕掉了最後一頁。再也沒有人騎著機車追上來敲窗。',end:'莎夏開了一間小店，價錢寫得清清楚楚。只有你去買東西時，她還是會亂開價。',a:[
{t:'空白的名字',x:'莎夏的外套掉在地上，一張通行證滑了出來。那就是她花了好幾年、騙了半條公路的人才買到的東西。\n姓名欄是空的。\n「別那樣看我。」她笑了一下，沒有笑完，「買的時候才發現，我不知道要寫誰。」',o:[
['還給她，什麼也不問','',null,'她等了一整天，等你開口。晚上她忍不住了，坐到你旁邊：「你真的不問？」你說等她想說。她難得接不上話。',{relA:15},'','',0,'玩家看到她買的通行證姓名欄是空的，沒有追問。她其實很想有人問。'],
['問她，為什麼不寫自己','',null,'「一個人進去，」她把通行證翻過來，「跟一個人在外面，有什麼不一樣？」說完她立刻補了一句，「這句是騙你的。」',{relA:14},'','',0,'她說通行證不寫自己的名字，是因為一個人進去跟一個人在外面沒有差別。說完又急著說是騙人的。'],
['找來一支筆，放在她手邊','',null,'她轉著那支筆，轉了一整晚。早上通行證還是空的，但是筆不見了。後來你發現，她把筆收在最裡面的口袋。',{relA:15},'','',0,'玩家給她一支筆，讓她自己填通行證的名字。她沒有寫，卻把筆貼身收了起來。']]},
{t:'一次還清',x:'市集裡，莎夏的債主到齊了，一共十一個，桌上疊著十一本帳。\n「我自己叫他們來的。」她整了整領子，聲音很輕鬆，手指卻是冰的，「這次不跑了。」',o:[
['陪她一個一個還','',null,'你們從早上還到天黑。有人收了油，有人收了罐頭，最後一個老太太只要她說一句對不起。那一句，莎夏說得最久。',{f:-15,e:-5,relA:20,tease:1},'','',0,'玩家陪她把十一筆債一筆一筆還清，最後一位老太太只要她一句對不起。'],
['讓她賭最後一把','talk',.6,'她把十一本帳疊在一起，全押。牌翻開時，她先看的不是牌，是你。贏了。她當場把多贏的全部退還。',{relA:17,f:10,tease:1},'她輸了，笑著攤手。債主們互相看了看，最胖的那個說：「妳肯來就算了。利息不要，本金慢慢還。」',{f:-10,p:-2,relA:16},0,'她和十一個債主賭最後一把，贏了，還把多贏的退給他們。','她賭輸了，但債主們看她肯露面，免掉了利息。'],
['「用那張通行證抵吧。」她自己說','',null,'她把通行證放到桌上，推過去，動作很輕。「反正，」她沒有看你，「我想去的地方不用票。」',{relA:22,nopass:1,tease:1},'','',0,'她自己用那張買了好幾年的通行證還清了債，因為她想去的地方不用票。']]}]},
botanist:{free:'顧青禾的苗分到了好幾個村子。車上只剩幾盆，不怕天氣，也輕多了。',end:'顧青禾種下的麥子，第二年長到了腰那麼高。她替每一塊田都取了名字，有一塊跟你同名。',a:[
{t:'種不出東西的村子',x:'這裡的土是灰的，什麼也種不出來。村裡的人很客氣，客氣得讓人難受，因為他們已經沒有東西可以請客。\n顧青禾蹲下來摸了摸土，回頭看著車上最裡面那一盆。「第七號，」她小聲說，「牠可以。這種土，牠也能長。」她又說：「有人為了牠殺過人。」',o:[
['留一天，教他們種','',null,'她挽起袖子，講話比平常快了一倍。走的時候，灰色的土裡插著一排小牌子，每一塊都有名字。',{day:1,e:5,relA:16},'','',0,'她的第七號麥子能在污染的土裡生長，曾有人為它殺人。她和玩家花了一天教村民種植。'],
['分一些種子，趕快離開','',null,'她數了二十粒，想了想，又數了二十粒。車開遠了，她還跪在後座看著那片灰色的地。',{relA:12,safe:1},'','',0,'她把能在污染土裡生長的麥種分給村民。她說有人為了這種麥子殺過人。'],
['先問她想怎麼做','',null,'她想了很久，久到你以為她睡著了。「我想種。」她說，「我一直都想，可是沒有人問過我。」你們種到太陽下山。',{relA:18,hp:-2},'','',0,'玩家問她想怎麼做，她說從來沒有人問過她。他們一起在污染的土裡種下了麥子。']]},
{t:'願意殺人的買家',x:'三台車圍住你們。為首的人很有禮貌，槍也很新。「那盆麥子，開個價。」他說，「不開價也行。」\n顧青禾抱著花盆，慢慢眨了眨眼。「可是，」她說，「我已經給出去了耶。」',o:[
['讓她把話說完','',null,'「上個村子有，再上個村子也有。」她數著手指，「種子我都分了。你要的話，也可以給你一包。要記得澆水。」那個人張著嘴，看著手裡的小紙包，最後真的問了要澆多少。',{relA:19,safe:1,tease:1},'','',0,'她早就把麥種沿路分了出去，搶也沒有意義了。連想殺人的買家都拿到一包，還問她要澆多少水。'],
['趁他們發愣，踩油門','tire',.7,'後照鏡裡，三台車追了兩公里就停了。她抱著花盆說：「他們忘了拿種子。」然後把一包種子從窗戶丟了出去。',{f:-6,relA:18,tease:1},'輪胎挨了一槍，你們還是衝了出去。她護著花盆，自己的額頭撞出一個包：「第七號沒事。」你說你問的不是牠。',{car:-12,relA:20,tease:1},0,'他們甩開想搶麥種的買家，她還把一包種子丟出窗外給他們。','逃跑時車子中彈，她護著花盆撞傷了額頭。玩家說他擔心的是她，不是花。']]}]},
raider:{free:'沒有眼睛的狗旗不再出現在路上。韓緋走進聚落時，沒有人再把孩子拉到身後。',end:'韓緋燒掉了那面狗旗。她說灰很好看，你說她哭了，她說是煙。',a:[
{t:'有孩子的車',x:'前面有台車被攔下來，旗子上是那隻沒有眼睛的狗。車裡有個孩子在哭。\n韓緋的下巴繃得很緊。「我下過令，不准動有孩子的車。」她說，「就因為這條，他們把我綁上了路燈。」她已經把手放在車門上。',o:[
['讓她一個人走過去','talk',.75,'她空著手走進那群人中間，說了一句話。最年輕的那個先低下頭，把孩子的娃娃撿起來，拍乾淨，還了回去。',{relA:16},'有人朝地上開了一槍。她沒有停，直接走到他面前，把槍口按在自己額頭上。那個人手抖了。車子開走時，孩子還在揮手。',{relA:16,hp:-3},0,'她空手走進舊部中間，救下一台有孩子的車。她因為禁止搶這種車，才被手下背叛。','舊部對她開了槍示警，她仍然救下了那台有孩子的車。她因為禁止搶這種車，才被手下背叛。'],
['跟她一起上','fight',.7,'你們兩個背靠著背，打得很難看，但是贏了。她擦掉嘴角的血：「你出拳像在趕蚊子。」頓了一下，「不過你有來。」',{f:16,relA:17},'你被打倒在地，是她把你拖回來的。「誰叫你跟的。」她罵了一路，替你上藥的手卻很輕。',{hp:-14,relA:18},0,'玩家和她並肩打跑了她的舊部，救下一台有孩子的車。','玩家為了幫她受傷，她罵了一路，卻親手替他上藥。'],
['按住喇叭，把人引開','tire',.75,'整群人追著你跑了三公里。等你繞回來，她坐在路邊，那個孩子正在教她玩翻花繩。',{f:-6,relA:15},'他們沒有全部上當。她赤手空拳對付剩下的兩個，手上多了一道疤：「夠本。」',{f:-6,relA:14},0,'玩家引開她的舊部，她救下了那台車，還讓孩子教她玩翻花繩。','她為了救那台有孩子的車受了傷，說很值得。']]},
{t:'狗旗',x:'背叛她的人站在路中間，旗桿插在腳邊。他是她以前的副手，也是當年教她開車的人。\n「規矩是妳定的，也是妳先心軟的。」他說，「打一場。贏的人拿旗子。」\n韓緋把外套脫下來，丟到你手上。',o:[
['替她拿好外套，在旁邊等','',null,'她贏了，壓著他的喉嚨，卻沒有用力。「旗子我拿走，」她喘著氣，「人你帶走，去做點別的。」她走回來伸手要外套，手一直在抖，你假裝沒有看見。',{relA:18,p:4,tease:1},'','',0,'她打贏了背叛她的副手，收回旗子，放過了他。玩家替她拿著外套，假裝沒看見她在發抖。'],
['在她出手前叫住她','talk',.65,'「你想贏的是他，還是那天晚上？」你問。她站了很久，走過去把旗桿踢斷。「不打了。」她說，「你去告訴他們，沒有這面旗了。」',{relA:20,safe:1,tease:1},'「閉嘴，看著。」她說。她贏得很快，也很難過。回來時她靠著車門坐下，讓你坐在旁邊，沒有趕你走。',{relA:17,tease:1},0,'玩家叫住了她。她沒有打這一架，只是踢斷旗桿，宣布不再有這面旗。','她還是打了，也贏了，贏得並不開心。她讓玩家陪在旁邊。']]}]}};

// 穿越：開局、武器、說出來歷、回家
const WP={gun:['獵槍','帶 6 發子彈。打鬥時可以開槍，必定成功；槍聲可能把麻煩引來。子彈也能拿去換東西。'],axe:['消防斧','打鬥一直有加成，到站時有機會多拆到零件。近身打輸了會傷得比較重。'],bow:['十字弩','安靜，適合摸黑行動。每天多打到一點食物。正面打鬥的加成最小。']};
const TELL={
mechanic:'方茉聽完，繞著車走了一圈，蹲下來看輪胎的出廠日期。「……這個年份，工廠早就停了。」她站起來，聲音有點抖，「所以這台車沒騙我。那我信你。」',
doctor:'許靜言量了你的體溫，又看了你的瞳孔。「沒有發燒。」她想了很久，「你身上的疫苗疤痕是新的。這裡沒有人有新的疤。」她把你的手放回去，沒有馬上放開。',
hunter:'「難怪。」艾琳說，「你走路很吵，像沒有被追過的人。」她想了想，「你那邊的人，都可以走得這麼吵嗎？真好。」',
soldier:'秦嵐沉默了三分鐘，然後問：「你那邊，撤離過嗎？」你說沒有，大家都還在。她點點頭，把臉轉向窗外，很久才說：「……那就好。」',
radio:'「那邊的電台，現在在放什麼歌？」林聽雨問。你想了想，哼了幾句，走音走得很厲害。她閉著眼睛聽完，說這是她今年聽過最好的一首。',
trucker:'高敏大笑，笑到一半發現你沒有笑。「你認真的？」她灌了一口水，「那邊的路，有塞車嗎？」你說每天都塞。「媽的，」她眼睛亮了，「我好想塞車。」',
inn:'孟婉沒有懷疑，只問你：「那你家裡的人，知道你在哪裡嗎？」你說不出話。她把你拉過去抱著，像在抱一個走丟很久的人。',
smuggler:'「這是我聽過最爛的謊。」莎夏說。過了一會兒，她把你車上那張便利商店的發票翻來覆去看了十分鐘。「日期是上個月，」她的聲音變小了，「……你是真的啊。」',
botanist:'顧青禾慢慢眨了眨眼。「那邊的土，是黑色的嗎？」你說公園裡就是，下過雨還有蚯蚓。她很認真地把這句話抄在苗盆的標籤上。',
raider:'韓緋盯著你，看你什麼時候會先笑出來。你沒有。「所以你本來可以在一個不用搶的地方，」她說，「好好睡覺。」她踢了一下車胎，「你運氣真差。」又小聲補了一句，「我運氣不錯。」'};
const HOMEL={ // 跟你回到原本的世界
mechanic:'方茉在巷口開了一間修車廠。客人都說她報價太低，她說零件不用搶，已經很貴了。',
doctor:'許靜言第一次走進急診室時，站在滿滿的藥櫃前面，站了很久很久。',
hunter:'艾琳不習慣超市的肉沒有腳印。她每個週末拉你去爬山，認得每一條沒有名字的路。',
soldier:'秦嵐把家裡的家事排成輪班表。第一個沒有排班的週日，她睡到了中午。',
radio:'林聽雨在一家小電台主持深夜節目。第一天就收到十七封來信，沒有一封是她自己寫的。',
trucker:'高敏第一次遇到塞車，搖下車窗，跟左右兩邊的司機各聊了四十分鐘。',
inn:'孟婉的小吃店沒有打烊時間表。牆上寫著：「門沒鎖，自己進來。」',
smuggler:'莎夏拿到新的身分證，看著上面的名字看了一整天。她說照片拍得很醜，然後把它放進最裡面的口袋。',
botanist:'顧青禾把第七號種在陽台上。這裡的土很好，牠長得太高，頂到了樓上的晾衣竿。',
raider:'韓緋在拳擊館當教練，學員都怕她。她每天準時回家，因為「準時的人贏」。'};
const STAY={ // 不跟你走的理由
mechanic:'「這邊的車，還有很多台沒人修。」',doctor:'「這裡的病人，還沒有看完。」',hunter:'「我聽得懂這裡的腳印。那邊的，我聽不懂。」',soldier:'「名單上的人還在這裡。我不能走。」',radio:'「要是我不在，晚上八點就沒有聲音了。」',trucker:'「塞車聽起來不錯。可是這條路，總要有人跑。」',inn:'「總會有人路過。他們會餓。」',smuggler:'「那邊的人，應該不好騙吧。」她笑得不太像她。',botanist:'「這裡的土，比較需要我。」',raider:'「那邊沒有我的位子。別一副要哭的樣子。」'};
// 可以開槍的時候：原選項 → [選項, 結果, 效果, 用幾發]
const GUNT={'找出動手腳的人':['對涵洞開一槍','槍聲在涵洞裡響了很久。兩個人丟下東西，頭也不回地跑了。',{f:14,p:2},1],'衝過去':['先打破他們的輪胎，再衝過去','一聲槍響，擋在中間的車歪了下去。你從縫隙擠過去，沒有人追得上來。',{car:-5,grudge:1},1],'開燈，把他們嚇走':['打開車窗，對空開一槍','三個人影連滾帶爬地跑了，還掉了一個背包。',{e:4,rel:3},1],'下車跟他們打':['下車，先開一槍','子彈打在他們腳邊。帶頭的人慢慢放下背包，舉起雙手往後退。',{e:6,p:3},1],'一起打回去':['開槍打他們的引擎','兩發。帶頭的車冒出白煙，後面的車全都停了下來。沒有人想當下一台。',{f:20,p:4,rel:8},2]};
const QUIET=['摸過去偷一點油','先繞著附近查一圈','今晚就摸進去'];

setData([{"k":"mechanic","n":"方茉","a":28,"j":"維修工","bg":"gas","sit":"她把自己反鎖在加油站的維修間，隔著鐵門問你開什麼車。","line":"這台是六輪的？別走，讓我看一眼底盤。","help":"停車過夜時修好一處車損","cost":"看到廢車就想停下來拆零件，常拖慢行程","ch":"嘴快、手巧、受不了別人亂開車。緊張時會一直講車。","sec":"她的師父是被她修好的車載走的，那群人就是掠奪者。","love":"嘴上不饒人，其實很容易害羞。習慣用修車當藉口跟你獨處。","again":"加油站被燒了。她背著工具箱走在路肩，看到你的車，先看輪胎才看你。","part":"把備用零件和修車筆記留給你","look":"紅色短髮、臉上有雀斑，白背心、綠色吊帶工作褲、工具腰帶、半指手套"},{"k":"doctor","n":"許靜言","a":32,"j":"醫生","bg":"ruins","sit":"她在倒塌的醫院裡守著一個快不行的病人，請你等她一小時。","line":"我可以跟你走，但要先陪他到最後。","help":"傷病恢復變快，重傷也有機會救回來","cost":"遇到傷者一定要救，藥用得快","ch":"冷靜、講話簡短，累了也不說。把每個沒救回來的人記在本子上。","sec":"撤離那天她鎖上了隔離病房的門，裡面還有人活著。","love":"很慢才卸下防備。真正放鬆的時候，會摘下眼鏡靠過來。","again":"病人走了，她一個人在路邊挖坑。鏟子是壞的。","part":"留下一包急救用品","look":"黑髮低馬尾、圓框眼鏡，灰色外套、白上衣，斜背紅色急救包，不穿白袍"},{"k":"hunter","n":"艾琳","a":30,"j":"獵人","bg":"road","sit":"她站在路中間攔車，肩上扛著一頭剛獵到的鹿，要用肉換一段路。","line":"載我到下一個水源，這頭鹿分你一半。","help":"每站多帶回食物；裝了機車架可以先去探路","cost":"不喜歡人多，車上滿員時會待在車外過夜","ch":"話少、直接、觀察力強。相信腳印多過相信人。","sec":"她在找失散的姊姊，線索斷在一個掠奪者據點。","love":"不會調情，喜歡就直說。習慣背靠著你睡。","again":"她受了傷，還是自己拔了箭。這次她沒有開條件。","part":"教你認水源，下一站的水比較好找","look":"金色長辮、曬黑的皮膚，棕色皮外套、米色圍巾，背著長弓"},{"k":"soldier","n":"秦嵐","a":34,"j":"前軍官","bg":"storm","sit":"沙塵暴裡有手電筒的光，閃著求救訊號。她護著一箱封死的東西。","line":"箱子的事別問。其他的，我聽你的。","help":"戰鬥更強，守夜時不會被偷襲","cost":"有人在追她，隔幾站就會有追兵","ch":"紀律嚴、反應快，很少笑。會不自覺把大家排進輪班表。","sec":"箱子裡是撤離名單。她負責決定誰能上車，也簽掉了自己家人。","love":"在你面前也習慣先報備。願意把控制權交給你，是她最大的信任。","again":"箱子不見了，她身上多了繃帶。追兵比上次更近。","part":"留給你一把槍和兩個彈匣","look":"齊耳黑短髮，軍綠色野戰外套、黑色背心、軍靴"},{"k":"radio","n":"林聽雨","a":27,"j":"前電台主播","bg":"rain","sit":"收音機裡的聲音越來越清楚，她就在前面那座亮著燈的發射站。","line":"真的有人聽到……我講了兩百多天，你是第一個來的。","help":"提早知道後面兩站會遇到什麼","cost":"每晚要廣播，耗電，也可能引來別人","ch":"溫柔、愛聊天，怕安靜。會替每個人點一首歌。","sec":"她早就知道沒有人會回應，節目裡的聽眾來信都是自己寫的。","love":"會先用聲音靠近你。關燈以後話反而變少。","again":"節目停播三天了。你在路上找到她，她嗓子啞了，抱著一箱錄音帶。","part":"之後偶爾能從收音機聽到她替你報路況","look":"棕色及肩捲髮，黃色針織外套、深色高領，脖子上掛著白色耳罩耳機"},{"k":"trucker","n":"高敏","a":36,"j":"貨車司機","bg":"road","sit":"她的貨車翻在路邊，人坐在車頂喝酒，說油箱還有半桶，看你要不要。","line":"車死了，我還沒。你那個換檔聲我聽了就難受，讓開。","help":"油耗少 15%，被追趕時更容易甩掉","cost":"會跟你搶方向盤；有酒就喝","ch":"豪爽、重義氣、大嗓門。開了十八年車，沒有丟過一件貨。","sec":"車上最後一批貨是疫苗，她遲到了一天。","love":"主動、愛逗你，被認真對待時反而會慌。","again":"她搭上別人的車，又跟人家打了一架下車，正豎著拇指等你。","part":"把半桶油送給你","look":"深色皮膚、高馬尾、紅色圓點頭巾，無袖牛仔背心、手臂結實"},{"k":"inn","n":"孟婉","a":38,"j":"旅館老闆娘","bg":"camp","sit":"林子邊有一鍋熱湯，她替每個路過的人留一碗，自己的那碗總是最少。","line":"先坐下來吃，吃飽再決定要不要相信我。","help":"食物消耗少三成，全車心情變好","cost":"心軟，會把食物分給陌生人","ch":"溫暖、會照顧人，記得每個人的口味。生氣時不說話，只是把碗放得很重。","sec":"她的旅館收留過一群客人，其中一個半夜開了門，讓掠奪者進來。","love":"成熟、體貼，會把你照顧得離不開她。希望有一次換你照顧她。","again":"鍋子還在，湯是空的。她把最後一份給了別人，自己餓了兩天。","part":"替你準備三天份的食物","look":"深棕色長捲髮垂在一側肩上，紅褐色襯衫、米色圍裙、深棕長裙"},{"k":"smuggler","n":"莎夏","a":29,"j":"黑市商人","bg":"gas","sit":"她把加油站的油全買下來了，正坐在油桶上數瓶蓋，價錢隨她開。","line":"油我有，路我熟。你缺的是一個會說謊的人。","help":"交易價格更好，能買到少見的零件","cost":"到處欠債，債主會找上門；她說的話要打折聽","ch":"聰明、圓滑、愛試探人。從不承認自己做了好事。","sec":"她賺的錢都拿去買一個地方的入境名額，名額只有一個。","love":"擅長調情，卻把真心當成弱點。真的動心時會先躲你。","again":"她被債主扣在路邊當人質，看到你還能笑著打招呼。","part":"給你一張標了油庫的地圖","look":"淡金色長直髮，深藍綠色長風衣、黑色長靴、半指手套"},{"k":"botanist","n":"顧青禾","a":31,"j":"植物學者","bg":"camp","sit":"她在溪邊搭了小溫室，問你車上能不能放得下十二盆苗。","line":"人可以不載，苗請你一定要載走。","help":"每天多得到一些水和蔬菜","cost":"苗箱佔 60 kg，天氣差時會枯","ch":"安靜、有耐心、有點天然呆。替每一盆苗取名字，記得比人名還清楚。","sec":"其中一盆是能在污染土裡長的麥子，有人願意為它殺人。","love":"反應慢半拍，明白之後非常認真。會想一直黏著你。","again":"溫室被踩爛了，她懷裡只剩一盆，還是先問你有沒有喝水。","part":"送你一盆小番茄","look":"黑髮馬尾、夾著一片綠葉，淺綠襯衫、雨靴，斜背裝著幼苗的帆布包"},{"k":"raider","n":"韓緋","a":33,"j":"前掠奪者頭目","bg":"ruins","sit":"她被自己的手下綁在路燈上，叫你別多管閒事，血已經流到鞋子裡。","line":"解開我，你會後悔。不解開，你晚上會睡不著。","help":"多數掠奪者會讓路，威嚇更容易成功","cost":"聚落不歡迎她，其他同行者也會提防","ch":"驕傲、狠、講信用。說出口的話一定做到，包括威脅。","sec":"手下背叛她，是因為她下令不准再搶有孩子的車。","love":"好勝，什麼都想贏你。只有在沒人看見時才肯示弱。","again":"她自己掙脫了，正一個人追殺背叛她的人，問你要不要讓路。","part":"告訴你一條沒有人設卡的小路","look":"暗紅色長髮、眼神銳利，黑色鉚釘皮衣、暗紅圍巾、膝蓋破洞的黑褲"}],LOVE);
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
})();
