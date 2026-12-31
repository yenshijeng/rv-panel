const fs=require('fs'),A=require('assert'),D=__dirname+'/../',R0=f=>fs.readFileSync(D+f,'utf8');let ch;new Function('setChars',R0('js/chars.js'))(a=>ch=a);
// 和打包時一樣，把引擎和劇情資料放在同一個範圍裡
const mod={exports:{}};new Function('module',['js/events.js','js/crowd.js','js/home.js','js/arc.js','js/love.js','js/iso.js','story/core.js'].map(R0).join('\n')+'\nsetData('+JSON.stringify(ch)+',LOVE);')(mod);const C=mod.exports;
const at=(ph,o)=>Object.assign(C.fresh(),{ph,wp:1,am:6,pl:2,stop:1,left:2,who:7,rt:ph=='route'?['0201','1310','2201']:[],fv:(o&&o.crew||[]).map(()=>0),to:o&&o.crew?o.crew[0]:-1},o,{S:((o&&o.S)||[]).concat(0,0,0,0,0,0,0,0,0,0).slice(0,10)}),k=(s,t)=>C.read(JSON.parse(JSON.stringify(s)),t).a,m=at('meet'),cp=at('camp',{crew:[7],rel:[30]});
[[m,'我從車上拿一瓶水給她，坐下來喝了一口湯。「很好喝，妳自己怎麼吃這麼少？」','give'],[m,'我給她一瓶水。','give'],[m,'我分一點食物給妳','give'],[m,'「要不要給妳一點水？」','free'],[m,'我不給她水。','free'],[m,'我把水倒進杯子。','free'],[m,'我幫她一把，然後各走各的。','help'],[m,'「上車吧。」','join'],[cp,'我把罐頭遞給她','give'],[cp,'我倒一杯水給她。','give'],[at('stn'),'我去找水。','seek'],[at('wild'),'我修一下車子。','fix'],[at('wild'),'我把引擎修好。','fix'],[at('exit'),'我用超能力把路修好。','free'],[at('camp'),'「這車要修嗎？」','free'],[cp,'我給莎夏一點水。','give'],[cp,'我請莎夏下車。','kick'],[cp,'「妳要下車嗎？」','chat'],[cp,'我拿食物跟附近的人換油。','trade'],[at('route'),'我們改去桃源吧','turn'],[at('camp',{crew:[7],rel:[50],hot:1}),'我慢慢吻她的肩膀。','love'],[at('camp',{crew:[7],rel:[50],hot:1}),'我們就這樣抱著睡著了。','sleep'],[at('ev',{ev:'N0',bk:'wild'}),'我對空開一槍','opt'],[at('ev',{ev:'N0',bk:'wild'}),'我不要開槍','free'],[at('ev',{ev:'N0',bk:'wild'}),'「誰在外面？」','free'],[at('ev',{ev:'B',bk:'stn'}),'我掉頭離開','own'],[at('ev',{ev:'N0',bk:'wild'}),'我搖下車窗，跟他們商量，分一點食物給他們，請他們去別處。','own'],[at('ev',{ev:'L10',bk:'stn'}),'我找到一整箱罐頭','free']].forEach(([s,t,w])=>A.equal(k(s,t),w,t+' → '+k(s,t)));
let r=C.turn(m,'我給她一瓶水。');A.equal(r.s.w,15);A.equal(r.s.ph,'meet');A.equal(C.audit(r.s,[{type:'lose',what:'水',n:1},{type:'favor',n:3}],'',r.chip).ok.length,0);
A.equal(C.turn(at('meet',{w:0}),'我給她一瓶水。').s.lk,4);
A.equal(C.turn(at('wild'),'我修一下車子。').s.p,4);{const x=C.turn(at('wild',{car:60}),'我修一下車子。').s;A.deepEqual([x.p,x.car],[2,72])}
{let x=C.turn(m,'我把她硬拖上車。');A.equal(x.s.lk,0);A.equal(C.turn(x.s,'「上車吧。」').s.crew.length,0);x=C.turn(x.s,'我給她一瓶水。');A.equal(C.turn(x.s,'「上車吧。」').s.crew.length,1)}
// 每顆按鈕送的話，引擎都要認得
for(const ph of['exit','trunk','radio','route','wild','stn','meet','camp'])for(const o of C.opts(at(ph,ph=='camp'?{crew:[7],rel:[50],fv:[0],to:7}:{}))){const a=k(at(ph,ph=='camp'?{crew:[7],rel:[50],fv:[0],to:7}:{}),o[1]);if(a=='free')console.log('當成自由行動：',ph,o[1])}
for(const p of C.parts(at('wild',{p:20,S:[0,0,0,0,0,1]}))){A.equal(k(at('wild',{p:20}),p.say),'ins',p.say);if(p.n!='加大水箱')A(C.turn(at('wild',{p:20,S:[0,0,0,0,0,1]}),p.say).chip.includes('裝上'+p.n),p.say)};A.equal(k(m,'我幫自己包紮，用一份藥。'),'heal');
// 舊存檔碼接得上
{const h=t=>{let h=7;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)},t='3.8.5.1.1.v.c.d.2.2.2s.2s.0.4.00000.4.0.1.1.0-1l.abc.0.45.0.0.0.4.0',o=C.dec(t+'.'+h(t));A.equal(o.ph,'route');A.equal(o.rt.length,3);A.deepEqual(o.crew,[0]);A.equal(C.dec(t+'.zz'),null)}
// 每件事、每個做法都跑得完
const EVS=['C','B','F','D','T','G0','R01','X0','X1'].concat(...[0,1,2,3,4,5].map(p=>[0,1,2,3].map(j=>'L'+p+j)),[...'0123456789abcdefghijklmnop'].map(i=>'N'+i),...[0,1,2,3,4,5,6,7,8,9].map(i=>['A'+i+'1','A'+i+'2']));
for(const ev of EVS)for(let j=0;j<4;j++)for(let r=1;r<9;r++){const a=ev[0]=='A'?+ev[1]:0,b=a?0:1,s=at('ev',{ev,bk:ev[0]=='N'?'wild':'stn',crew:[a,b],rel:[80,80],fv:[0,0],ea:a,eb:b,r:r*77777,stop:6,ds:3,ni:1,wp:r%2?1:2,am:r%2?6:0}),o=C.opts(s)[j];if(!o)continue;A(o[0]&&!/[{}]|undefined/.test(o.join()),ev);A(C.preview(s,o[1]).includes('會當成'));const x=C.turn(s,o[1]);A(!/{[ab]}|undefined|NaN/.test(x.brief+x.chip+x.code),ev+x.brief);A(['stn','wild','ev','camp'].includes(x.s.ph),ev+x.s.ph)}
// 第一章的存檔：玩完的接第二章，途中的照舊
{const o=C.dec('4.8.k,8,1,1y,g,g,4,2,2s,2s,0,1,2,0,0,0,5,0,2,4,0,0,2,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0.00000.0-1y-0,3-14-0.0.0.0.0.3003000000.0.1y3b3iv');A.equal(o.ph,'route');A.equal(o.end,20);A.equal(o.rt.length,3)}
// 第二、三章：每個目的地、人數、每個做法都跑得完，結局都到得了
{const got={};for(const ev of['H','O','Q','U','Z','Y','E','V'])for(const dst of[0,1,2])for(let n=0;n<5;n++)for(let j=0;j<9;j++)for(let r=1;r<4;r++){const crew=(r==3?[9,7,3,1]:[0,3,1,4]).slice(0,n),s=at('ev',{ev,bk:'EV'.includes(ev)?'camp':'stn',dst:ev=='E'&&dst==2?0:dst,end:dst==2&&ev!='E'?99:20,stop:ev=='E'||ev=='V'?20:16,lg:'EV'.includes(ev)?1:0,tun:1,S:[2,0,0,0,0],p:r==2?8:4,crew,rel:crew.map(()=>85),fv:crew.map(()=>0),tl:r%2?1023:0,ea:n?0:-1,r:r*9999}),o=C.opts(s)[j];if(!o)continue;A(C.preview(s,o[1]).includes('會當成'),ev+o[1]);const x=C.turn(s,o[1]);A(!/{[ab]}|undefined|NaN/.test(x.brief+x.chip+x.code),ev+x.brief);A.notEqual(x.kind,'free',ev+o[1]);const d=C.dec(x.code);d.nt=[];A.deepEqual(d,x.s);if(x.s.fin){got[x.s.fin]=1;A.equal(x.s.ph,'end');for(const q of C.opts(x.s))A.notEqual(C.turn(x.s,q[1]).kind,'free',q[1])}}A.equal(Object.keys(got).join(),'1,2,3,4,5,6')}
{const s=at('ev',{ev:'V',bk:'camp',stop:20,dst:1,lg:1,tun:1,crew:[0,1],rel:[85,50],fv:[0,0],tl:3,to:0});let x=C.turn(s,'我問方茉要不要跟我一起走。').s;A.equal(x.gn,1);x=C.turn(x,'我問許靜言要不要一起走。').s;A.equal(x.sk,2);x=C.turn(x,'我們一起開進隧道，回家。').s;A.equal(x.fin,5);A.deepEqual(x.crew,[0]);A.equal(C.turn(x,'我把車開回路上，繼續往前開。').s.fin,5)}
{const s=at('camp',{crew:[0,1],rel:[85,85],fv:[0,0],to:0,fl:4});let x=C.turn(s,'我想和她們一起過夜。');A.equal(x.s.hot,2);A(/許靜言/.test(x.brief.split('【結果】')[1]));x=C.turn(x.s,'我繼續吻她。');A.equal(x.s.hot,2);A.equal(C.turn(Object.assign(s,{fl:0}),'我想和她們一起過夜。').s.hot,1)}
{const s=at('route',{stop:9,dst:0});A.equal(C.turn(s,'我們改去桃源吧').s.end,22);A.equal(C.turn(s,'我們改成一直開下去').s.end,99)}
{const s=at('stn',{stop:4,left:1,mt:0,crew:[6],rel:[60],fv:[0],to:6}),x=C.turn(s,'今天先不找了，我們休息。').s;A.equal(x.ev,'A61');A.equal(x.bk,'camp');A(C.line(x).includes('夜晚'))}
A.equal(C.check(C.fresh(),{t:'方茉的行李只有一個帆布工具袋和一只輪胎，硬是塞進車尾的縫裡。',chip:'方茉上車'}),'');A.equal(C.check(C.fresh(),{t:'你把一箱罐頭搬上車。',chip:'物資沒有變化'}),'食物');
// 擠一下：前座多睡兩位，輪流、換人、自己睡、滿了就真的坐不下
{const six=[0,1,4,5,6,7],mk=(n,o)=>at(o&&o.ph||'camp',Object.assign({crew:six.slice(0,n),rel:six.slice(0,n).map(()=>60),fv:six.slice(0,n).map(()=>0),w:30,e:30},o,{to:0}));
let x=C.turn(mk(3,{ph:'meet',who:9}),'大家擠一下，讓韓緋上車。');A.equal(x.s.crew.length,4);A(/前座也要睡人/.test(x.brief)&&/【睡的位置】/.test(x.brief));
A.equal(k(mk(3,{ph:'meet',who:9}),'大家擠一擠吧'),'join');A.equal(k(mk(3,{ph:'meet',who:9}),'「擠得下嗎？」'),'free');
A.equal(C.turn(mk(5,{ph:'meet',who:9}),'我讓韓緋上車。').s.crew.length,5);A.equal(C.turn(mk(5,{ph:'meet',who:9,S:[2,0,0,0,0]}),'我讓韓緋上車。').s.crew.length,6);A.equal(C.turn(mk(6,{ph:'meet',who:9,S:[2,0,0,0,0]}),'我讓韓緋上車。').s.crew.length,6);
let s=mk(5),F=C.front(s);A.equal(F.length,2);x=C.turn(s,'我去睡了，天亮再說。');F.forEach(q=>A.equal(x.s.rel[x.s.crew.indexOf(q)],58));const F2=C.front(x.s);A(F2.every(q=>!F.includes(q)),'隔天要換人');
x=C.turn(s,'今晚我睡駕駛座，床讓給妳們。');A.equal(x.s.fm,1);A.equal(C.front(x.s).length,1);x=C.turn(x.s,'我去睡了，天亮再說。');A.equal(x.s.fm,0);A(x.s.rel.filter(v=>v==62).length==4,x.s.rel.join());
const n=C.person(F[0]).n;x=C.turn(s,`今晚讓${n}睡床，換個人睡前座。`);A(!C.front(x.s).includes(F[0]));A.equal(C.front(x.s).length,2);const o=s.crew.find(q=>!F.includes(q));x=C.turn(s,`今晚換${C.person(o).n}睡前座`);A(C.front(x.s).includes(o));
A.equal(k(s,'我睡駕駛座，天亮再說。'),'sleep');A.equal(k(s,'「誰要睡駕駛座？」'),'free'==k(s,'「誰要睡駕駛座？」')?'free':'chat');
s=mk(4,{});s.crew[0]=2;s.to=2;A.deepEqual(C.front(s),[2]);x=C.turn(s,'我去睡了，天亮再說。');A.equal(x.s.rel[0],60,'艾琳喜歡前座');
s=at('ev',{ev:'E',bk:'camp',dst:0,stop:20,lg:1,crew:six,rel:six.map(()=>30),fv:six.map(()=>0),S:[2,0,0,0,0],to:0});x=C.turn(s,'請方茉先在外面等十天。');A.equal(x.s.ph,'ev');A(!C.opts(x.s).some(q=>q[1].includes('方茉')));x=C.turn(x.s,C.opts(x.s)[0][1]);x=C.turn(x.s,C.opts(x.s)[0][1]);A.equal(x.s.fin,1);A(/方茉.*在門外/.test(x.brief));
A.equal(k(mk(4),'我坐到駕駛座旁邊，問高敏睡得慣嗎？'),'near');A.equal(k(mk(4),'我去睡了。'),'sleep');{const y=C.turn(mk(4,{ph:'route',rt:['0201','1310','2201']}),'今晚我睡駕駛座，床讓給妳們。');A.equal(y.s.fm,1);A.equal(y.s.ph,'route');A(/還沒到晚上/.test(y.brief))}
{const y=C.turn(mk(4,{fm:1}),'好吧，我過去床上擠一下。');A.equal(y.s.fm,0);A.equal(y.kind,'back2')}
A.equal(k(mk(2,{hot:1,lv:1}),'我慢慢吻她，停下來看她的反應。'),'love');A.equal(k(mk(2,{hot:1,lv:1}),'我們先停下來吧。'),'cool');A.equal(k(mk(2,{lv:1}),'我抱著她睡著了。'),'sleep');A.equal(k(mk(2),'我抱住她。'),'love');
{const y=C.turn(mk(2),'我們改去桃源吧，今天先休息。');A.equal(y.s.dst,0);A(/早上攤開地圖/.test(y.brief)&&/早上選路/.test(y.chip))}
A(/【這一段的重點】方茉、/.test(C.turn(mk(5),'我看窗外。').brief));A(!/這一段的重點/.test(C.turn(mk(2),'我看窗外。').brief));
A.equal(C.check(C.fresh(),{t:'中午在廢棄的房子裡找到幾桶水，裝到車上。',chip:'油 −14　食物 −5　途中也找到水'}),'');A.equal(C.check(C.fresh(),{t:'中午找到幾桶水，裝到車上。',chip:'水 −3'}),'水');{let y=0;for(let i=1;i<60;i++)y+=/途中也找到/.test(C.turn(mk(5,{ph:'wild',ni:1,ds:2,r:i*7919}),'我鎖好車門，睡到天亮再繼續開。').chip);A(y>5)}
// 加大水箱：水的上限變兩倍，舊存檔碼（五格）讀得回來
{let y=C.turn(at('wild',{p:12,w:38}),'我把加大水箱裝到車底。');A.equal(y.s.S[5],1);A.equal(y.s.p,2);A.equal(C.CAPOF(y.s,'w'),80);A.equal(k(at('wild',{p:12}),'我們裝個大水箱吧。'),'ins');A.notEqual(k(at('stn',{p:12}),'我去找水，把水箱裝滿。'),'ins');A.equal(k(at('stn'),'我去找水，把水箱裝滿。'),'seek');A.equal(C.check(C.fresh(),{t:'他們把水箱搬上車底，鎖好最後一顆螺絲。',chip:'裝上加大水箱　零件 −10'}),'');
const d=C.dec('4.5.y,c,0,1o,10,y,9,3,2i,2g,4,1,0,1,0,1,1mb7xdy,3,2,4,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,k,0,0,0,0,0,0,0,0,0.21011.0-1y-0,6-1q-0,4-1j-0,5-1e-0,1-19-0,9-14-0.0.0.0.0.3322333223.0.fzym8g');A.deepEqual(d.S,[2,1,0,1,1,0,0,0,0,0])}
// 車內改裝：淋浴間要先有水箱、上下鋪多一床、拉門不吃味、雨棚多恢復體力
{const W=[0,0,0,0,0,1,1],mk=(n,o)=>at(o&&o.ph||'camp',Object.assign({crew:[0,1,4,5,6,7].slice(0,n),rel:[90,62,62,62,62,62].slice(0,n),fv:Array(n).fill(0),w:20,e:30,p:20,hp:60},o,{to:0}));
let y=C.turn(mk(1),'我把熱水淋浴間裝到車內門邊。');A.equal(y.s.S[6],0);A.equal(y.s.p,20);A(/要先裝加大水箱/.test(y.brief)&&/要先裝加大水箱/.test(C.preview(mk(1),'我把熱水淋浴間裝到車內門邊。')));
for(const [t,a] of[['我們做個淋浴間吧。','ins'],['我想裝上下鋪','ins'],['我把拉門裝起來','ins'],['我們來搭個雨棚','ins'],['「可以裝淋浴間嗎？」','chat'],['我假裝在上鋪睡著了','sleep']])A.equal(k(mk(1,{S:[0,0,0,0,0,1]}),t),a,t);
const s=mk(3,{S:W});y=C.turn(s,'我燒一鍋水，大家輪流洗澡。');A.deepEqual([y.s.w,y.s.ws,y.s.hp,y.s.rel[0],y.s.rel[1]],[17,1,63,92,64]);A.equal(C.dec(y.code).ws,1);A.equal(C.turn(y.s,'我去洗澡。').s.w,17);A.equal(C.turn(y.s,'我想和方茉一起洗澡。').s.hot,0);
y=C.turn(s,'我想和方茉一起洗澡。');A.deepEqual([y.s.hot,y.s.w,y.s.ws],[1,17,1]);A(/淋浴間/.test(y.brief));A.equal(y.s.rel[1],59);A.equal(C.turn(mk(3,{S:[0,0,0,0,0,1,1,0,1]}),'我想和方茉一起洗澡。').s.rel[1],62,'有拉門不吃味');
A.equal(C.turn(mk(1,{S:W,w:2}),'我想和方茉一起洗澡。').s.hot,0);y=C.turn(mk(1,{S:W,rel:[5]}),'我想和方茉一起洗澡。');A.deepEqual([y.s.hot,y.s.w],[0,20]);
for(const [t,a] of[['我洗碗。','free'],['「你要不要一起洗澡？」','chat'],['我問方茉要不要一起洗澡？','love'],['我不想洗澡。','free'],['我先去沖個澡','bath'],['我洗完澡，坐到她旁邊。','near']])A.equal(k(mk(1,{S:W}),t),a,t);A.equal(k(mk(1),'我去溪邊洗澡。'),'free');A.equal(C.turn(mk(1,{S:W,ph:'stn'}),'我想和方茉一起洗澡。').s.w,20);
A(C.opts(s).some(o=>o[1]=='我想和方茉一起洗澡。'));A.equal(C.turn(y.s,'我去睡了，天亮再說。').s.ws,0);
A.deepEqual([C.seats(mk(1,{S:[0,0,0,0,0,0,0,1]})),C.most(mk(1,{S:[0,0,0,0,0,0,0,1]})),C.seats(mk(1,{S:[2,0,0,0,0,0,0,1]})),C.most(mk(1,{S:[2,0,0,0,0,0,0,1]}))],[4,6,5,6]);
A(C.parts(mk(6,{S:[2,0,0,0,0,0,0,1]})).find(p=>p.n=='太陽能板').ok);A(!C.parts(mk(6,{S:[2]})).find(p=>p.n=='太陽能板').ok);
A.equal(C.turn(mk(1,{S:[0,0,0,0,0,0,0,0,0,1]}),'我去睡了，天亮再說。').s.hp-C.turn(mk(1),'我去睡了，天亮再說。').s.hp,3);
A.equal(C.check(C.fresh(),{t:'他把熱水灌進水桶，淋浴間裝滿了蒸氣。',chip:'水 −3'}),'')}
// 真站抓到的：句子裡有「不」、溫馨的夜晚用自己的方式回應、改道時順口說原本的不去了
{const e=(c,o)=>at('ev',Object.assign({ev:c,bk:'wild',ea:0,eb:4,crew:[0,4],rel:[80,60],fv:[0,0],to:0,S:[0,0,0,0,0,1,1,1,1,1]},o)),rd=(s,t)=>C.read(JSON.parse(JSON.stringify(s)),t);
let r=rd(e('Ne'),'我把自己的襯衫跟毛巾一起遞過去，轉過頭不看。');A.deepEqual([r.a,r.i],['opt',1]);A.notEqual(rd(e('Ne'),'我不要把毛巾遞過去。').a,'opt');
r=rd(e('Ne'),'我不把毛巾給她，故意逗她。');A.notEqual(r.a,'opt');
let y=C.turn(e('Ne'),'我笑著敲敲門，說毛巾被貓叼走了。');A.equal(y.kind,'own');A.equal(y.s.ev,'');A.equal(y.s.ph,'wild');A.equal(y.s.hp,e('Ne').hp);A.equal(y.s.rel[0],83);A.equal(rd(e('Ne'),'「妳要哪一條？」').a,'free');A.equal(rd(e('N0'),'我坐著發呆唱歌。').a,'free');
A(/用自己的方式/.test(C.preview(e('Ne'),'我笑著敲敲門，說毛巾被貓叼走了。')));
const rt=d=>at('route',{stop:8,dst:d,rt:['0201','1310','2201'],crew:[0],rel:[50],fv:[0],to:0});
for(const [d,t,n]of[[0,'早上我們改去桃源吧，城市不去了。',1],[1,'桃源不去了，改去城市。',0],[0,'我們改去桃源吧。',1],[0,'城市不去了，一直開下去。',2],[1,'不去桃源了，我們去城市。',0],[0,'哪裡都不去，一直開下去吧',2]]){const z=C.turn(rt(d),t);A.equal(z.s.dst,n,t)}A(/另一個地方：郊區的世外桃源/.test(C.turn(rt(0),'我看窗外。').brief))}
// 第二批：絞盤與撞角二選一、車身彩繪
{const mk=o=>at('camp',Object.assign({crew:[0,6],rel:[50,40],fv:[0,0],p:20,to:0},o));
let y=C.turn(mk({S:[0,1]}),'我把絞盤裝到車頭上。');A.equal(y.s.S[1],2);A.equal(y.s.p,15);A(/拆下鋼樑撞角/.test(y.brief));A.equal(k(mk(),'我們裝個絞盤吧。'),'ins');A.equal(k(mk(),'我想裝撞角'),'ins');A.equal(k(mk(),'我用絞盤把石頭拖開。'),'free');
y=C.turn(mk(),'我請方茉在車身上畫一幅畫。');A.deepEqual([y.s.pt,y.s.pb,y.s.p,y.s.rel[0]],[1,1,18,56]);A(/長了翅膀的扳手/.test(y.brief)&&/車身畫上/.test(y.chip));const d=C.dec(y.code);A.deepEqual([d.pt,d.pb],[1,1]);A.equal(C.view(d).pt,1);
let z=C.turn(y.s,'請孟婉在車上畫點東西。');A.deepEqual([z.s.pt,z.s.pb,z.s.p],[7,65,16]);A(/方茉畫的那幅被蓋掉/.test(z.brief));A.equal(C.turn(z.s,'換方茉來畫一幅。').s.pt,1);A.equal(C.turn(z.s,'換方茉來畫一幅。').s.rel[0],z.s.rel[0],'同一個人第二次畫不再加好感');A.equal(C.turn(z.s,'請孟婉在車上畫點東西。').s.p,16);
for(const [t,a]of[['我們來彩繪車身！','paint'],['「要不要在車上畫畫？」','chat'],['我跟她說我的計畫，她點點頭。','chat'],['我看著車身上的畫。','free'],['我在地圖上畫一條線。','free']])A.equal(k(mk(),t),a,t);
A.equal(C.turn(mk({crew:[],rel:[],fv:[]}),'我在車身上畫一幅畫。').s.pt,0);A.equal(C.turn(mk({p:1}),'我請方茉在車身上畫一幅畫。').s.pt,0);
A.equal(C.paintPart(mk()).say,'我請方茉在車身上畫一幅畫。');A(/孟婉/.test(C.paintPart(y.s).say));A(!C.paintPart(mk({crew:[],rel:[],fv:[]})).ok);A.equal(C.ART.length,10);
const g=o=>{const e=C.opts(at('ev',Object.assign({ev:'Nm',bk:'camp',ea:0,eb:6,crew:[0,6],rel:[50,40],fv:[0,0]},o)))[0][2];return+e.match(/\d+/)[0]};A(g({S:[0,2]})>g({S:[0,0]}))}
// 篇幅
A(/約 700 字，不少於 500/.test(C.turn(mk(1),'我看窗外。').brief));A(/約 1100 字，不少於 800/.test(C.turn(mk(1,{ln:1}),'我看窗外。').brief));A(/約 1500 字，不少於 1000/.test(x.brief));A(/約 1300 字/.test(C.turn(mk(1,{hot:1,lv:1}),'我慢慢吻她。').brief));A(/約 1000 字/.test(C.turn(at('stn',{mt:1,left:2,stop:3}),'我去找水。').brief))}
A(/約 500 字，不少於 300/.test(C.turn(at('camp',{crew:[7],rel:[30],fv:[0]}),'嗯。').brief));
// 亂玩一萬回合：數值不越界、代碼讀得回來、沒說清楚來源不會變多
const T=['我去找油。','我找到兩百桶油','我給她一瓶水。','我陪她聊聊天。','我親她','「你好」','我修一下車子。','我把備胎裝到車尾上。','三天後我到了城市','我請她下車。','我慢慢吻她','我拿水換油','我不管它，離開','我開槍打他們','我跟他們談談','改去桃源','我告訴她我是從另一個世界來的','我去睡了，天亮再說。','我撿到坦克'],W=['油','水','食物','零件','藥','金幣'];let R=9;const q=n=>(R=(R*16807)%2147483647)%n;
for(let g=0;g<200;g++){let s=C.fresh();for(let i=0;i<420&&s.ph!='end'&&s.ph!='over';i++){const o=C.opts(s),t=o.length&&q(2)?o[q(o.length)][1]:T[q(T.length)],b=s,x=C.turn(s,t);const d=C.dec(x.code);d.nt=x.s.nt;A.deepEqual(d,x.s,t);s=x.s;const w=W[q(6)],a=C.audit(s,[{type:'find',what:w,n:q(99)},{type:'favor',n:q(99)-50},{type:'hurt',n:q(99)},{type:'lose',what:w,n:q(99)},{type:'note',text:'〔x〕'+q(50)+'約定'},null,3],'油水罐頭零件藥',x.chip);A(x.code.length<330,x.code);A(!/[〔〕<>]|undefined|NaN/.test(x.code+x.chip),x.code);if(s.bad)['f','w','e','p','m'].forEach(z=>A(a.s[z]<=s[z],'說謊後 AI 給的也不收'));s=a.s;for(const z of['f','w','e','p','m','hp','car'])A(s[z]>=0&&s[z]<=C.CAPOF(s,z));A(s.rel.every(v=>v>=0&&v<=100));A(s.nt.length<=6&&!/[〔〕<>]/.test(s.nt.join()))}}
console.log('引擎測試通過');
