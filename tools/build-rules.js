const fs=require('fs'),SRC='https://yenshijeng.github.io/rv-panel/loader/loader.js';
const boot=`<span hidden></span><img src="data:," alt="" style="display:none" onerror="this.onerror=null;window.RV_LOADER=1;if(!window.RVP&&!document.getElementById('rv-ld')){var s=document.createElement('script');s.id='rv-ld';s.src='${SRC}?v='+Math.floor(Date.now()/600000);s.onload=s.onerror=function(){s.remove()};document.head.appendChild(s)}">`;
const rules=[
{id:'rv-panel',name:'面板載入器',find:'[[RV_PANEL]]',replace:boot},
{id:'rv-state',name:'收起旅程資料',find:'/\\[\\[RV\\]\\]#(\\d+)[\\s\\S]*?\\[\\[\\/RV\\]\\]/g',replace:'<div class="rv-n" style="display:none">$1</div><small>（已附旅程資料）</small>'},
{id:'rv-op',name:'本局起點',find:'[[RV_OP]]',replace:'<span class="rv-op" style="display:none"></span>'}].map(r=>({...r,enabled:true}));
fs.writeFileSync(__dirname+'/../loader/rules.json',JSON.stringify({cardFormat:'mmd',mountLayer:'under',mountTrigger:'[[RV_PANEL]]',rules},null,1));
