const TER={road:['公路',26],ruins:['廢墟',20],gas:['加油站',19],camp:['營地',17],rain:['雨夜',10],storm:['沙塵暴',8]};
const YD={road:{f:9,w:2,e:2,p:2},ruins:{f:8,w:3,e:5,p:4},gas:{f:26,w:3,e:3,p:3},rain:{f:5,w:9,e:2,p:1},camp:{f:0,w:9,e:6,p:1},storm:{f:5,w:1,e:1,p:2}};
const NM={f:'油',w:'水',e:'食物',p:'零件',m:'藥',hp:'體力',car:'車況',ammo:'子彈'};
const PART={roof:[['空',0,0],['太陽能板',60,5,'安靜的夜晚，感情增加得更快'],['瞭望台',90,8,'多睡一人，也多一個能獨處的地方；半夜較不怕被偷襲']],front:[['原廠保險桿',0,0],['鋼樑撞角',120,6,'衝卡和打鬥更容易成功']],body:[['原廠鐵皮',0,0],['焊接鋼板',300,10,'車子受損減半，很重很耗油']],tire:[['公路胎',0,0],['越野胎',80,5,'涉水、逃跑更容易，稍微耗油']],rear:[['空',0,0],['副油箱',90,5,'多裝 60 L 油'],['機車架',150,6,'先派人探路，看得到前面會遇到什麼'],['備胎',40,3,'路上不怕爆胎']]};
const SLOT={roof:'車頂',front:'車頭',body:'車身',tire:'輪胎',rear:'車尾'},DEST={city:'還亮著燈的城市',haven:'郊區的世外桃源',drive:'一直開'};
const STG=[[80,'戀人'],[60,'曖昧'],[40,'信任'],[20,'熟悉'],[-99,'陌生']];
let G,C,P;
const T_={y:.56,ev:.5,heal:1,bd:14,dmg:1.5,chap:.5};
const setChars=a=>{C=a;P={};a.forEach(c=>P[c.k]=c)};
const rnd=()=>{G.r=(G.r+0x6D2B79F5)|0;let t=Math.imul(G.r^G.r>>>15,1|G.r);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)],ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const wpick=o=>{let s=0;for(const k in o)s+=o[k];let x=rnd()*s;for(const k in o)if((x-=o[k])<=0)return k;return Object.keys(o)[0]};
const has=k=>G.crew.includes(k),n=()=>G.crew.length+1,stage=k=>STG.find(s=>G.rel[k]>=s[0])[1],seats=()=>G.S.roof==2?4:3,love=k=>G.rel[k]>=LOVE[k].th;
const cost=()=>G.stop>=3;
const arcOf=k=>(G.arc=G.arc||{})[k]||{p:0},done=k=>arcOf(k).p==2;
const caps=()=>({f:80+(G.S.rear==1?60:0),w:40+G.tank*20,e:45+G.tank*10,p:99,m:20,hp:100,car:100,ammo:12});
const weight=()=>{let w=G.tank*40;for(const k in PART)w+=PART[k][G.S[k]][1];return w+(has('botanist')&&!done('botanist')?60:0)};
const burn=()=>(16+weight()*.012+G.S.tire)*(has('trucker')?.85:1)/100;
const chapter=()=>G.stop<8?1:G.stop<15?2:3;
function newGame(o){G={v:1,r:o.seed||Date.now()|0,name:o.name||'',look:o.look||'',job:o.job||'',n:0,ack:0,dest:'city',stop:0,end:20,day:1,km:0,f:70,w:16,e:16,p:4,m:2,hp:100,car:100,tank:0,S:{roof:0,front:0,body:0,tire:0,rear:0},own:{},crew:[],rel:{},met:{},sec:{},first:{},q:[],used:{},t:'road',ph:'route',focus:'',safe:0,grudge:0,gun:0,saved:0,moved:0,seen:[],wild:false,hist:[]};
 Object.assign(G,{wp:[],ammo:0,told:{},iso:1,un:1,ph:'open',t:'tunnel'});ACT.open(1);return G}
const load=g=>{G=g;G.wp=G.wp||[];G.told=G.told||{};G.ammo=G.ammo||0;return G};
const wp=k=>G.wp.includes(k),place=()=>G.t=='tunnel'?'隧道口':TER[G.t][0];
function scene(title,text,ch,x){G.sc=Object.assign({title,text,ch:ch.map(c=>({t:c[0],a:c[1],s:c[2]||'',d:!!c[3]}))},x||{})}
let EV=0;
function eff(e,A,B){const o=[],cp=caps();for(const k in e){let v=e[k];
 if(k=='day'){for(let i=0;i<v;i++)eat();o.push(`多花 ${v} 天`)}
 else if(k=='rel'){if(G.crew.length){G.crew.forEach(c=>addRel(c,v));o.push(`全車好感 ${v>0?'+':'−'}${Math.abs(v)}`)}}
 else if(k=='relA'||k=='relB'){const c=k=='relA'?A:B;if(c){addRel(c,v);o.push(`${P[c].n}好感 ${v>0?'+':'−'}${Math.abs(v)}`)}}
 else if(k=='safe'){G.safe=2;o.push('接下來兩段路較安全')}else if(k=='gone');else if(k=='nopass')G.nopass=1;else if(k=='grudge')G.grudge=1;else if(k=='gun'){const h=wp('gun');if(h||G.wp.length<2){if(!h)G.wp.push('gun');G.ammo=Math.min(12,G.ammo+6);o.push(h?'子彈 +6':'得到獵槍，子彈 +6')}else{G.gun=1;o.push('打鬥更有把握')}}else if(k=='tease')G.tease=1;
 else{if(EV){if(v>0&&'fwe'.includes(k))v*=T_.ev;if(v<0&&(k=='hp'||k=='car'))v*=T_.dmg}if(k=='car'&&v<0&&G.S.body)v=v/2;if(k=='hp'&&v<0&&has('soldier'))v=v*.7;v=Math.round(v);const b=G[k];G[k]=Math.max(k=='hp'||k=='car'?-99:0,Math.min(cp[k],b+v));const d=Math.round(G[k]-b);if(d)o.push(`${NM[k]} ${d>0?'+':'−'}${Math.abs(d)}`)}}return o.join('　')}
function addRel(k,v){if(v>0&&has('raider')&&k!='raider'&&cost()&&!done('raider'))v*=.85;if(v>0&&k=='hunter'&&cost()&&!done('hunter')&&G.crew.length>=seats())v*=.8;G.rel[k]=Math.max(0,Math.min(100,(G.rel[k]||0)+v))}
function eat(){G.day++;const m=n();G.w-=m-(has('botanist')?1.4:0);G.e-=m*(has('inn')?.7:1)-(has('botanist')?.8:0);const cp=caps();G.w=Math.min(cp.w,G.w);G.e=Math.min(cp.e,G.e);if(G.w<0){G.hp+=G.w*7;G.w=0;G.thirst=1}if(G.e<0){G.hp+=G.e*4;G.e=0;G.hungry=1}if(G.w>0&&G.e>0)G.hp=Math.min(100,G.hp+T_.heal*(has('doctor')?2:1))}
function work(k,mult){const m=n(),cnt={},b={f:G.f,w:G.w,e:G.e,p:G.p},cp=caps();for(let i=0;i<m;i++){const v={f:G.f<70?2.2:G.f<cp.f-15?.8:0,w:G.w<m*4?6:G.w<m*7?3:.4,e:G.e<m*4?6:G.e<m*7?3:.4,p:G.car<60&&G.p<4?5:G.p<4?2.6:1.6};let x=i==0&&G.focus?G.focus:'fwep'.split('').sort((a,b)=>YD[k][b]*v[b]*.5**(cnt[b]||0)-YD[k][a]*v[a]*.5**(cnt[a]||0))[0];let g=YD[k][x]*mult*.5**(cnt[x]||0)*T_.y*(.6+rnd()*.8);if(G.S.rear==2)g*=1.1;cnt[x]=(cnt[x]||0)+1;G[x]=Math.min(cp[x],G[x]+g)}
 if(wp('bow'))G.e=Math.min(cp.e,G.e+.4);if(has('hunter'))G.e=Math.min(cp.e,G.e+1.5);if(k=='ruins'&&rnd()<.3)G.m++;return Object.keys(b).map(x=>[x,Math.round(G[x]-b[x])]).filter(x=>x[1]>0).map(x=>NM[x[0]]+' +'+x[1]).join('　')||'沒有找到什麼'}
const MOD={fight:()=>(has('soldier')?.2:0)+(has('raider')?.15:0)+(has('hunter')?.1:0)+(G.S.front?.1:0)+(G.gun?.1:0)+(wp('axe')?.12:0)+(wp('bow')?.05:0)+(wp('gun')&&G.ammo?.05:0),talk:()=>(has('smuggler')?.12:0)+(has('inn')?.1:0)+(has('raider')?.05:0),fix:()=>has('mechanic')?.2:0,tire:()=>(G.S.tire?.25:0)+(has('trucker')?.1:0)};
const prob=o=>o[2]==null?1:Math.min(.95,o[2]+(MOD[o[1]]?MOD[o[1]]():0)+(wp('bow')&&QUIET.includes(o[0])?.2:0)+(G.raid&&G.S.roof==2?.12:0)+(G.raid&&has('soldier')?.1:0));
const fill=(t,a,b)=>t.replace(/\{a\}/g,a?P[a].n:'').replace(/\{b\}/g,b?P[b].n:'');
function evScene(title,text,opts,A,B,raid){G.raid=raid?1:0;if(wp('gun'))opts=opts.flatMap(o=>{const g=GUNT[o[0]];return g&&G.ammo>=g[3]?[o,[g[0],'gun',null,g[1],{...g[2],ammo:-g[3]}]]:[o]});G.opts=opts;G.ab=[A,B];scene(title,fill(text,A,B),opts.map((o,i)=>{const p=prob(o),lock=o[7]=='crew'&&!G.crew.length;return[fill(o[0],A,B),['opt',i],lock?'車上沒有別人':o[1]=='gun'?`用掉 ${-o[4].ammo} 發，剩 ${G.ammo+o[4].ammo} 發。一定成功，但聲音很大`:o[2]==null?'':`成功率 ${Math.round(p*100)}%`,lock]}),{ev:1})}
// ---- 選路
function routes(){G.wild=false;const main=mainAt(G.stop+1),r=[],tw={};for(const k in TER)tw[k]=TER[k][1]*(C.some(c=>c.bg==k&&!G.met[c.k])?1.3:1);
 const T=[];while(T.length<3){const k=wpick(tw);if(!T.includes(k)||rnd()<.15)T.push(k)}
 T.forEach((k,i)=>{const days=i==0?2:i==1?3:ri(2,3),hard=G.stop>=20?1+(G.stop-19)*.03:1;const pool=LOC[k].map((_,j)=>j).filter(j=>!G.used[k+j]);if(!pool.length)LOC[k].forEach((_,j)=>{delete G.used[k+j];pool.push(j)});
 r.push({k,days,km:Math.round(days*ri(55,85)*hard),ev:pick(pool),meet:G.stop==0?1:G.stop+1>=G.end-1?0:rnd()<(main?.4:.8)?1:0})});G.rt=r;
 const see=G.S.rear==2,rad=has('radio');scene(G.stop?`離開第 ${G.stop} 站，往哪裡走？`:'第一段路，往哪裡走？',(main?'前面有一段繞不開的路。不管走哪條，都會經過同一個地方。\n':'')+'近路快到，遠路在野外多待一晚，也能多找一天東西。',r.map((x,i)=>{const u=x.km*burn();return[`${TER[x.k][0]}　${x.days} 天`,['leg',i],`${x.km} km，用油約 ${Math.round(u)} L${u>G.f?'（不夠，會拋錨）':''}${see&&!main?`。探路：${LOC[x.k][x.ev][0]}`:''}${rad||see?(x.meet?'。有人的動靜':'。沒有人的動靜'):''}`]}),{route:1})}
const mainAt=s=>s==3?'car':s==5?'block':s==8?'fork':s==10?'clue1':s==13?'owner':s==15?'clue2':s==12?null:(G.end<900?s==G.end-3:s==17)?'chase':G.end<900&&s==G.end-1?'eve':s==G.end?'end':G.end>900&&s>=20&&s%5==0?'mile':null;
const ACT={
open(k,w){
 if(k==1)scene('隧道',`週五晚上，你開著二手露營車往山上走，打算在營地睡一個週末。\n隧道比平常長。收音機只剩下雜音，後照鏡裡的車燈一盞一盞不見了。\n出來的時候，天是亮的。\n路上一台車也沒有。柏油路裂開，縫裡長出草。導航顯示：找不到道路。`,[['下車看看',['open',2]]]);
 else if(k==2)scene('你帶了什麼','你回頭。隧道裡面塌了，像是塌了很多年。\n路邊停著一台公車，車窗上貼著褪色的公告：全面撤離。日期是三年前。可是你記得，三年前什麼事也沒有發生。\n你打開後車廂。露營的東西都在，還有一樣你現在很慶幸有帶的。',Object.keys(WP).map(w=>[WP[w][0],['open',3,w],WP[w][1]]));
 else if(k==3){G.wp=[w];if(w=='gun')G.ammo=6;scene('收音機',`你把${WP[w][0]}掛在車內的牆上，轉動收音機。雜音裡有兩個聲音輪流出現。\n「……南門每天日出開放。有電，有醫院。請依序排隊……」\n「……水是甜的，地還能種。來的人，請帶種子……」\n你不認識這個世界的任何一條路。總得先選一個方向，以後還能改道。`,[['去還亮著燈的城市',['open',4,'city'],'有電、有醫院、有圍牆'],['去郊區的世外桃源',['open',4,'haven'],'有水源、有田，沒有人搶'],['哪裡都不去，一直開',['open',4,'drive'],'車就是家，看能開多遠']])}
 else{G.dest=w;G.end=w=='drive'?999:20;G.ph='route';G.t='road';routes()}
},
noise(){evScene('槍聲引來的人','後照鏡裡多了兩台機車。他們聽見了上次的槍聲，知道這附近有人帶著好東西。',[['甩掉他們','tire',.6,'你鑽進一條窄路，機車的聲音越來越遠。',{f:-3},'他們追了很久，還在你的車門上留下幾個洞。',{car:-10,f:-4}],['丟一箱補給給他們','',null,'他們停下來搶箱子，沒有再追。',{e:-4,w:-3}]])},
find(){const l=G.wp.length>1?[]:Object.keys(WP).filter(k=>!wp(k));scene('一間上鎖的獵具行','鐵門被車撞歪了一半，剛好夠你側身進去。架上幾乎空了，櫃台後面還剩下幾樣東西。車內的牆上只掛得下兩把。',[...l.map(k=>[`拿走${WP[k][0]}`,['take',k],k=='gun'?'只剩 4 發子彈':WP[k][1]]),...(wp('gun')?[['只拿子彈',['take','ammo'],'子彈 +5']]:[]),['把架子拆了當零件',['take','p'],'零件 +5']])},
take(k){let t='你把架子一根一根拆下來，手上都是灰。',e={p:5};if(k=='ammo'){t='抽屜最裡面有一個沒拆過的紙盒。';e={ammo:5}}else if(WP[k]){G.wp.push(k);t=`你把${WP[k][0]}掛到牆上，和原本那把並排。`;e=k=='gun'?{ammo:4}:{}}scene('一間上鎖的獵具行',t,[['繼續',['cont']]],{note:eff(e)})},
tell(k){G.told[k]=1;G.nt.c=1;G.nt.f=1;addRel(k,10);G.nt.note=`${P[k].n}好感 +10　她知道你從哪裡來了`;G.nt.last=TELL[k];ACT.with(k);G.sc.ai=`夜晚，${place()}。玩家第一次告訴${P[k].n}自己的祕密：來自另一個沒有末日的世界，開車穿過一條隧道就到了這裡。她的反應（照這個演）：${TELL[k].replace(/\n/g,'')}`;G.sc.told=1},
rumor(){scene('隧道又出現了','路邊有人在烤火，講昨晚看到的怪事。\n「山壁上多了一條隧道。我白天才走過那裡，明明沒有。」他把手靠近火，「裡面有光，還有很多車子的聲音。好多好多車。」\n沒有人相信他。只有你，手裡的杯子停在半空中。',[['問清楚位置，記在地圖上',['mark',1]],['當作沒聽見',['mark',0]]],{note:'隧道會換地方。到了終點之前，你可以去找它。'})},
mark(y){G.tun=y?1:2;scene('隧道又出現了',y?'你把位置寫在紀錄本最後一頁，然後合起來。還不用現在決定。':'你把水喝完，說該上路了。可是整個晚上，你都記得那個位置。',[['繼續',['cont']]])},
tunnel(){G.t='tunnel';const kn=G.crew.filter(k=>G.told[k]),no=G.crew.filter(k=>!G.told[k]),lv=kn.filter(k=>G.rel[k]>=80),ch=[];if(lv.length>1&&G.open)ch.push(['帶她們一起回去',['askgo','all']]);kn.forEach(k=>{if(!(G.stay||{})[k])ch.push([`問${P[k].n}要不要一起走`,['askgo',k],stage(k)])});ch.push([G.crew.length?'自己開進去，回家':'開進去，回家',['fin','home']],['留下來',['nohome'],'隧道不會再出現']);
 scene('回去的隧道',`它真的在那裡。洞口有霧，霧裡有光，很遠的地方傳來一整排車子塞住的喇叭聲。\n收音機忽然清楚了。有人在報週五晚上的路況。`,ch,{big:1,note:no.length?`${no.map(k=>P[k].n).join('、')}還不知道你從哪裡來，現在開口已經太遲了。`:''})},
askgo(k){if(k=='all'){G.gone=G.crew.filter(x=>G.told[x]&&G.rel[x]>=80);ACT.fin('home');return}if(G.rel[k]>=80){scene(`問${P[k].n}`,`你說完了。${P[k].n}看著那片光，很久沒有說話。\n然後她繞到副駕駛座，拉開門，坐了進去。「我沒看過塞車。你最好說話算話。」`.replace('我沒看過塞車。',k=='trucker'?'我要塞車塞一整天。':''),[['開進去',['homew',k]],['再想一下',['tunnel']]],{who:k,big:1,ai:`隧道口，另一頭是玩家原本的世界。玩家問${P[k].n}要不要一起走，她答應了，坐進副駕駛座。演出她做決定的這一刻，還沒有開進隧道。`});return}
 (G.stay=G.stay||{})[k]=1;scene(`問${P[k].n}`,`${P[k].n}搖搖頭，替你把衣領拉好。\n${STAY[k]}`,[['回到隧道前',['tunnel']]],{who:k,big:1,ai:`隧道口，另一頭是玩家原本的世界。玩家問${P[k].n}要不要一起走，她決定留在這個世界：${STAY[k]}`})},
homew(k){G.gone=[k];ACT.fin('home')},
nohome(){G.tun=3;scene('你沒有進去','你站在洞口聽了很久，直到分得出每一種喇叭聲。然後霧散了，山壁又只是山壁。\n'+(G.crew.length?'你回到車上，沒有人問你為什麼。她們只是讓出了駕駛座。':'你回到車上，把收音機轉回雜音。'),[['回到路上',['end2']]],{big:1})},
end2(){if(G.end>900)ACT.mile();else ACT.end()},
arc(k,p){const e=ARC[k].a[p-1];G.lastArc=G.stop;evScene(e.t,e.x,e.o,k);G.sc.who=k;G.sc.arc=[k,p]},
route(){G.dl=0;routes()},
cont(){G.dl=0;if(dead())return;if(G.q.length){const q=G.q.shift();ACT[q[0]](...q.slice(1));return}flow()},
leg(i){const x=G.rt[i],need=x.km*burn();G.L=x;G.t=x.k=='gas'?'road':x.k=='camp'?'road':x.k;G.dest_t=x.k;G.ni=0;G.evn=ri(0,x.days-1);G.km+=x.km;if(G.safe)G.safe--;G.note='';
 if(cost()&&has('mechanic')&&!done('mechanic')&&rnd()<.15)G.q.push(['small','方茉又停車了','路邊有一台報廢的車，方茉已經拿著扳手下去了。等她心滿意足地回來，天都黑了。',{p:4,day:1}]);
 if(cost()&&has('inn')&&!done('inn')&&rnd()<.18&&G.e>8)G.q.push(['small','孟婉的湯','路邊有個帶著孩子的老人。你還沒開口，孟婉已經把鍋子端下車了。',{e:-3,rel:2}]);
 if(cost()&&has('smuggler')&&!done('smuggler')&&rnd()<.12)G.q.push(['small','莎夏的舊帳','一台機車追上來敲車窗，跟莎夏要一筆三年前的帳。她笑著說記錯人了，最後還是付了油。',{f:-8}]);
 if(cost()&&has('trucker')&&!done('trucker')&&rnd()<.15&&G.e>6)G.q.push(['small','高敏換了一瓶酒','高敏拿著一瓶酒回來，心情很好。補給箱裡少了兩個罐頭。',{e:-2}]);
 if(cost()&&has('soldier')&&!done('soldier')&&G.stop%5==4)G.q.push(['tail']);
 if(G.noise){G.noise=0;if(rnd()<.4)G.q.push(['noise'])}
 if(has('mechanic'))G.car=Math.min(100,G.car+8);
 if(G.f<need){G.f=0;const t=eff({hp:-T_.bd,day:1});G.f=14;G.ph='drive';scene('沒油了','引擎抖了兩下，停在兩個站的正中間。你提著空桶走了大半天，才找到夠開到下一個地方的油。',[['繼續',['cont']]],{note:t});return}
 G.f-=need;G.ph='drive';ACT.cont()},
small(t,x,e){scene(t,x,[['繼續',['cont']]],{note:eff(e)})},
tail(){evScene('後面有車','後照鏡裡有一台深色的車，已經跟了二十公里。秦嵐看了一眼：「是來找我的。」',[['甩掉它','tire',.6,'你連轉三個彎，再抬頭時，後面只剩灰塵。',{f:-4,rel:2},'它咬得很緊，擦撞了兩次才放棄。',{car:-12,f:-4}],['停車，讓秦嵐處理','fight',.6,'她走過去，說了一句話。那台車掉頭走了。',{f:6},'對方先動了手。',{hp:-10}]])},
opt(i){const o=G.opts[i],[A,B]=G.ab,ok=rnd()<prob(o),t=ok?o[3]:o[5],e_=ok?o[4]:o[6];let e=e_;G.tease=0;const ng=!!G.sc.night,ar=G.sc.arc;let fr='';if(ar){const [k,p]=ar;(G.arc=G.arc||{})[k]={p,at:G.stop,pre:arcOf(k).s||'',s:(arcOf(k).s||'')+(ok?o[8]:o[9])};G.sec[k]=1;if(p==2)fr='\n'+ARC[k].free}G.dl=0;if(o[1]=='gun')G.noise=1;else if(!ok&&o[1]=='fight'&&wp('axe')&&e.hp<0)e={...e,hp:Math.round(e.hp*1.3)};EV=1;const nt=eff(e,A,B);EV=0;if(e.hp<0&&has('doctor')&&!done('doctor')&&G.m>0&&cost()&&rnd()<.5){G.m--;G.hp=Math.min(100,G.hp+8)}
 const ch=[['繼續',['cont']]];if(G.tease&&G.crew.length){const w=A&&has(A)?[A]:G.crew.slice().sort((a,b)=>G.rel[b]-G.rel[a]).slice(0,3);w.forEach(k=>{if(love(k))ch.unshift([`和${P[k].n}多待一會兒`,['place',k],ng?'今晚不會有人打擾':'不急著上路'])});G.dl=ng?0:1}
 scene(G.sc.title,fill(t,A,B),ch,{note:nt+fr,arc:ar,night:ng,ev:1,who:G.sc.who,ai:(ar?G.sc.text.replace(/\n/g,'')+'\n':'')+G.sc.title+'：玩家選「'+fill(o[0],A,B)+'」，'+(o[2]==null?'':ok?'成功。':'失敗。')+fill(t,A,B)})},
// ---- 夜晚
quiet(){G.nt={};const pl=G.wild?'野外':place();const ch=G.crew.map(k=>[`陪${P[k].n}`,['with',k],stage(k)+(love(k)?'，她在等你':'')]);
 const pr=G.crew.filter(k=>G.rel[k]>=80);if(pr.length>1&&G.open)ch.push(['和她們一起',['trio']]);
 if(!G.wild&&(G.t=='gas'||G.t=='camp'||G.stop==8))ch.push(['跟附近的人換東西',['trade',3]]);
 if(!G.crew.length)ch.push(['開著收音機坐一會兒',['alone']]);ch.push(['早點睡，直接到天亮',['sleep'],'體力 +4']);
 const lack=(G.thirst?'水喝完了，每個人的嘴唇都裂了。':'')+(G.hungry?'食物吃完了，大家的話都變少了。':'');G.thirst=G.hungry=0;const eve=G.q0eve;scene(`第 ${G.day} 天夜晚，${pl}`,(G.dayText||'')+(lack?lack+'\n':'')+(eve?'遠處看得到燈火，明天就到了。今晚每個人都還醒著，都像有話要說。你只陪得了一位。':G.crew.length?'今晚很安靜，不會有人來。車門鎖好了，時間都是你們的。':'今晚很安靜。車裡只有你翻身的聲音。'),ch,{night:1})},
alone(){scene('只有音樂','收音機裡有人放了一首老歌。你跟著哼了兩句，發現自己還記得歌詞。',[['睡覺',['sleep']]],{night:1})},
sleep(){G.hp=Math.min(100,G.hp+4);ACT.dawn('')},
with(k){G.nt.k=k;const c=P[k],r=G.rel[k],L=LOVE[k],ch=[];if(!G.nt.c)ch.push(['聊聊天',['chat',k]]);if(!G.nt.f)ch.push(['靠近她',['flirt',k],r<L.th-14?'她可能會躲開':'']);if(G.iso&&!G.told[k]&&!G.nt.c&&r>=45)ch.push(['告訴她你從哪裡來',['tell',k],'你一直沒說的事']);if(!G.nt.l)ch.push(['留下來過夜',['place',k],r<L.th?'她還沒有準備好':G.first[k]?'':'第一次',r<L.th]);
 ch.push([G.nt.c||G.nt.f||G.nt.l?'天亮了':'先不打擾她',G.nt.c||G.nt.f||G.nt.l?['dawn','']:['quiet']]);
 const t=G.nt.last||(r<20?`${c.n}往旁邊挪了一點，讓出半個位置。你們還不太知道要聊什麼。`:r<40?`${c.n}看到是你，把手上的事放下了。`:r<60?`${c.n}沒有抬頭，只是把毯子掀開一角。`:r<80?`你一坐下，${c.n}的膝蓋就靠了過來，沒有再移開。`:`${c.n}直接靠進你懷裡，像是等了一整天。`);
 scene(`和${c.n}`,t,ch,{night:1,who:k,note:G.nt.note||'',ai:`夜晚，${G.wild?'野外':place()}。玩家陪著${c.n}（${stage(k)}）。${t}`})},
chat(k){G.nt.c=1;const b=G.S.roof==1?2:0;addRel(k,7+b);G.nt.note=`${P[k].n}好感 +${7+b}`;const TK=['她問你末日之前最常吃哪一家的早餐，然後跟你爭了十分鐘蛋餅該不該加起司。','她說她一直記不住你的生日。你說了，她把日期寫在手背上。','你們玩了一個遊戲：輪流說一件再也做不到的小事。沒有人喊停。','她教你一件她很會的事，抓著你的手示範了三次。其實第一次你就會了。','她說起今天路上看到的一隻狗。說完停了一下：「我是不是很無聊？」你說不會。','你們沒說什麼話，只是一起看著窗外。她先打了哈欠，傳染給你。'];
 G.nt.last=pick(TK);ACT.with(k)},
flirt(k){G.nt.f=1;const L=LOVE[k],ok=G.rel[k]>=L.th-14||rnd()<.5;if(ok){addRel(k,6);G.nt.note=`${P[k].n}好感 +6`;G.nt.last=L.flirt}else{addRel(k,-3);G.nt.note=`${P[k].n}好感 −3`;G.nt.last=`${P[k].n}往後退了一點，笑著把話題換掉。現在還太早。`}ACT.with(k)},
place(k){G.nt=G.nt||{};G.nt.k=k;const o=[['床上，拉上簾子','車裡的床'],['駕駛座','駕駛座']];if(G.S.roof==2)o.push(['瞭望台','瞭望台']);else if(G.t!='rain'&&G.t!='storm')o.push(['車頂，看得到星星','車頂']);if(!G.wild&&G.t=='camp')o.push(['溪邊','溪邊'],['營火旁','營火旁']);if(!G.wild&&G.t=='gas')o.push(['維修間','加油站的維修間']);if(!G.wild&&G.t=='ruins')o.push(['還有床的空房間','廢墟裡的空房間']);if(G.t=='rain')o.push(['車外，淋著雨','雨裡']);
 scene(`和${P[k].n}去哪裡？`,G.crew.length>1?'車子不大，其他人很識相地翻了個身。':'整台車只有你們兩個人。',o.map(x=>[x[0],['tone',k,x[1]]]).concat([['還是算了',['with',k]]]),{night:1,who:k})},
tone(k,p){scene(p,`${P[k].n}看著你，等你決定。`,[['慢慢來',['bed',k,p,'溫柔、慢慢來']],['熱烈一點',['bed',k,p,'熱烈、直接']],['讓她主導',['bed',k,p,'由她主導']]],{night:1,who:k})},
bed(k,p,tn){const f=!G.first[k],L=LOVE[k];G.first[k]=(G.first[k]||0)+1;G.nt.l=1;const v=f?12:6;addRel(k,v);G.hp=Math.min(100,G.hp+5);let j='';const o=G.crew.filter(x=>x!=k&&G.rel[x]>=60);if(o.length&&!G.open){const x=o[0];addRel(x,-3);j=`　${P[x].n}好感 −3（吃醋）`;if(o.some(x=>G.rel[x]>=78)&&G.rel[k]>=78&&!G.q.some(q=>q[0]=='tri'))G.q.push(['tri',k,o.find(x=>G.rel[x]>=78)])}
 G.nt.morn=L.morn;scene(p,f?L.first:L.again,[[G.dl?'回到車上':'天亮了',['dawn',k],'想停多久就停多久']],{night:1,who:k,hot:1,note:`${P[k].n}好感 +${v}　體力 +5${j}`,ai:`親密場景，R18。地點：${p}。對象：${P[k].n}，${P[k].a} 歲，${stage(k)}${f?'，兩人的第一次':''}。氣氛：${tn}。開頭（玩家已經看過，不要重複，直接往下接）：${f?L.first:L.again}\n她的習慣：${P[k].love}\n寫法：雙方都願意；照她的個性與習慣寫反應和說話；完整寫出過程，不跳到天亮，不讓外人或襲擊打斷；一次只推進一小段，等玩家回應。玩家在面板按下一步之前，時間與物資都不變。`})},
tri(a,b){scene('要說清楚嗎',`早上，${P[a].n}和${P[b].n}同時看著你，又同時移開眼睛。${P[b].n}先開口：「我們談過了。你也該說點什麼。」`,[['兩個人我都不想放手',['triok',a,b,1],'她們若都是戀人，會一起想辦法'],[`我選${P[a].n}`,['triok',a,b,2]],[`我選${P[b].n}`,['triok',b,a,2]]],{who:b})},
triok(a,b,m){if(m==1){G.open=1;addRel(a,5);addRel(b,5);scene('說清楚了',`${P[a].n}看了${P[b].n}一眼：「我可以。你呢？」${P[b].n}想了想，說床要換大一點的。`,[['繼續',['cont']]],{note:`${P[a].n}、${P[b].n}好感 +5，之後不再吃醋`})}else{addRel(a,10);addRel(b,-12);scene('說清楚了',`${P[b].n}點點頭，說她知道了，然後一整天都坐在離你最遠的位子。`,[['繼續',['cont']]],{note:`${P[a].n}好感 +10　${P[b].n}好感 −12`})}},
trio(){const a=G.crew.filter(k=>G.rel[k]>=80).slice(0,2),N=a.map(k=>P[k].n).join('和');a.forEach(k=>addRel(k,4));G.hp=Math.min(100,G.hp+5);G.nt.morn='三個人擠在一張床上醒來，沒有人記得毯子是什麼時候不見的。';scene('今晚沒有誰要讓誰',`${N}對看了一眼。燈是她們一起關的。`,[['天亮了',['dawn',a[0]],'想停多久就停多久']],{night:1,who:a[0],hot:1,note:`${N}好感 +4　體力 +5`,ai:`親密場景，R18。地點：車裡的床。對象：${N}，都是戀人，三人事先談好，都願意。寫法：兩人的個性、說話與反應要分得清楚；完整寫出過程，不打斷；一次只推進一小段，等玩家回應。玩家在面板按下一步之前，時間與物資都不變。`})},
dawn(k){G.q0eve=0;if(G.dl){G.dl=0;G.nt={};ACT.cont();return}const t=G.nt&&G.nt.morn;if(k&&t){G.nt={};scene(`第 ${G.day} 天，早上`,t,[['上路',['cont']]],{who:k});return}ACT.cont()},
trade(left){const u=wp('gun'),g=has('smuggler')?1.35:1,q=v=>Math.round(v*g),T=[['e',6,'f',q(14)],['f',14,'w',q(8)],['f',14,'e',q(6)],['p',2,'f',q(12)],['w',8,'e',q(6)],['m',1,'e',q(8)],['e',7,'p',q(3)],...(u?[['ammo',1,'f',q(12)],['p',3,'ammo',q(2)]]:[])];G.tr=T;scene('以物易物','有人在地上鋪了一塊布，上面擺著他的東西。他先看你的補給，再看你的臉。',T.map((x,i)=>[`${NM[x[0]]} ${x[1]} 換 ${NM[x[2]]} ${x[3]}`,['swap',i,left],'',left<1||G[x[0]]<x[1]]).concat([['好了，回車上',['quiet']]]),{night:1,note:left<3?`還能換 ${left} 次`:''})},
swap(i,left){const x=G.tr[i];G[x[0]]-=x[1];G[x[2]]=Math.min(caps()[x[2]],G[x[2]]+x[3]);ACT.trade(left-1)},
nightEv(){const m=G.crew.length;let pool=NIGHT.filter(e=>m>=e[1]&&!G.used['n'+e[0]]);if(G.safe||wp('bow')&&!wp('gun')&&rnd()<.3)pool=pool.filter(e=>!['raid','pity','track'].includes(e[0]));if(G.t!='road'&&G.t!='camp')pool=pool.filter(e=>e[0]!='stars');if(!pool.length){NIGHT.forEach(e=>delete G.used['n'+e[0]]);pool=NIGHT.filter(e=>m>=e[1]&&e[0]!='raid')}
 const e=pick(pool);G.used['n'+e[0]]=1;const a=m?pick(G.crew):null,b=m>1?pick(G.crew.filter(x=>x!=a)):null;evScene(`第 ${G.day} 天夜晚：${e[2]}`,(G.dayText||'')+e[3],e[4],a,b,['raid','pity','track'].includes(e[0]));G.sc.night=1;if(a&&/\{a\}/.test(e[3]))G.sc.who=a},
// ---- 相遇
meet(k){const c=P[k],ag=G.met[k]==1,want=WANT[k][['city','haven','drive'].indexOf(G.dest)];G.mk=k;scene(ag?`又遇到${c.n}`:'路上有人',(ag?c.again:`${c.sit}\n「${c.line}」`),[['帶她上車',['join',k],n()-1>=seats()?'車上滿了，要換人':'',G.crew.includes(k)],['幫她一把，各走各的',['help',k],'她會留下謝禮，之後不再出現'],['這次先不帶',['leave',k],ag?'不會再遇到了':'以後可能還會遇到']],{who:k,meet:k,note:`${c.n}，${c.j}，${c.a} 歲\n能幫上：${c.help}\n要承擔：${c.cost}\n${want>0?'想去你要去的地方：':want<0?'不想去你要去的地方：':'去哪裡都行：'}${WHY[k]}`})},
join(k){if(G.crew.length>=seats()){scene('車上睡不下了',`只睡得下 ${seats()} 位。要請誰下車？`,G.crew.map(x=>[`請${P[x].n}下車`,['swapc',x,k],stage(x)]).concat([['算了，不換',['meet',k]]]),{who:k});return}
 const ag=G.met[k]==1,o=WANT[k][['city','haven','drive'].indexOf(G.dest)];G.crew.push(k);G.met[k]=3;G.rel[k]=Math.max(G.rel[k]||0,ag?22:14+o*4);G.seen.push(k);scene('多了一個人',`${P[k].n}把行李丟上車，看了一圈，挑了個靠窗的位置坐下。`,[['繼續',['cont']]],{who:k})},
swapc(x,k){G.crew=G.crew.filter(y=>y!=x);G.met[x]=1;ACT.join(k)},
help(k){const g={mechanic:{p:4},doctor:{m:2},hunter:{w:8},soldier:{gun:1},radio:{safe:1},trucker:{f:25},inn:{e:9},smuggler:{f:20},botanist:{w:4,e:3},raider:{safe:1}}[k];G.met[k]=2;scene('各走各的',`你幫了${P[k].n}一把。臨走前，她${P[k].part}。`,[['繼續',['cont']]],{note:eff(g)})},
leave(k){const ag=G.met[k]==1;G.met[k]=ag?2:1;scene('你把車開走了',ag?`${P[k].n}點點頭，沒有再說什麼。`:`後照鏡裡，${P[k].n}一直站在原地。`,[['繼續',['cont']]])},
kick(k){scene(`要請${P[k].n}下車嗎？`,'下一個有人的地方就到了。說出口就收不回來。',[['請她下車',['kick2',k]],['沒事',['back']]],{who:k,back:G.sc})},
kick2(k){const b=G.sc.back;G.crew=G.crew.filter(x=>x!=k);G.met[k]=1;if(b&&b.route)routes();else ACT.quiet()},
back(){G.sc=G.sc.back},
// ---- 主線
car(){G.opts=0;evScene('一台一樣的車','路邊停著一台和你同款的露營車，車門開著，桌上擺著兩副碗筷。\n駕駛座上有一本里程紀錄，每一站都寫了日期，寫到第 19 站就停了。裡面夾著一張便利商店的發票，是你原本那個世界的店，日期是去年。\n你不是第一個從隧道出來的人。',[['帶走紀錄本','',null,'第一頁寫著：「出了隧道以後，先找水，再找油，最後才找人。但最好有人。」',{rel:2,safe:1}],['搬走能用的東西','',null,'車主保養得很好。你忍不住先把碗筷收進櫃子裡。',{p:6,f:10}],['把車門關上，不動它','',null,'你敲了敲車頂，像在跟同鄉打招呼。',{rel:5}]])},
block(){const h=Math.round(G.f/3),o=[['交出三分之一','',null,'他們數得很仔細，還給你開了一張收據。',{f:-h,w:-Math.round(G.w/3),e:-Math.round(G.e/3)}],['跟他們談','talk',.5,'帶頭的人笑了：「就當交個朋友。」他只拿走一桶油。',{f:-8},'談到一半，他抬手看錶。「時間到。」',{f:-h,e:-Math.round(G.e/3),hp:-6}],['衝過去','fight',.45,'路障飛了起來。後面的人罵著你的車牌。',{car:-10,grudge:1},'車頭卡在鐵架上，硬拖了一百公尺才甩開。',{car:-30,hp:-8,grudge:1}]];if(has('raider'))o.unshift(['讓韓緋出面','',null,'韓緋搖下車窗。設卡的人臉色變了，自己把路障搬開。',{f:10,rel:3}]);evScene('設卡','三台改裝車橫在路上，旗子上畫著一隻沒有眼睛的狗。是掠奪者，有自己的地盤和規矩：過路，留下三分之一。',o)},
fork(){G.q.push(['turn',1],['chap',1]);evScene('大岔路','高架橋斷成兩截，橋下是交換消息的地方。往城市的車隊在排隊，有個從桃源方向走回來的老人，還有一輛車停在正中間，車主說他在這裡停了兩個月。你只來得及找一個人問。',[['問排隊的人','',null,'「一台車收四個人，開車的也算。」他壓低聲音，「多出來的要在外面等，十天才再開一次名單。」',{know:1}],['問老人','',null,'他的鞋底是濕的泥。「水是真的，地也是真的。」他想了想，「就是沒有人。」',{know:1}],['問停在中間的人','',null,'「兩邊都有人回來，」他說，「回來的人都不說話。你要是不想選，路是開不完的。」他把多的油給了你。',{f:15}]])},
turn(free){const o=[];for(const d of ['city','haven','drive'])if(d!=G.dest)o.push([`改去${DEST[d]}`,['go',d,free]]);if(d_ok(free))scene('現在還能改道',`你們原本要去：${DEST[G.dest]}。${free?'在這裡改道，不用多繞。':'從這裡改道，要多走兩站。'}`,[['照原路走',['cont']],...o.map(x=>x[0].includes('一直開')?['哪裡都不去，一直開下去',x[1]]:x)]);else ACT.cont()},
go(d,free){const o=G.dest,ix={city:0,haven:1,drive:2}[d];G.dest=d;G.hist.push([G.stop,d]);if(d=='drive')G.end=999;else if(o=='drive')G.end=Math.max(20,G.stop+5);if(!free&&d!='drive'){G.end+=2}
 const up=[],dn=[];G.crew.slice().forEach(k=>{const w=WANT[k][ix];if(w>0){addRel(k,6);up.push(P[k].n)}else if(w<0){if(G.rel[k]>=40)addRel(k,-6);else G.q.unshift(['argue',k]);dn.push(P[k].n)}});
 scene('改道',`你打了方向燈，雖然後面沒有車。新的方向：${DEST[d]}。\n${up.length?up.join('、')+'鬆了一口氣。':''}${dn.length?dn.join('、')+'沒有說話，看著窗外。':''}${!up.length&&!dn.length?'車上沒有人反對。':''}`,[['繼續',['cont']]])},
argue(k){const p=Math.min(.9,.45+G.rel[k]/100);evScene(`${P[k].n}要下車`,`${P[k].n}已經把東西收好了。${WHY[k]}。她等著聽你怎麼說。`,[['請她留下來','',p,`她把行李放回架子上。「你欠我一次。」`,{relA:8},`她抱了你一下，然後下了車。`,{gone:1}],['祝她順利','',null,'她走出幾步，又回來把一包東西放在你手上。',{e:4,gone:1}]],k);G.sc.who=k},
chap(c){const m=n(),e={f:Math.round(40*T_.chap),w:Math.round(m*8*T_.chap),e:Math.round(m*8*T_.chap),p:4,m:1};const T=c==1?['第一章　上路','橋下的人湊了一頓飯。你把車加滿，在紀錄本上寫下第八站。']:['第二章　同車的人','你們在一座沒人的休息站停了一整晚，把車裡裡外外清過一遍，也把欠彼此的話說了一些。'];scene(T[0]+'・完',T[1]+`\n走了 ${G.day} 天，${G.km} 公里。${G.crew.length?'車上有'+G.crew.map(k=>P[k].n+'（'+stage(k)+'）').join('、')+'。':'車上還是只有你。'}`,[['進入'+(c==1?'第二章':'第三章'),['cont']]],{note:'補給：'+eff(e),chap:1})},
clue1(){const T={city:['被趕出來的人','路邊坐著一個穿乾淨外套的男人，手背上蓋著紅章。他說城裡有熱水、有電影，也有一扇只往裡開的門。'],haven:['沒人收的信','郵筒旁散落一地的信，寄件地址都是桃源。信裡寫著收成很好、請快點來。最近的一封，是八個月前。'],drive:['念里程數的人','收音機裡有人在念里程數，一站一站地念。念到第十站時，數字和你們的一樣。']}[G.dest];evScene(T[0],T[1],[['停下來弄清楚','',null,'知道得越多，車裡越安靜。不過心裡有了底。',{rel:3,safe:1}],['幫他們一把，繼續開','',null,'你留下一點東西，也帶走一點東西。',{e:-2,f:10,rel:4}],['先顧自己的補給','',null,'你翻遍附近，把能用的都搬上車。',{w:8,e:6}]])},
owner(){evScene('里程紀錄的主人','一個男人在路邊修一台腳踏車。他先看你的車，再看你的鞋，手上的扳手停了下來。\n「你也是從隧道出來的？」\n他就是那本里程紀錄的主人。他說隧道會換地方，他找了一年，有一次只差半天。',[['告訴他，你看過他的車','',null,'「她是這裡的人，她選擇留在某個地方。」他說，「我選擇繼續找。後來發現我們都沒有錯。」他把工具全送給你。',{p:7,rel:5}],['載他一段','',null,'他在副駕駛座睡得很熟，夢話裡有一個你也住過的城市。下車時，座位上留了一條乾淨的毯子和一袋食物。',{f:-4,e:10,rel:4}],['問他後不後悔','',null,'「看到燈的時候會。」他想了想，「不是城裡的燈，是別人家的燈。」他把水壺裝滿還給你。',{w:8,hp:4,rel:3}]])},
clue2(){G.q.push(['turn',0],['chap',2]);const T={city:['入口的規矩','一張城門公告被風吹到擋風玻璃上：每車四人，含駕駛，其餘的人登記候補。通緝名單印在背面。'],haven:['空的村子','你們遇到從桃源離開的最後一戶。「不是地方不好，」婦人說，「是人不夠。要留下來，得有水、有糧、有人會醫病、有人守得住。」'],drive:['油價','路邊的油開始用食物換，一天一個價錢。站務說，再往前走，會更貴。']}[G.dest];evScene(T[0],T[1],[['跟車上的人談談','',null,G.crew.length?'每個人都說了一點真話。':'你跟自己談了談，結論是先吃飯。',{rel:6,hp:4}],['先把補給備好','',null,'能換的都換了。',{f:12,w:5,e:5}]])},
chase(){const k=['raider','soldier','smuggler'].find(k=>has(k)&&!done(k)),T={raider:'韓緋的舊部把路堵了。帶頭的人說，只要她下車。',soldier:'追秦嵐的人這次開了三台車。他們要她，也要那只箱子。',smuggler:'莎夏的債主親自來了，帶著帳本和七個人。'};evScene('追上來的人',k?T[k]:(G.grudge?'那面沒有眼睛的狗旗又出現了。他們記得你的車牌。':'是第五站設卡的那群掠奪者。這次他們想要整台車。'),[['一起打回去','fight',.5,'天亮時，路上只剩你們的車。',{f:20,p:4,rel:8},'你們逃了出來，每個人身上都有傷。',{hp:-22,car:-22}],['全速甩開','tire',.55,'車子發出從沒聽過的聲音，但它撐住了。',{f:-10,rel:3},'後輪中彈，你用輪框又開了三公里。',{car:-28,f:-10}],['用補給換一條路','',null,'他們拿走一半。沒有人受傷。',{f:-Math.round(G.f/2),w:-Math.round(G.w/2),e:-Math.round(G.e/2)}]],k);if(k)G.sc.who=k},
eve(){G.q0eve=1;G.t='road';ACT.quiet()},
mile(){scene(`第 ${G.stop} 站`,`你在紀錄本上寫下新的數字：${G.stop} 站，${G.km} 公里，${G.day} 天。再往前，油更少，路更長。`,[['繼續開',['cont']],['夠了，去城市',['go','city',1]],['夠了，去桃源',['go','haven',1]],['停在這裡',['fin','stay']],...(G.tun==1?[['照地圖去找那條隧道',['tunnel'],'也許能回到原本的世界']]:[])])},
end(){if(G.dest=='city')ACT.gate();else ACT.havenIn()},
gate(){G.t='road';const mx=3+(has('smuggler')&&G.rel.smuggler>=40&&!G.nopass?1:0),ch=[],c=G.crew.filter(k=>k!='raider');if(!G.go)G.go=c.slice().sort((a,b)=>G.rel[b]-G.rel[a]).slice(0,mx);const over=c.length>mx;
 if(over)c.forEach(k=>{const on=G.go.includes(k);ch.push([(on?'✓ ':'')+P[k].n+(on?'　一起進去':'　先在外面等'),['tog',k],!on&&G.go.length>=mx?'要換她，先取消一位':stage(k),!on&&G.go.length>=mx])});
 ch.push([!G.crew.length?'自己一個人進城':over?'就這樣進城':'大家一起進城',['fin','city'],over?'留下的人十天後再進來':'']);if(has('soldier')&&over)ch.push(['讓秦嵐去談',['fin','soldier'],'今天就能全部進城，她得回去當兵']);if(G.tun==1)ch.push(['照地圖去找那條隧道',['tunnel'],'也許能回到原本的世界']);ch.push([G.crew.length?'掉頭，大家一起走':'掉頭',['fin','turn']]);
 scene('南門，日出',`門真的開著，裡面真的有燈。守衛伸出四根手指：「連你，四個。多的人登記名字，十天後再開一次門。」${over?'\n車上的人比名額多一個。沒有人先開口。':''}${mx>3&&c.length>3?'\n莎夏把一張皺掉的通行證拍在桌上：「五個。別看我，我今天心情好。」':''}${has('raider')?'\n韓緋的臉就印在門邊的通緝名單上。她把領子拉高：「你們走正門。我有我的路。」':''}`,ch,{big:1})},
tog(k){G.go=G.go.includes(k)?G.go.filter(x=>x!=k):G.go.concat(k);ACT.gate()},
havenIn(){G.t='camp';const q=[['水',has('botanist')||G.p>=6,'顧青禾，或零件 6'],['糧',has('botanist')||has('inn')||G.e>=20,'顧青禾、孟婉，或食物 20'],['醫療',has('doctor')||G.m>=5,'許靜言，或藥 5'],['防守',has('soldier')||has('raider')||has('hunter')||G.S.body==1,'秦嵐、韓緋、艾琳，或鋼板']],c=q.filter(x=>x[1]).length;G.hv=c;scene('桃源','水是甜的。田還在，屋子也還在，只是一個人都沒有。門上掛著一塊木牌：「來的人，請把燈點起來。」',[...(c>=3?[['把燈點起來',['fin','haven']]]:[]),['記住這裡，繼續開',['fin','turn']],...(c<3?[['硬是留下來',['fin','hard']]]:[]),...(G.tun==1?[['照地圖去找那條隧道',['tunnel'],'也許能回到原本的世界']]:[])],{big:1,note:q.map(x=>`${x[1]?'✓':'✗'} ${x[0]}${x[1]?'':'（需要'+x[2]+'）'}`).join('\n')+`\n四項有三項，就能過冬。`})},
fin(w){const N=a=>a.map(k=>P[k].n).join('、'),out=G.crew.filter(k=>k!='raider'&&!(G.go||[]).includes(k)),L=G.crew.slice().sort((a,b)=>G.rel[b]-G.rel[a])[0],lv=L&&G.rel[L]>=80;let t,x;
 if(w=='city'){t='門在身後關上';x=`你們領到鑰匙、幾張熱水券，和一張寫著規矩的紙。${G.go.length?N(G.go)+'站在你旁邊，誰也沒有先開口。':'只有你一個人。'}${out.length?`\n${N(out)}替你們看著車，在門外等。第十天，門又開了，你站在最前面。`:''}${has('raider')?'\n第三天晚上有人敲窗。韓緋坐在你們的陽台上，問有沒有吃的。':''}`}
 else if(w=='soldier'){t='第四根手指';x=`秦嵐跟守衛說了三分鐘的話。門開了，所有人都進得去，只有她往軍營的方向走。\n「每週日放假。」她說。她把輪班表塞給你，上面的每個週日都圈了起來。`}
 else if(w=='turn'){t='路還沒有開完';x=`你把車頭轉了過來。${G.crew.length?'沒有人問要去哪裡。'+(lv?P[L].n+'把腳放上儀表板，開始找音樂。':''):'收音機剛好放到你喜歡的那首。'}`}
 else if(w=='haven'){t='燈點起來了';x=(G.hv==4?'第一個冬天過得比想像中暖。春天時，遠處出現了一對車燈。\n你們把門口的木牌擦乾淨，多煮了一鍋飯。':'第一個冬天很難過，但是所有人都撐到了春天。\n融雪那天，你們在田裡找到第一株芽。')+(lv?`\n${P[L].n}把你的外套掛在她的旁邊，從此沒有再移開。`:'')}
 else if(w=='hard'){t='第一場雪';x='地方是真的，可是你們缺的東西也是真的。撐到第二個月，你們又回到了車上，只帶走那塊木牌。'}
 else if(w=='home'){const g=G.gone||[],l=G.crew.filter(k=>!g.includes(k));t='週五晚上';x=`隧道比平常長。出來的時候，前面是一整排紅色的車尾燈，有人不耐煩地按了喇叭。\n手機跳出十七則訊息。日期只過了兩天。\n${g.length?`${N(g)}趴在車窗上，看著滿街的燈，眼睛一直沒有眨。`:'你在路邊停下來，把車裡每一個空位都看了一遍。'}${l.length?`\n${N(l)}留在隧道的另一頭，把霧看到散了才走。`:''}${g.length?'\n'+g.map(k=>HOMEL[k]).join('\n'):l.length?'\n後來你每次上山，都會特地走那條隧道。':''}`}
 else if(w=='stay'){t=`第 ${G.stop} 站`;x=`你熄了火。這裡沒有名字，所以你們替它取了一個。${lv?P[L].n+'在你旁邊伸了個懶腰。':''}`}
 else{t='紀錄停在這一站';x=G.car<=0?'車子最後一次熄火，再也沒有發動。你把紀錄本放在駕駛座上，車門沒有關。':'你把車停在路邊，想著只休息一下。紀錄本翻開在最後一頁，等著下一個經過的人。'}
 if(G.tun==3&&w!='dead')x+='\n你本來可以回去的。你已經很久沒有想起這件事了。';if(w!='dead'&&w!='home'){const d=G.crew.filter(done).slice(0,4);if(d.length)x+='\n'+d.map(k=>ARC[k].end).join('\n')}
 G.over=w;scene(t,x,[...(w=='turn'&&!G.over2?[['繼續開下去',['on']]]:[]),['重新開始',['restart']]],{big:1,note:`${G.day} 天，${G.km} 公里，${G.stop} 站\n載過的人：${N([...new Set(G.seen)])||'沒有'}\n${G.crew.map(k=>P[k].n+'：'+stage(k)).join('　')}`,ai:`結局：${t}。${x}`})},
on(){G.over=0;G.dest='drive';G.end=999;G.go=[];G.q=[];G.ph='route';routes()},
restart(){G.over='restart'}};
const d_ok=()=>true;
function flow(){const L=G.L;if(G.ph=='drive'){const w=G.ni<L.days-1;G.wild=w;G.t=w?(L.k=='gas'||L.k=='camp'?'road':L.k):L.k;
 if(w){const g=work(pick(['road','road','camp','rain']),.5);let hz='';if(rnd()<.12){if(G.S.rear==3)hz='爆了一次胎，換上備胎繼續開。';else hz='輾過碎玻璃，爆了一次胎。'+eff({car:-7})+'。'}eat();G.dayText=`開了一天的車。${hz}路上找到：${g}。\n`;night()}
 else{G.stop++;let g=work(L.k,1.35);if(wp('axe')&&rnd()<.35){G.p++;g+='　斧頭拆出零件 +1'}G.dayText=`在${TER[L.k][0]}搜了一天。找到：${g}。\n`;const m=mainAt(G.stop);G.ph='stn';G.sup=g;
  if(m)G.q.unshift([m]);else if(G.stop>1){const a=nextArc();G.q.push(a?['arc',...a]:['loc',L.k,L.ev])}if(G.stop==7)G.q.push(['find']);if(G.iso&&!G.tun&&G.stop>=16&&!m)G.q.push(['rumor']);if((G.stop==12)&&G.end>0)G.q.push(['turn',0]);
  if(L.meet&&m!='end'){const k=who(L.k);if(k)G.q.push(['meet',k])}ACT.cont()}}
 else if(G.ph=='stn'){G.ph='done';eat();if(mainAt(G.stop)=='eve'||mainAt(G.stop)=='mile'){G.ph='done';routes();return}G.dayText=`在${place()}找到：${G.sup}。\n`;night()}
 else routes()}
function nextArc(){if(G.stop<12&&G.lastArc&&G.stop-G.lastArc<2)return null;const c=G.crew.map(k=>{const a=arcOf(k);return a.p==1&&G.rel[k]>=65&&G.stop-a.at>=3?[k,2]:!a.p&&G.rel[k]>=40?[k,1]:null}).filter(Boolean).sort((a,b)=>b[1]-a[1]||G.rel[b[0]]-G.rel[a[0]]);return c[0]||null}
function night(){const e=G.ni==G.evn;G.ni++;if(e)ACT.nightEv();else ACT.quiet()}
ACT.loc=(k,j)=>{G.used[k+j]=1;const e=LOC[k][j];evScene(e[0],e[1],e[2])};
function who(t){const free=C.filter(c=>!G.crew.includes(c.k)&&(G.met[c.k]||0)<2),fr=free.filter(c=>!G.met[c.k]&&c.bg==t),ag=free.filter(c=>G.met[c.k]==1);if(fr.length&&(rnd()<.8||!ag.length))return pick(fr).k;if(ag.length&&G.stop>1)return pick(ag).k;const an=free.filter(c=>!G.met[c.k]);return null}
function dead(){if(G.hp>0&&G.car>0)return false;if(G.crew.length&&!G.saved){G.saved=1;const k=G.crew.slice().sort((a,b)=>G.rel[b]-G.rel[a])[0];['f','w','e'].forEach(x=>G[x]=Math.max(x=='f'?20:n()*3,G[x]/2));G.hp=45;G.car=Math.max(45,G.car);G.day+=2;scene('你醒過來了',`你不記得自己倒下。${P[k].n}坐在旁邊，眼睛是紅的，手上都是機油和血。\n「兩天。」她說，「不准再有下次。」`,[['繼續',['cont']]],{who:k,note:'補給剩一半。這樣的機會只有一次。'});addRel(k,8);return true}ACT.fin('dead');return true}
const canFix=()=>!!(G.sc&&(G.sc.route||G.sc.night&&!G.sc.ev));
function install(s,i){if(!canFix())return'停下來才能動車子。';const it=PART[s][i];if(G.S[s]==i)return'';if(s=='roof'&&G.S.roof==2&&G.crew.length>3)return'瞭望台裡還住著人。';const old=G.S[s];if(i&&!G.own[s+i]&&G.p<it[2])return`零件不夠，要 ${it[2]} 個。`;G.S[s]=i;if(weight()>600){G.S[s]=old;return'太重了，改裝總重不能超過 600 kg。'}if(i&&!G.own[s+i]){G.p-=it[2];G.own[s+i]=1}G.f=Math.min(G.f,caps().f);if(G.sc.route)reRoute();return''}
function reRoute(){const r=G.rt;r.forEach((x,i)=>{const u=x.km*burn();G.sc.ch[i].s=G.sc.ch[i].s.replace(/用油約 \d+ L(（不夠，會拋錨）)?/,`用油約 ${Math.round(u)} L${u>G.f?'（不夠，會拋錨）':''}`)})}
function repair(){if(!canFix())return'停下來才能修車。';if(G.p<2)return'零件不夠，要 2 個。';if(G.car>=100)return'車況很好。';G.p-=2;G.car=Math.min(100,G.car+(has('mechanic')?16:12));return''}
function tank(){if(!canFix())return'停下來才能動車子。';if(G.tank>1)return'已經裝到最大。';if(G.p<4)return'零件不夠，要 4 個。';if(weight()+40>600)return'太重了。';G.p-=4;G.tank++;if(G.sc.route)reRoute();return''}
function heal(){if(G.m<1)return'沒有藥了。';if(G.hp>=100)return'體力是滿的。';G.m--;G.hp=Math.min(100,G.hp+(has('doctor')?30:20));return''}
function act(i){const c=G.sc.ch[i];if(!c||c.d)return;const a=c.a,g=G.opts;ACT[a[0]](...a.slice(1));
 if(a[0]=='opt'&&g){const o=g[a[1]],[A]=G.ab;if(A&&((G.sc.text==o[3]&&o[4]&&o[4].gone)||(G.sc.text==o[5]&&o[6]&&o[6].gone))){G.crew=G.crew.filter(x=>x!=A);G.met[A]=2}}return G}
function packet(){const s=G.sc;return[`第 ${Math.min(G.stop+(G.wild||G.ph=='drive'?1:0),G.end>900?999:G.end)} 站前後，第 ${G.day} 天，第${'一二三'[chapter()-1]}章｜目的地：${DEST[G.dest]}`,`地點：${G.wild?'野外路邊，':''}${place()}${s.night?'，夜晚':''}`,`車：${Object.keys(PART).map(k=>PART[k][G.S[k]][0]).join('、')}，車況 ${Math.round(G.car)}`,`補給：油 ${Math.round(G.f)} 水 ${Math.round(G.w)} 食物 ${Math.round(G.e)}`,`同行：${G.crew.map(k=>`${P[k].n}（${stage(k)}）`).join('、')||'無'}`,`剛發生：${s.ai||s.title+'。'+s.text.replace(/\n/g,'')}`].join('\n')}
if(typeof module!='undefined')module.exports={setChars,newGame,load,act,packet,install,repair,tank,heal,get G(){return G},stage,seats,caps,weight,burn,canFix,PART,ACT};
