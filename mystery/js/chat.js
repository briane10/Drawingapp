/* Game chat: 👥 team chat + 🌍 everyone chat, live across devices anywhere.
   Messages travel over the store's live channel (nothing is saved in the database). Each device keeps
   the recent history, and a device that joins late or wakes up asks the others for what it missed.
   Team messages only ever show on that team's phones; TV boards only show 🌍 Everyone messages. */
(function (root) {
  'use strict';

  const MAX_LEN = 160;
  const KEEP = 150;
  const BAD = /\b(damn|hell|crap|stupid|idiot|dumb|shut up|hate you)\b/gi; // keep it family-friendly
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN).replace(BAD, (w) => '★'.repeat(w.length));
  function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }

  let ctx = null; // set by the app on every render
  let conn = null;
  let connCode = null;
  let msgs = [];
  let open = false;
  let tab = null;
  let unread = {};
  let el = null;
  let boardFeed = null;
  let lastSeenRender = '';

  function channelsFor(c) {
    if (!c || !c.me) return ['all'];
    return c.mode === 'team' ? ['t' + (c.me.team || 1), 'all'] : ['all'];
  }
  function key() { return 'mm_chat_' + connCode; }
  function save() { lsSet(key(), msgs.slice(-KEEP)); }
  function add(m, fromNetwork) {
    if (!m || !m.id || msgs.some((x) => x.id === m.id)) return false;
    m.text = clean(m.text);
    if (!m.text) return false;
    msgs.push(m);
    msgs.sort((a, b) => a.at - b.at);
    if (msgs.length > KEEP) msgs = msgs.slice(-KEEP);
    save();
    if (fromNetwork) notify(m);
    return true;
  }

  function connect(c) {
    if (conn && connCode === c.code) return;
    if (conn) conn.close();
    connCode = c.code;
    msgs = lsGet(key(), []) || [];
    unread = {};
    conn = c.store.chat(c.code, onNet, hello);
  }
  function hello() {
    if (!conn || !ctx) return;
    const since = msgs.length ? msgs[msgs.length - 1].at : 0;
    conn.send('hello', { chs: ctx.me ? channelsFor(ctx) : ['all'], since: since - 60000 });
  }
  function onNet(event, p) {
    if (!p) return;
    if (event === 'msg') { if (add(p, true)) draw(); return; }
    if (event === 'hello') {
      // someone joined or woke up: send them what they missed (only channels they can see)
      const list = msgs.filter((m) => p.chs.includes(m.ch) && m.at > (p.since || 0)).slice(-60);
      if (list.length) setTimeout(() => conn && conn.send('sync', { list }), 150 + Math.random() * 700);
      return;
    }
    if (event === 'sync' && Array.isArray(p.list)) {
      let any = false;
      p.list.forEach((m) => { if (add(m, false)) any = true; });
      if (any) draw();
    }
  }
  function visibleTo(m, c) {
    if (m.ch === 'all') return true;
    return !!(c && c.me && c.mode === 'team' && m.ch === 't' + (c.me.team || 1));
  }
  function notify(m) {
    if (!ctx) return;
    if (ctx.isBoard) { if (m.ch === 'all') boardBubble(m); return; }
    if (!visibleTo(m, ctx) || (ctx.me && m.from === ctx.me.id)) return;
    if (open && tab === m.ch) return;
    unread[m.ch] = (unread[m.ch] || 0) + 1;
    if (ctx.sound) ctx.sound('pop');
    if (ctx.toast) ctx.toast(`💬 <b>${esc(m.avatar)} ${esc(m.name)}</b>${m.ch === 'all' ? '' : ' (team)'}: ${esc(m.text.slice(0, 60))}`, 'chat', 3500);
  }

  function send(text) {
    const t = clean(text);
    if (!t || !ctx || !ctx.me) return;
    const m = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ch: tab, from: ctx.me.id, name: ctx.me.name, avatar: ctx.me.avatar, color: ctx.color, text: t, at: Date.now() };
    add(m, false);
    conn.send('msg', m);
    draw(true);
  }

  // ---------- TV boards: 🌍 messages float in the corner ----------
  function boardBubble(m) {
    if (!boardFeed) { boardFeed = document.createElement('div'); boardFeed.className = 'chat-feed'; document.body.appendChild(boardFeed); }
    const b = document.createElement('div');
    b.className = 'chat-float';
    b.style.setProperty('--c', m.color || '#e9c46a');
    b.innerHTML = `<span class="cf-who">${esc(m.avatar)} ${esc(m.name)}</span>${esc(m.text)}`;
    boardFeed.appendChild(b);
    while (boardFeed.children.length > 3) boardFeed.firstChild.remove();
    setTimeout(() => b.classList.add('out'), 7000);
    setTimeout(() => b.remove(), 7600);
  }

  // ---------- phones: the 💬 button + chat sheet ----------
  function quickChips() {
    const center = (ctx && ctx.center) || 'the middle';
    return ['👍', '😂', '😱', '🎉', '🤔 Hmm…', '👀 Look at the board!', '✅ Nice guess!', '🏃 Go to ' + center + '!', '🤫 I know something…'];
  }
  function draw(scrollDown) {
    if (!el || !ctx) return;
    const chs = channelsFor(ctx);
    if (!tab || !chs.includes(tab)) tab = chs[0];
    const totalUnread = chs.reduce((n, c) => n + (unread[c] || 0), 0);
    const btn = el.querySelector('.chat-btn');
    btn.querySelector('.cb-badge').textContent = totalUnread > 9 ? '9+' : totalUnread || '';
    btn.classList.toggle('has', totalUnread > 0);
    el.classList.toggle('open', open);
    if (!open) return;
    unread[tab] = 0;
    btn.querySelector('.cb-badge').textContent = '';
    btn.classList.remove('has');
    const label = (c) => (c === 'all' ? '🌍 Everyone' : '👥 ' + (ctx.teamName || 'My team'));
    el.querySelector('.cs-tabs').innerHTML = chs.length > 1 ? chs.map((c) => `<button class="${c === tab ? 'on' : ''}" data-ch="${c}">${label(c)}${unread[c] ? ` <i>${unread[c]}</i>` : ''}</button>`).join('') : `<div class="cs-title">${label(chs[0])}</div>`;
    el.querySelector('.cs-note').textContent = tab === 'all' ? 'Everyone in the game sees these, and they pop up on the TV.' : 'Only your team sees these. Plan your next move!';
    const list = msgs.filter((m) => m.ch === tab);
    const listEl = el.querySelector('.cs-list');
    const atBottom = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 60;
    listEl.innerHTML = list.length ? list.map((m) => {
      const mine = ctx.me && m.from === ctx.me.id;
      const big = /^\p{Extended_Pictographic}+$/u.test(m.text.replace(/\s/g, ''));
      return `<div class="cm ${mine ? 'mine' : ''}" style="--c:${esc(m.color || '#888')}">${mine ? '' : `<div class="cm-who">${esc(m.avatar)} ${esc(m.name)}</div>`}<div class="cm-text ${big ? 'big' : ''}">${esc(m.text)}</div></div>`;
    }).join('') : `<p class="cs-empty">${tab === 'all' ? 'Say hi to everyone! 👋' : 'No team messages yet. Share your hunches here!'}</p>`;
    if (scrollDown || atBottom) listEl.scrollTop = listEl.scrollHeight;
  }
  function build() {
    el = document.createElement('div');
    el.className = 'chat';
    el.innerHTML = `
      <button class="chat-btn" aria-label="Chat">💬<span class="cb-badge"></span></button>
      <div class="chat-sheet" role="dialog" aria-label="Chat">
        <div class="cs-head"><div class="cs-tabs"></div><button class="cs-close" aria-label="Close">✕</button></div>
        <div class="cs-note"></div>
        <div class="cs-list"></div>
        <div class="cs-chips"></div>
        <form class="cs-form"><input class="cs-input" maxlength="${MAX_LEN}" placeholder="Type a message…" autocomplete="off" enterkeyhint="send"><button class="cs-send" type="submit">➤</button></form>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('.chat-btn')) { open = !open; draw(true); if (open) setTimeout(() => { const i = el.querySelector('.cs-input'); if (i && matchMedia('(pointer:fine)').matches) i.focus(); }, 50); return; }
      if (e.target.closest('.cs-close')) { open = false; draw(); return; }
      const t = e.target.closest('[data-ch]');
      if (t) { tab = t.dataset.ch; draw(true); return; }
      const chip = e.target.closest('[data-chip]');
      if (chip) {
        const text = chip.dataset.chip;
        if (/…$/.test(text)) { const i = el.querySelector('.cs-input'); i.value = text.replace(/…$/, ' '); i.focus(); } else send(text);
      }
    });
    el.querySelector('.cs-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const i = el.querySelector('.cs-input');
      send(i.value);
      i.value = '';
    });
  }

  root.Chat = {
    // Called by the app whenever it redraws. ctx: { store, code, me, mode, teamName, color, isBoard, center, toast, sound, show }
    update(c) {
      ctx = c;
      if (!c || !c.code || !c.store || !c.store.chat) { if (el) el.hidden = true; return; }
      connect(c);
      const showWidget = !!(c.me && c.show);
      if (showWidget && !el) build();
      if (el) {
        el.hidden = !showWidget;
        const sig = [c.me && c.me.team, c.mode, c.teamName].join('|');
        if (sig !== lastSeenRender) { lastSeenRender = sig; tab = null; }
        el.querySelector('.cs-chips').innerHTML = quickChips().map((q) => `<button type="button" data-chip="${esc(q)}">${esc(q)}</button>`).join('');
        draw();
      }
    },
    resync: hello,
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && conn) hello(); });
})(window);
