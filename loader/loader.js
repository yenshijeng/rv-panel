/* 末日房車載入器：跑在聊天頁，負責開面板、讀回覆、附資料、代送訊息 */
(function () {
  if (window.RVP) return;
  var PANEL = window.RV_BASE || 'https://yenshijeng.github.io/rv-panel/', ORI = new URL(PANEL).origin;
  var roleNow = function () { return new URL(location.href).searchParams.get('roleId') || ''; };
  var ROLE = roleNow(), BAK = 'rv.bak.' + ROLE, root, frame, fail, timer, ready = false, gone = false, armed = '', failT = 0;
  function seen(e) { return e.getClientRects().length > 0; }
  function post(m) { if (frame && frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ rv: 1 }, m), ORI); }
  function baks() { try { return JSON.parse(localStorage.getItem(BAK)) || {}; } catch (e) { return {}; } }
  function bakPut(conv, code) {
    if (!conv) return;
    var a = baks(); a[conv] = { at: Date.now(), code: code };
    Object.keys(a).sort(function (x, y) { return a[y].at - a[x].at; }).slice(12).forEach(function (k) { delete a[k]; });
    try { localStorage.setItem(BAK, JSON.stringify(a)); } catch (e) {}
  }
  function isUser(e) { return e.classList.contains('is-user') || e.getAttribute('data-lt-role') === 'user'; }
  function msgs() {
    var a = [].slice.call(document.querySelectorAll('.message-item,[data-lt="message"]')).filter(function (e) {
      return !root.contains(e) && !e.matches('.summary-message,.is-system-only') && !(e.parentElement && e.parentElement.closest('.message-item,[data-lt="message"]'));
    });
    if (a.some(seen)) a = a.filter(seen);
    for (var i = a.length - 1; i >= 0; i--) if (a[i].querySelector('.rv-op')) return { op: true, a: a.slice(i + 1) };
    return { op: false, a: a };
  }
  function busy() {
    if (document.querySelector('[data-lt="send"].is-stop')) return true;
    if ((document.body.innerText || '').search(/正在回[覆复]/) >= 0) return true;
    return [].some.call(document.querySelectorAll('uni-text span'), function (e) { return e.textContent.trim() === '思考中'; });
  }
  function near(e) { return e.scrollHeight - e.scrollTop - e.clientHeight < Math.max(1200, e.clientHeight * 2); }
  function atEnd(m) {
    for (var e = m && m.parentElement; e && e !== document.body; e = e.parentElement) {
      var o = getComputedStyle(e).overflowY;
      if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 20) return near(e);
    }
    return near(document.scrollingElement);
  }
  /* 正文：保留換行，去掉思考、按鈕列、隱藏資料 */
  function text(m) {
    var t = '';
    m = m.querySelector('.message-bubble,.msg-content-wrap') || m;
    (function walk(n) {
      if (n.nodeType === 3) { t += n.nodeValue.replace(/\s*\n\s*/g, '\n'); return; }
      if (n.nodeType !== 1 || n.matches('pre,script,style,small,.rv-n,.rv-op,.thinking-panel,.message-actions,.action-buttons')) return;
      if (n.tagName === 'BR') { t += '\n'; return; }
      var blk = /^(P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|HR|UNI-VIEW)$/.test(n.tagName);
      if (blk) t += '\n';
      [].forEach.call(n.childNodes, walk);
      if (blk) t += '\n';
    })(m);
    return t.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim().replace(/^(正在回[覆复]|思考中)[.…。]*$/, '').slice(0, 12000);
  }
  function replies(list) {
    var num = 0, out = [];
    list.forEach(function (m) {
      if (isUser(m)) { var h = m.querySelector('.rv-n'); num = h ? Number(h.textContent) || 0 : 0; return; }
      out.push({ n: num, t: text(m) });
    });
    return out.slice(-14);
  }
  var SRC = ['conversation-notepad-modal', 'user-directive-modal', 'MemoryPanel', 'rw-chatDetail'];
  function convId() {
    if (window.RV_CONV) return window.RV_CONV();
    try {
      var got = {};
      (function walk(v, d) {
        if (!v || typeof v !== 'object' || d > 400) return;
        var c = v.component;
        if (c) {
          var name = c.type && (c.type.name || c.type.__name), p = c.props || {};
          if (p.conversationId && SRC.indexOf(name) >= 0) {
            var rid = '', off = false;
            for (var q = c; q; q = q.parent) {
              if (q.isDeactivated || q.isUnmounted) off = true;
              if (!rid) rid = (q.props && q.props.roleId) || (q.attrs && q.attrs.roleId) || '';
            }
            if (!off && (!rid || String(rid) === ROLE)) got[name] = String(p.conversationId);
          }
          walk(c.subTree, d + 1);
        }
        if (v.suspense) walk(v.suspense.activeBranch, d + 1);
        if (Array.isArray(v.children)) v.children.forEach(function (x) { walk(x, d + 1); });
      })({ component: document.querySelector('#app').__vue_app__._instance }, 0);
      for (var i = 0; i < SRC.length; i++) if (got[SRC[i]]) return got[SRC[i]];
    } catch (e) {}
    return '';
  }
  function fill(d) {
    var no = function (s) { post({ t: 'sent', n: d.n, ok: false, s: s }); };
    var ta = [].slice.call(document.querySelectorAll('textarea.uni-textarea-textarea')).filter(seen)[0], txt = String(d.text || '');
    if (!ta) return no('找不到聊天輸入框，請回聊天看看。');
    if (ta.value.trim() && ta.value !== txt) return no('聊天輸入框裡有草稿，請先回聊天送出或清掉。');
    if (busy()) return no('AI 還在回覆，請稍候再重新送出。');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, txt);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    var left = function () { return ta.isConnected && ta.value === txt; };
    var click = function () { var b = [].slice.call(document.querySelectorAll('[data-lt="send"]')).filter(seen)[0]; if (b) b.click(); };
    setTimeout(click, 150);
    setTimeout(function () { if (left()) click(); }, 1350);
    setTimeout(function () { if (left()) no('沒有自動送出，請回聊天按送出。'); }, 2550);
  }
  function setOpen(v) {
    frame.style.display = v ? 'block' : 'none';
    root.querySelector('.rv-fab').style.display = v ? 'none' : 'block';
    root.style.cssText = 'position:fixed;z-index:9999;' + (v ? 'inset:0;background:#1d1a17;padding-top:env(safe-area-inset-top,0px)' : 'right:10px;bottom:120px');
    clearTimeout(failT); fail.style.display = 'none';
    if (v && !ready) failT = setTimeout(function () { if (!ready) fail.style.display = 'block'; }, 12000);
  }
  function loadFrame() { ready = false; frame.src = PANEL + 'index.html?_=' + Date.now(); }
  function onMsg(e) {
    var d = e.data;
    if (!d || d.rv !== 1 || e.source !== frame.contentWindow || e.origin !== ORI) return;
    if (d.t === 'hello') { ready = true; last = ''; clearTimeout(failT); fail.style.display = 'none'; }
    else if (d.t === 'arm') armed = String(d.text || '');
    else if (d.t === 'fill') fill(d);
    else if (d.t === 'bak') bakPut(d.conv, d.code);
    else if (d.t === 'min') setOpen(false);
  }
  var last = '', prev = '', same = 0;
  function tick() {
    var r = roleNow();
    if (r && r !== ROLE) { dispose(); rearm(); return; }
    var on = !!r && !/historySelect|modelSelect/.test(location.pathname);
    root.hidden = !on; root.style.visibility = on ? '' : 'hidden';
    if (!on || !ready || document.hidden) return;
    var b = busy(), m = msgs(), z = m.a[m.a.length - 1];
    post({ t: 'busy', on: b, live: b && z && !isUser(z) ? text(z) : '' });
    if (b || !atEnd(z)) { prev = ''; return; }
    var s = { t: 'state', role: ROLE, conv: convId(), op: m.op, u: m.a.filter(isUser).length, list: replies(m.a) }, k = JSON.stringify(s);
    if (k !== prev) { prev = k; same = 0; return; }
    if (++same < 2 || k === last) return;
    last = k;
    var bk = s.conv && baks()[s.conv]; s.bak = bk ? bk.code : '';
    post(s);
  }
  function dispose() {
    if (gone) return; gone = true;
    clearInterval(timer); clearTimeout(failT); window.removeEventListener('message', onMsg);
    if (root) root.remove(); delete window.RVP;
  }
  function rearm() {
    var n = 0, t = setInterval(function () {
      if (window.RVP || ++n > 40) { clearInterval(t); return; }
      var im = [].slice.call(document.querySelectorAll('img[onerror*="_LOADER"]')).filter(function (i) { return i.parentElement && seen(i.parentElement); }).pop();
      if (!im) return;
      clearInterval(t);
      var h = im.getAttribute('onerror'); im.removeAttribute('onerror'); im.setAttribute('onerror', h); im.src = 'data:,' + Date.now();
    }, 500);
  }
  root = document.createElement('div'); root.id = 'rv-root';
  root.innerHTML = '<iframe title="末日房車" allow="clipboard-write" style="width:100%;height:100%;border:0"></iframe>' +
    '<button class="rv-fab" style="height:52px;border-radius:26px;padding:0 16px;border:0;background:#d98b3a;color:#1d1207;font-weight:700">回車上</button>' +
    '<div class="rv-fail" style="display:none;position:absolute;left:10%;right:10%;top:35%;background:#fff;color:#222;padding:16px;border-radius:10px;text-align:center">畫面載入不出來，可能是網路連不到面板網站。<br><button data-a="retry">重試</button> <button data-a="back">回聊天</button></div>';
  frame = root.querySelector('iframe'); fail = root.querySelector('.rv-fail');
  root.addEventListener('click', function (e) {
    var a = e.target.getAttribute('data-a');
    if (a === 'back') setOpen(false);
    else if (a === 'retry') { loadFrame(); setOpen(true); }
    else if (e.target.className === 'rv-fab') setOpen(true);
  });
  document.body.appendChild(root); window.addEventListener('message', onMsg);
  window.RVP = { ver: '0.2', dispose: dispose };
  loadFrame(); setOpen(true);
  var L = window.luna;
  if (L && L.beforeSend) L.beforeSend(function (t) {
    if (gone || !armed || typeof t !== 'string' || t.indexOf('[[RV]]') >= 0 || roleNow() !== ROLE) return t;
    return armed + '\n\n' + t;
  });
  timer = setInterval(function () { try { tick(); } catch (e) {} }, 1000);
})();
