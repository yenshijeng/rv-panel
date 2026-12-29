// 產生 chat/rv-chat.js（引擎＋介面＋人物，一個檔）與 chat/rules.json
const fs=require('fs'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),strip=t=>t.split('\n').filter(l=>!l.startsWith('if(typeof module')).join('\n');
let ch;new Function('setChars',R('js/chars.js'))(a=>ch=a);
fs.writeFileSync(__dirname+'/../chat/rv-chat.js',`(function(){if(window.RVC)return;\n${strip(R('chat/core.js'))}\n${strip(R('js/love.js'))}\nsetData(${JSON.stringify(ch)},LOVE);\n${R('chat/ui.js')}})();\n`);
const SRC='https://yenshijeng.github.io/rv-panel/chat/rv-chat.js';
const rules=[
{id:'rvc-boot',name:'車子與選項',find:'[[RVC_ON]]',replace:`<span hidden></span><img src="data:," alt="" style="display:none" onerror="this.onerror=null;window.RVC_LOADER=1;if(!window.RVC&&!document.getElementById('rvc-ld')){var s=document.createElement('script');s.id='rvc-ld';s.src='${SRC}?v='+Math.floor(Date.now()/600000);s.onload=s.onerror=function(){s.remove()};document.head.appendChild(s)}">`},
{id:'rvc-turn',name:'收起判定資料',find:'/\\[\\[RVC\\]\\]〔([^〔〕<>]*)〕〔([^〔〕<>]*)〕[\\s\\S]*?\\[\\[\\/RVC\\]\\]\\s*/g',replace:'<span class="rvc-s" style="display:none">$1</span><span class="rvc-c" style="display:block;margin:0 0 6px;padding:2px 10px;border-radius:8px;background:#3a2c1c;color:#ffcf8f;font-size:13px">$2</span>'},
{id:'rvc-bad',name:'收起不完整的資料',find:'/\\[\\[RVC\\]\\][\\s\\S]*?\\[\\[\\/RVC\\]\\]/g',replace:''},
{id:'rvc-op',name:'本局起點',find:'[[RVC_OP]]',replace:'<span class="rvc-op0" style="display:none"></span>'}].map(r=>({...r,enabled:true}));
fs.writeFileSync(__dirname+'/../chat/rules.json',JSON.stringify({cardFormat:'mmd',mountLayer:'under',mountTrigger:'[[RVC_ON]]',rules},null,1));console.log(fs.statSync(__dirname+'/../chat/rv-chat.js').size);
