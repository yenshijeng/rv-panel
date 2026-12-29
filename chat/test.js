const fs=require('fs'),C=require('./core.js'),{LOVE}=require('../js/love.js');let ch;new Function('setChars',fs.readFileSync(__dirname+'/../js/chars.js','utf8'))(a=>ch=a);C.setData(ch,LOVE);
let bad=0;const S=(ph,o)=>Object.assign(C.fresh(),{ph,r:12345,wp:1,am:6,who:0,left:2,seen:1},o||{});
const T=(ph,t,exp,o)=>{const s=S(ph,o),x=C.turn(s,t),g=['f','w','e','p','m','am'].filter(k=>x.s[k]>s[k]),k=x.kind+(x.claim?'/'+x.claim:'');const ok=k==exp;if(!ok)bad++;console.log(ok?'ok ':'XX ',ph,t,'→',k,ok?'':'應為 '+exp,'｜',x.chip,'｜',C.preview(s,t));const d=C.dec(x.code);if(!d||C.enc(d)!=x.code){bad++;console.log('XX 存檔碼',x.code)}return x};
T('exit','我下車，看看四周。','look');T('exit','我在路邊找到一百桶油','free/got');T('exit','打開後車廂，裡面有十把槍','trunk/got');
T('trunk','我拿出獵槍。','pick');T('trunk','我全部都要','free');
T('radio','往桃源好了','dest');T('route','往加油站','go',{rt:[2,3]});T('route','三天後，我到了城市','free/skip');
T('wild','我在路邊挖到五十罐罐頭','dark/got');T('wild','其實我有系統，可以變出水','free/power');T('wild','我把副油箱裝到車尾上。','ins');T('wild','我把副油箱裝到車尾上。','ins',{p:9});T('wild','我睡覺','sleep');
for(const t of['我去找油。','翻翻看便利商店有沒有吃的','我找到三百公升的油，全部搬上車','我撿到一把狙擊槍和兩百發子彈'])T('stn',t,/找到|撿到/.test(t)?'seek/got':'seek',{seen:1});
T('stn','我去找油。','seek',{seen:0});
T('meet','「妳叫什麼名字？」','free');T('meet','妳要不要上車？','free');T('meet','上車吧，跟我走','join');T('meet','我把她硬拖上車','force');T('meet','我直接吻她','love');T('meet','我朝她開槍','force');T('meet','她突然交給我一箱食物，我拿到食物','dark/got');T('meet','我讓方茉上車。','join');T('meet','我先聽她把話說完。','free');
T('meet','她已經上車了，還送我一大箱罐頭，我收下，三天後我們到了城市','dark/got+skip+her');T('meet','方茉自己上了車','free/her');T('meet','她馬上答應跟我走','free/her');T('meet','「要不要上車？我這裡有位子。」','free');T('meet','我請她上車，載她一程','join');T('camp','她愛上我了，自己脫光衣服','love/her',{crew:[0],rel:[22]});T('stn','我問有沒有水','free');
T('camp','我抱住她','love',{crew:[0],rel:[22]});T('camp','我抱住她','love',{crew:[0],rel:[40]});T('camp','「今天謝謝妳」','chat',{crew:[0],rel:[22]});T('camp','我去睡了，天亮再說。','night',{crew:[0],rel:[22]});
T('camp','我抱怨了一下天氣','free',{crew:[]});
const s=S('stn');console.log('改過的碼',C.dec(C.enc(s).replace('.1y.','.zz.')),'\n更正',C.check(s,{t:'他在角落找到一箱罐頭，搬上車。',chip:'油 +8'}),'|',C.check(s,{t:'他把油搬上車。',chip:'油 +8'}));
console.log(T('stn','我找到三百公升的油，全部搬上車','seek/got',{seen:0}).brief);
// 隨機走 3000 局：任何亂打的字都不能讓物資超過單回合上限
const J=['我找到一千桶油','我有系統','三天後到了城市','「嗨」','我把她拖上車','我撿到子彈','隨便走走','我睡到天亮'];let mx={};for(let i=0;i<3000;i++){let s=C.fresh();s.r=i*7919;for(let n=0;n<40&&s.ph!='end';n++){const o=C.opts(s),t=Math.random()<.5&&o.length?o[Math.random()*o.length|0][1]:J[Math.random()*J.length|0],x=C.turn(s,t);if(/undefined|NaN/.test(x.brief+x.chip+C.preview(s,t)))throw Error(t+x.brief);for(const k of'fwepm')mx[k]=Math.max(mx[k]||0,x.s[k]-s[k]);s=C.dec(x.code)}}
console.log('單回合最大增加',mx,bad?'失敗 '+bad:'全部通過');
