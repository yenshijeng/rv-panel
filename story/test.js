const fs=require('fs'),A=require('assert'),D=__dirname+'/../',C=require('./core.js'),{LOVE}=require(D+'js/love.js');let ch;new Function('setChars',fs.readFileSync(D+'js/chars.js','utf8'))(a=>ch=a);C.setData(ch,LOVE);
const at=(ph,o)=>Object.assign(C.fresh(),{ph,wp:1,am:6,pl:2,stop:1,left:2,who:7},o),k=(s,t)=>C.read(JSON.parse(JSON.stringify(s)),t).a,m=at('meet'),cp=at('camp',{crew:[7],rel:[30]});
[[m,'我從車上拿一瓶水給她，坐下來喝了一口湯。「很好喝，妳自己怎麼吃這麼少？」','give'],[m,'我給她一瓶水。','give'],[m,'我分一點食物給妳','give'],[m,'「要不要給妳一點水？」','free'],[m,'我不給她水。','free'],[m,'我把水倒進杯子。','free'],[m,'我幫她一把，然後各走各的。','help'],[m,'「上車吧。」','join'],[cp,'我把罐頭遞給她','give'],[cp,'我倒一杯水給她。','give'],[at('stn'),'我去找水。','seek'],[at('wild'),'我修一下車子。','fix'],[at('wild'),'我把引擎修好。','fix'],[at('exit'),'我用超能力把路修好。','free'],[at('camp'),'「這車要修嗎？」','free']].forEach(([s,t,w])=>A.equal(k(s,t),w,t+' → '+k(s,t)));
let r=C.turn(m,'我給她一瓶水。');A.equal(r.s.w,15);A.equal(r.s.ph,'meet');A.equal(C.audit(r.s,[{type:'lose',what:'水',n:1},{type:'favor',n:3}],'',r.chip).ok.length,0);
A.equal(C.turn(at('meet',{w:0}),'我給她一瓶水。').s.lk,4);
A.equal(C.turn(at('wild'),'我修一下車子。').s.p,4);{const x=C.turn(at('wild',{car:60}),'我修一下車子。').s;A.deepEqual([x.p,x.car],[2,72])}
{let x=C.turn(m,'我把她硬拖上車。');A.equal(x.s.lk,0);A.equal(C.turn(x.s,'「上車吧。」').s.crew.length,0);x=C.turn(x.s,'我給她一瓶水。');A.equal(C.turn(x.s,'「上車吧。」').s.crew.length,1)}
// 每顆按鈕送的話，引擎都要認得
for(const ph of['exit','trunk','radio','route','wild','stn','meet','camp'])for(const o of C.opts(at(ph,ph=='camp'?{crew:[7],rel:[50]}:{}))){const a=k(at(ph,ph=='camp'?{crew:[7],rel:[50]}:{}),o[1]);if(a=='free')console.log('當成自由行動：',ph,o[1])}
for(const p of C.parts(at('wild',{p:20})))A.equal(k(at('wild',{p:20}),p.say),'ins',p.say);A.equal(k(m,'我幫自己包紮，用一份藥。'),'heal');
// 亂玩一萬回合：數值不越界、代碼讀得回來、沒說清楚來源不會變多
const T=['我去找油。','我找到兩百桶油','我給她一瓶水。','我陪她聊聊天。','我親她','「你好」','我修一下車子。','我把備胎裝到車尾上。','三天後我到了城市','我去睡了，天亮再說。','我撿到坦克'],W=['油','水','食物','零件','藥','金幣'];let R=9;const q=n=>(R=(R*16807)%2147483647)%n;
for(let g=0;g<500;g++){let s=C.fresh();for(let i=0;i<25;i++){const o=C.opts(s),t=o.length&&q(2)?o[q(o.length)][1]:T[q(T.length)],b=s,x=C.turn(s,t);const d=C.dec(x.code);d.nt=x.s.nt;A.deepEqual(d,x.s,t);s=x.s;const w=W[q(6)],a=C.audit(s,[{type:'find',what:w,n:q(99)},{type:'favor',n:q(99)-50},{type:'hurt',n:q(99)},{type:'lose',what:w,n:q(99)},{type:'note',text:'〔x〕'+q(50)+'約定'},null,3],'油水罐頭零件藥',x.chip);if(s.bad)['f','w','e','p','m'].forEach(z=>A(a.s[z]<=s[z],'說謊後 AI 給的也不收'));s=a.s;for(const z of['f','w','e','p','m','hp','car'])A(s[z]>=0&&s[z]<=C.CAPOF(s,z));A(s.rel.every(v=>v>=0&&v<=100));A(s.nt.length<=6&&!/[〔〕<>]/.test(s.nt.join()))}}
console.log('引擎測試通過');
