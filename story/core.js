/* 末日房車・劇情面板引擎。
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
if(typeof module!='undefined')module.exports={audit,view,line,bond,person,evInfo,FIN,ART,paintPart,setData,fresh,enc,dec,opts,parts,read,preview,turn,check,seats:s=>{G=s;return seats()},most:s=>{G=s;return most()},front:s=>{G=s;return front()},ready:(s,i)=>{G=s;return ready(i)},CAPOF:(s,k)=>{G=s;return cap(k)},NM,PK,PLC,WPN,SL,DST};
