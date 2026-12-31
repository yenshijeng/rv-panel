// 產生 story/loader.js（引擎＋人物＋載入器）、story/data.js（面板用引擎）、story/rules.json
const fs=require('fs'),D=__dirname+'/../',R=f=>fs.readFileSync(D+f,'utf8'),strip=t=>t.split('\n').filter(l=>!l.startsWith('if(typeof module')).join('\n');
let ch;new Function('setChars',R('js/chars.js'))(a=>ch=a);
const eng=`${strip(R('story/core.js'))}\n${['love','events','crowd','home','arc','iso'].map(f=>strip(R('js/'+f+'.js'))).join('\n')}\nsetData(${JSON.stringify(ch)},LOVE);\n`;
fs.writeFileSync(D+'story/loader.js',`(function(){if(window.RVS)return;\nvar EN=(function(){${eng}return{dec,turn,audit,fresh,view,line}})(),dec=EN.dec,turn=EN.turn,audit=EN.audit,fresh=EN.fresh,view=EN.view,line=EN.line;\n${R('story/src/host.js')}})();\n`);
fs.writeFileSync(D+'story/data.js',`window.RV=(function(){${eng}return{opts,parts,paintPart,preview,view,line,bond,person,evInfo,FIN,ready:(s,i)=>{G=s;return ready(i)},seats:s=>{G=s;return seats()},most:s=>{G=s;return most()},front:s=>{G=s;return front()},LEN,PRT,WPN,DST,NM,cap:(s,k)=>k=='f'&&s.S[4]==1?140:k=='w'&&s.S[5]==1?80:CAP[k]}})();\n`);
const SRC='https://yenshijeng.github.io/rv-panel/story/loader.js',hid='style="display:none"';
const rules=[
{id:'rvs-boot',name:'面板載入器',find:'[[RVS_ON]]',replace:`<span hidden></span><img src="data:," alt="" style="display:none" onerror="this.onerror=null;window.RVS_LOADER=1;if(!window.RVS&&!document.getElementById('rvs-ld')){var s=document.createElement('script');s.id='rvs-ld';s.src='${SRC}?v='+Math.floor(Date.now()/600000);s.onload=s.onerror=function(){s.remove()};document.head.appendChild(s)}">`},
{id:'rvs-turn',name:'收起判定資料',find:'/\\[\\[RVS\\]\\]〔([^〔〕<>]*)〕〔([^〔〕<>]*)〕〔([^〔〕<>]*)〕[\\s\\S]*?\\[\\[\\/RVS\\]\\]\\s*/g',replace:`<span class="rvs-s" ${hid}>$1</span><span class="rvs-n" ${hid}>$3</span><span class="rvs-c" style="display:block;margin:0 0 6px;padding:2px 10px;border-radius:8px;background:#3a2c1c;color:#ffcf8f;font-size:13px">$2</span>`},
{id:'rvs-bad',name:'收起不完整的資料',find:'/\\[\\[RVS\\]\\][\\s\\S]*?\\[\\[\\/RVS\\]\\]/g',replace:''},
{id:'rvs-ev',name:'藏起 AI 的事件區塊',find:'/```rvs\\s*([^<>`]*)```/g',replace:`<div class="rvs-ev" ${hid}>$1</div>`},
{id:'rvs-op',name:'本局起點',find:'[[RVS_OP]]',replace:`<span class="rvs-op" ${hid}></span>`}].map(r=>({...r,enabled:true}));
fs.writeFileSync(D+'story/rules.json',JSON.stringify({cardFormat:'mmd',mountLayer:'under',mountTrigger:'[[RVS_ON]]',rules},null,1));console.log(fs.statSync(D+'story/loader.js').size);
