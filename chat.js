/* Chat assistant: the panel, word prediction and suggestions. Answers come from brain.js. */
(() => {
  const brain = window.UlisBrain;
  const page = window.ulis;
  if (!brain || !page) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 1099px)');

  // English mode (cookie set by the language buttons): show the hand-made English text; search keeps using the Vietnamese.
  // It also switches on for a single English question (see lang.js), so the page can stay Vietnamese.
  const PAGE_EN = /googtrans=\/vi\/en/.test(document.cookie) && window.ULIS_CHAT_EN;
  let EN = PAGE_EN;
  const LANG = window.UlisLang;
  // Texts the English chat needs that chat-en.js does not have yet
  Object.assign(window.ULIS_CHAT_EN || (window.ULIS_CHAT_EN = {}), {
    'Chỉ đường trên bản đồ': 'Show the route on the map',
    'Xem trên bản đồ': 'Show on the map',
    'Nội dung liên quan:': 'Related topics:',
    'Một số câu hỏi thường gặp:': 'Common questions:',
    'Nội dung có thể liên quan:': 'You may also be interested in:',
    'Sổ tay chưa có thông tin về nội dung này.': 'The handbook has no information on this.',
    'Chưa xác định được nội dung cần tra cứu. Sinh viên vui lòng chọn một trong các câu hỏi sau:': 'I could not tell what you are looking for. Please pick one of these questions:',
    'Sinh viên vui lòng hỏi ngắn gọn hơn hoặc dùng từ khóa như “học phí”, “BHYT”. Mọi vướng mắc ngoài sổ tay, Sinh viên liên hệ đường dây nóng của Trường: (84 - 24) 3754 7269.': 'Please ask more briefly or use keywords such as “tuition” or “insurance”. For anything outside the handbook, call the school hotline: (84 - 24) 3754 7269.',
    'Xem thủ tục một cửa': 'See the one-stop procedures',
  });
  const T = (s) => (EN && typeof s === 'string' && EN[s]) || s;
  const tr = (vi, en) => (EN ? en : vi);
  // Rotating phrases for small talk
  let turn = Math.floor(Math.random() * 9);
  const rotate = (list) => list[turn++ % list.length];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = T(text);
    return n;
  };
  const svg = (inner, cls) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    n.setAttribute('viewBox', '0 0 24 24');
    n.setAttribute('aria-hidden', 'true');
    if (cls) n.setAttribute('class', cls);
    n.innerHTML = inner;
    return n;
  };
  const BUBBLE = '<path d="M5 5h14a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7l-5 4v-4H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z"/>';

  // Bold text between ** pairs, no HTML injected.
  // Web addresses become real links
  function withLinks(node, text) {
    text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/).forEach((bit, i) => {
      if (!(i % 2)) { if (bit) node.append(document.createTextNode(bit)); return; }
      // Long document addresses are shown short: site + file name, the full address stays in the link
      let label = bit;
      try {
        const u = new URL(bit);
        const tail = decodeURIComponent(u.pathname.replace(/\/$/, '').split('/').pop() || '');
        if (bit.length > 50) label = `${u.host.replace(/^www\./, '')}${tail ? ` › ${tail.length > 34 ? `${tail.slice(0, 33)}…` : tail}` : ''}`;
      } catch { /* keep the raw address */ }
      const link = el('a', '', label);
      link.href = bit;
      link.title = bit;
      link.target = '_blank';
      link.rel = 'noopener';
      link.style.overflowWrap = 'anywhere';
      node.append(link);
    });
  }
  function richText(parent, text) {
    T(text).split('**').forEach((part, i) => {
      if (!part) return;
      const node = i % 2 ? el('strong') : parent;
      withLinks(node, part);
      if (i % 2) parent.append(node);
    });
  }

  /* Build the panel */
  const launcher = el('button', 'chat-open');
  launcher.type = 'button';
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.append(svg(BUBBLE), el('span', '', 'Hỏi trợ lý'));

  const panel = el('section', 'chat');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', T('Trợ lý tra cứu sổ tay'));

  const head = el('header', 'chat__head');
  const ava = svg('<rect width="32" height="32" x="-4" y="-4" fill="none"/>', 'chat__ava');
  ava.setAttribute('viewBox', '0 0 32 32');
  ava.innerHTML = '<rect width="32" height="32" rx="9" fill="#27497A"/><path d="M7 11a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6.5L10 25.5V21a3.6 3.6 0 0 1-3-4z" fill="#D97706"/>';
  const title = el('div');
  title.append(el('b', '', 'Trợ lý Sổ tay ULIS'), el('small', '', 'Tra cứu thông tin trong sổ tay'));
  const closeBtn = el('button', 'chat__x');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', T('Đóng trợ lý'));
  closeBtn.append(svg('<path d="M6 6l12 12M18 6 6 18"/>'));
  head.append(ava, title, closeBtn);

  const log = el('div', 'chat__log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  log.setAttribute('aria-label', T('Cuộc trò chuyện'));

  const sug = el('div', 'chat__sug');
  const wordsRow = el('div', 'chat__words');
  const qList = el('ul', 'chat__qs');
  qList.id = 'chat-qs';
  qList.setAttribute('role', 'listbox');
  qList.setAttribute('aria-label', T('Gợi ý câu hỏi'));
  sug.append(wordsRow, qList);

  const form = el('form', 'chat__form');
  form.setAttribute('autocomplete', 'off');
  const field = el('div', 'chat__field');
  const ghost = el('div', 'chat__ghost');
  ghost.setAttribute('aria-hidden', 'true');
  const input = el('input');
  input.type = 'text';
  input.id = 'chat-input';
  input.placeholder = T('Nhập câu hỏi về Portal, học phí, tòa nhà…');
  input.setAttribute('aria-label', T('Câu hỏi của bạn'));
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'both');
  input.setAttribute('aria-controls', 'chat-qs');
  input.setAttribute('aria-expanded', 'false');
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = 140;
  field.append(ghost, input);
  const send = el('button', 'chat__send');
  send.type = 'submit';
  send.setAttribute('aria-label', T('Gửi'));
  send.append(svg('<path d="M4 12h15M13 6l6 6-6 6"/>'));
  form.append(field, send);

  const note = el('p', 'chat__note', 'Lưu ý: Đây là trợ lý tự động trả lời theo nội dung sổ tay, không phải cán bộ Nhà trường. Với việc quan trọng, Sinh viên cần xác nhận lại qua kênh chính thức.');
  panel.append(head, log, sug, form, note);
  document.body.append(panel, launcher);

  /* Conversation */
  let busy = false;
  let idle = brain.starters;
  let active = -1;
  let shown = [];
  let ghostWord = null;

  const toBottom = () => { log.scrollTo({ top: log.scrollHeight, behavior: reduce.matches ? 'auto' : 'smooth' }); };

  function bubble(who) {
    const m = el('div', `msg msg--${who}`);
    log.append(m);
    return m;
  }

  function goButtons(parent, go) {
    if (!go || !go.length) return;
    const row = el('div', 'msg__go');
    go.forEach((g) => {
      if (g.map) {
        const b = el('button', '', g.t);
        b.type = 'button';
        b.addEventListener('click', () => {
          const m = window.ulisMap;
          const p = m && m.findPlace(g.map);
          if (!p) return;
          if (narrow.matches) close(false);
          m.show(null, p.id);
        });
        row.append(b);
      } else if (g.href) {
        const a = el('a', '', g.t);
        a.href = g.href;
        a.target = '_blank';
        a.rel = 'noopener';
        row.append(a);
      } else {
        const b = el('button', '', g.t);
        b.type = 'button';
        b.addEventListener('click', () => {
          if (narrow.matches) close(false);
          page.jump(g.h, g.place);
        });
        row.append(b);
      }
    });
    parent.append(row);
  }

  function followUps(parent, entries, label) {
    const list = entries.filter(Boolean);
    if (!list.length) return;
    parent.append(el('p', '', label));
    const row = el('div', 'msg__go');
    list.forEach((e) => {
      const b = el('button', '', e.q);
      b.type = 'button';
      b.addEventListener('click', () => submit(e.q, true));
      row.append(b);
    });
    parent.append(row);
  }

  function botSay(build) {
    busy = true;
    const m = bubble('bot');
    const dots = el('span', 'dots');
    dots.setAttribute('aria-label', T('Đang trả lời'));
    dots.append(el('i'), el('i'), el('i'));
    m.append(dots);
    toBottom();
    setTimeout(() => {
      m.textContent = '';
      build(m);
      busy = false;
      toBottom();
      refresh();
    }, reduce.matches ? 0 : 420);
  }

  // Building codes like B2 or C3 are answered from the campus table on this page.
  function placeAnswer(text) {
    const code = brain.wordsOf(text).find((w) => /^[a-gk]\d$/.test(w));
    if (!code) return null;
    const found = page.places.filter((p) => {
      const names = p.name.split(/[\s()]+/).map((x) => brain.norm(x));
      const range = p.name.match(/([A-Z])(\d)-[A-Z](\d)/);
      if (range && code[0] === range[1].toLowerCase() && +code[1] >= +range[2] && +code[1] <= +range[3]) return true;
      return names.includes(code);
    });
    return found.length ? { code: code.toUpperCase(), found } : null;
  }


  // "từ X đến Y" and "X ở đâu" are answered by the campus map
  function mapAnswer(text) {
    const map = window.ulisMap;
    if (!map) return null;
    const n = brain.norm(text);
    const both = n.match(/(?:^|\s)tu\s+(.+?)\s+(?:den|toi|qua|sang)\s+(.+)$/);
    if (both) {
      const a = map.findPlace(both[1]);
      const b = map.findPlace(both[2]);
      if (a && b && a !== b) return { from: a, to: b };
    }
    if (/\b(chi duong|duong (di|den|toi)|di den|di toi|o dau|tim)\b/.test(n) && !/\b(mat khau|hoc phan|diem|bao hiem|email)\b/.test(n)) {
      const p = map.findPlace(text);
      if (p) return { to: p };
    }
    return null;
  }

  // Small talk: greetings, thanks, "who are you" and goodbyes get a human reply instead of "not found"
  function chitchat(text) {
    const n = brain.norm(text).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    const w = n.split(' ');
    if (w.length > 6) return null;
    if ((/^(chao|hello|hi|hey|alo|hallo|xin|yo|good)$/.test(w[0]) && w.length <= 4)) return { k: 'hi' };
    if (/\b(cam on|camon|thanks|thank you|thank|cam ta|tks|thx)\b/.test(n)) return { k: 'thanks' };
    if (/\b(ban la ai|ban la bot|ban ten gi|may la ai|bot a|ban la gi|who are you|what are you|your name)\b/.test(n)) return { k: 'who' };
    if (/\b(ban khoe khong|khoe khong|how are you)\b/.test(n)) return { k: 'how' };
    if (/^(bye|tam biet|hen gap lai|bai bai|pp)$/.test(n)) return { k: 'bye' };
    if (/^(ok|oke|okay|okie|da|vang|u|uh|duoc roi|da hieu|hieu roi|hay qua|tot qua|tuyet)$/.test(n)) return { k: 'ok' };
    return null;
  }
  const CHAT_LINES = {
    hi: [['Trợ lý Sổ tay ULIS xin chào Sinh viên.', 'Sinh viên cần tra cứu nội dung nào: học phí, đăng ký học phần hay đường đi trong trường?']],
    thanks: [['Trợ lý luôn sẵn sàng hỗ trợ. Sinh viên có thể tiếp tục gửi câu hỏi.']],
    who: [['Đây là trợ lý tự động của Sổ tay ULIS, do sinh viên thực hiện, không phải cán bộ Nhà trường.', 'Trợ lý hỗ trợ tra cứu: Portal, học phí, BHYT, phòng ban, đường đi trong khuôn viên.']],
    how: [['Cảm ơn Sinh viên đã hỏi thăm. Sinh viên cần tra cứu nội dung nào trong sổ tay?']],
    bye: [['Chúc Sinh viên học tập tốt.']],
    ok: [['Sinh viên có thể tiếp tục gửi câu hỏi nếu cần.']],
  };
  const CHAT_EN = {
    hi: ['Hi there! I am the ULIS Handbook assistant.', 'What do you need: tuition, course registration, or directions around campus?'],
    thanks: ['You are welcome! Ask me anything else you need.'],
    who: ['I am the ULIS Handbook assistant, made by students, not a school staff member.', 'I search the handbook for you: Portal, tuition, BHYT, offices, routes around campus…'],
    how: ['I am doing well, thanks for asking! Is there anything in the handbook you need?'],
    bye: ['See you, good luck with your studies! Come back anytime.'],
    ok: ['Alright! Ask me again if you need anything.'],
  };

  function submit(raw, fromChip) {
    const text = raw.trim();
    if (!text || busy) return;
    input.value = '';
    // English question -> English answer (the handbook itself is Vietnamese, so search runs on the Vietnamese keywords).
    // A suggestion chip is Vietnamese text: it keeps whatever language the chat is already in.
    const asEn = !!PAGE_EN || (fromChip ? !!EN : !!(LANG && LANG.isEnglish(text)));
    EN = asEn ? (window.ULIS_CHAT_EN || {}) : false;
    const query = asEn && LANG && !PAGE_EN && !fromChip ? LANG.toVi(text) : text;
    bubble('me').textContent = fromChip ? T(text) : text;
    toBottom();
    idle = [];

    const chat = chitchat(text);
    // Short English small talk ("hello", "thanks") has no marker words, so spot it here
    if (chat && !asEn && /^(hello|hi|hey|thanks?|thank you|thx|bye|good (morning|afternoon|evening)|who are you|how are you|what are you)\b/i.test(text)) EN = window.ULIS_CHAT_EN || {};
    if (chat) {
      botSay((m) => {
        const lines = EN ? CHAT_EN[chat.k] : rotate(CHAT_LINES[chat.k]);
        lines.forEach((t) => { const p = el('p'); p.textContent = t; m.append(p); });
        if (chat.k === 'hi' || chat.k === 'who') followUps(m, brain.starters.slice(0, 3), 'Một số câu hỏi thường gặp:');
      });
      return;
    }

    const route = mapAnswer(query);
    if (route) {
      botSay((m) => {
        const loc = (p) => `**${p.name}**${p.note ? ` (${p.note})` : ''}`;
        richText(m, route.from
          ? tr(`Đường đi từ ${loc(route.from)} đến ${loc(route.to)}: hai điểm và lối đi bộ đã được đánh dấu trên bản đồ.`, `Sure! From ${loc(route.from)} to ${loc(route.to)}: I marked both points and drew the walking route on the map.`)
          : tr(`Vị trí ${loc(route.to)} đã được đánh dấu trên bản đồ khuôn viên.`, `I marked ${loc(route.to)} on the campus map for you.`));
        const row = el('div', 'msg__go');
        const b = el('button', '', route.from ? 'Chỉ đường trên bản đồ' : 'Xem trên bản đồ');
        b.type = 'button';
        b.addEventListener('click', () => {
          if (narrow.matches) close(false);
          window.ulisMap.show(route.from ? route.from.id : null, route.to.id);
        });
        row.append(b);
        m.append(row);
      });
      return;
    }

    const place = placeAnswer(query);
    if (place) {
      botSay((m) => {
        const first = place.found[0];
        const list = place.found.slice(0, 4).map((p) => `${p.name} (${p.area})`).join('; ');
        richText(m, tr(`Thông tin về **${place.code}** trong sổ tay: ${list}.`, `**${place.code}** is in the handbook: ${list}.`));
        goButtons(m, [{ t: 'Xem trên bản đồ', h: 'ban-do', place: first.name }]);
      });
      return;
    }

    if (AI_ON) { aiSay(text, () => localAnswer(query)); return; }
    localAnswer(query);
  }

  // Real AI answer through the Netlify function; any failure falls back to the keyword answers below.
  // Where the AI function lives: same site by default, or another host named in <meta name="ulis-api"> (GitHub Pages has no functions)
  const API = (document.querySelector('meta[name="ulis-api"]') || {}).content || '';
  const KEY = window.ULIS_GEMINI_KEY || '';
  const AI_ON = /^https?:$/.test(location.protocol) && (KEY || API || !/\.github\.io$/.test(location.hostname) && location.hostname !== 'chanvokiem.id.vn') && !/[?&]noai/.test(location.search);
  const aiHistory = [];
  // With a key in ai-key.js (hosts with no server) the page asks Gemini itself; otherwise it uses the site function
  let handbookText = null;
  function askAI(msgs, signal) {
    if (!KEY) {
      return fetch(API || '/api/hoi', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, body: JSON.stringify({ messages: msgs, lang: EN ? 'en' : 'vi' }) })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    }
    const book = handbookText ? Promise.resolve(handbookText) : fetch('handbook.txt').then((r) => (r.ok ? r.text() : Promise.reject(new Error('handbook')))).then((t) => (handbookText = t));
    return book.then((hb) => {
      const rules = window.ULIS_AI_RULES || '';
      const en = EN ? '\n\nThe student wrote in English: reply entirely in English (keep Vietnamese names of offices, buildings and documents, with a short English gloss). Same rules otherwise.' : '';
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${rules}${en}\n\nSỔ TAY:\n${hb}` }] },
          contents: msgs.slice(-8).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content).slice(0, 600) }] })),
          generationConfig: { maxOutputTokens: 1400, temperature: 0.3 },
        }),
      }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => ({ answer: ((d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) || []).map((p) => p.text || '').join(' ').trim() }));
    });
  }
  function aiSay(text, fallback) {
    busy = true;
    const m = bubble('bot');
    const dots = el('span', 'dots');
    dots.setAttribute('aria-label', T('Đang trả lời'));
    dots.append(el('i'), el('i'), el('i'));
    m.append(dots);
    toBottom();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    const msgs = [...aiHistory, { role: 'user', content: text }];
    askAI(msgs, ctrl.signal)
      .then((d) => {
        if (!d.answer) throw new Error('empty');
        clearTimeout(timer);
        aiHistory.push({ role: 'user', content: text }, { role: 'assistant', content: d.answer });
        if (aiHistory.length > 8) aiHistory.splice(0, 2);
        m.textContent = '';
        d.answer.replace(/^#+\s*/gm, '').split(/\n+/).forEach((line) => {
          if (!line.trim()) return;
          const p = el('p');
          richText(p, line.replace(/^[-*]\s+/, '• '));
          m.append(p);
        });
        const P = window.UlisPassages;
        const ps = P && P.search(text, 3);
        if (ps && ps.hits && ps.hits.length && ps.confident) goButtons(m, [{ t: tr('Xem trong sổ tay', 'Open in the handbook'), h: ps.top.u.id }]);
        m.append(el('p', 'msg__fine', tr('Lưu ý: Câu trả lời do AI tổng hợp từ sổ tay, có thể sai sót. Với việc quan trọng, Sinh viên cần xác nhận qua kênh chính thức của Trường.', 'AI answer based on the handbook; it can be wrong. For anything important, ask the official school channels.')));
        busy = false;
        toBottom();
        refresh();
      })
      .catch(() => {
        clearTimeout(timer);
        m.remove();
        busy = false;
        fallback();
      });
  }

  function localAnswer(text) {
    const r = brain.ask(text);
    const P = window.UlisPassages;
    const ps = P && P.search(text, 5);
    // Hand-written answer or a passage straight from the handbook? Keep the written one when it agrees with the page text.
    let usePassage = false;
    if (ps && ps.confident && !(ps.unknown.length && r.kind !== 'answer')) {
      if (r.kind !== 'answer' || r.cov < 0.6) usePassage = true;
      else {
        const g = r.entry.go && r.entry.go[0] && r.entry.go[0].h && document.getElementById(r.entry.go[0].h);
        const box = g && (g.closest('.block, section') || g);
        const agree = !box || ps.hits.slice(0, 3).some((h) => box.contains(h.u.el));
        usePassage = !agree && !(r.score >= 7 && r.cov >= 0.99) && P.qCover(r.entry, text) < 0.99 && (ps.rel >= 0.85 || (ps.rel >= 0.75 && P.entryCover(r.entry, text) < 0.4));
      }
    }
    if (usePassage) {
      botSay((m) => {
        m.append(el('p', 'msg__lead', tr('Nội dung trong sổ tay:', 'I found this in the handbook:')));
        P.excerpt(ps.top).forEach((line) => { const p = el('p'); richText(p, line); m.append(p); });
        const heads = [];
        const seen = new Set([ps.top.u.head]);
        ps.hits.slice(1).forEach((h) => { if (!seen.has(h.u.head) && heads.length < 2 && h.s >= ps.top.s * 0.5) { seen.add(h.u.head); heads.push(h); } });
        goButtons(m, [{ t: tr('Xem đoạn này trong sổ tay', 'Open this in the handbook'), h: ps.top.u.id }, ...heads.map((h) => ({ t: h.u.head.split(' › ').pop().slice(0, 40), h: h.u.id }))]);
        m.append(el('p', 'msg__fine', tr('Nếu chưa đúng nội dung cần tra cứu, Sinh viên vui lòng dùng từ khóa cụ thể hơn.', 'If this is not what you meant, try more specific keywords.')));
      });
      return;
    }
    botSay((m) => {
      if (r.kind === 'answer') {
        const head = el('p'); head.append(el('strong', '', r.entry.q)); m.append(head);
        r.entry.a.forEach((line) => { const p = el('p'); richText(p, line); m.append(p); });
        goButtons(m, r.entry.go);
        const next = (r.entry.next || []).map(brain.byId);
        const more = r.others.filter((o) => !(r.entry.next || []).includes(o.id));
        followUps(m, [...more, ...next].slice(0, 3), 'Nội dung liên quan:');
        return;
      }
      if (r.kind !== 'answer' && ps && ps.unknown && ps.unknown.length) {
        m.append(el('p', '', tr(`Sổ tay chưa có nội dung về “${ps.unknown[0]}”. Sinh viên vui lòng diễn đạt cách khác hoặc xem các mục gần nhất:`, `I could not find anything about “${ps.unknown[0]}” in the handbook. Try other words, or look at these related topics:`)));
        followUps(m, r.others, '');
        return;
      }
      if (r.kind === 'maybe') {
        m.append(el('p', '', 'Chưa xác định được nội dung cần tra cứu. Sinh viên vui lòng chọn một trong các câu hỏi sau:'));
        followUps(m, r.others, '');
        return;
      }
      const fix = brain.correct(text);
      m.append(el('p', '', 'Sổ tay chưa có thông tin về nội dung này.'));
      m.append(el('p', '', 'Sinh viên vui lòng hỏi ngắn gọn hơn hoặc dùng từ khóa như “học phí”, “BHYT”. Mọi vướng mắc ngoài sổ tay, Sinh viên liên hệ đường dây nóng của Trường: (84 - 24) 3754 7269.'));
      followUps(m, fix ? [] : r.others.length ? r.others : brain.starters.slice(0, 3), 'Nội dung có thể liên quan:');
      if (fix) {
        const row = el('div', 'msg__go');
        const b = el('button', '', `Ý bạn là: ${fix}`);
        b.type = 'button';
        b.addEventListener('click', () => submit(fix));
        row.append(b);
        m.append(row);
      }
    });
  }

  /* Suggestions and word prediction */
  function highlight(li, text) {
    li.textContent = text;
  }

  function refresh() {
    const text = input.value;
    const atEnd = input.selectionStart === text.length;

    // Word chips: finish the current word, or predict the next one
    wordsRow.textContent = '';
    // Word prediction and spelling help are Vietnamese only; English input just gets matching question suggestions
    const typedEn = !PAGE_EN && !!(LANG && text.trim() && LANG.isEnglish(text));
    const preds = text.trim() && !typedEn ? brain.complete(text) : [];
    const fix = text.trim() && !typedEn ? brain.correct(text) : null;
    if (preds.length || fix) {
      wordsRow.append(el('span', '', fix && !preds.length ? 'Sửa chính tả:' : 'Đoán từ:'));
      preds.forEach((p) => {
        const b = el('button', '', p.word);
        b.type = 'button';
        b.addEventListener('click', () => { input.value = `${p.before}${p.word} `; input.focus(); refresh(); });
        wordsRow.append(b);
      });
      if (fix) {
        const b = el('button', 'fix', `Ý bạn là: ${fix}`);
        b.type = 'button';
        b.addEventListener('click', () => { input.value = fix; input.focus(); refresh(); });
        wordsRow.append(b);
      }
    }

    // Ghost text inside the field for the best guess
    ghost.textContent = '';
    ghostWord = null;
    const best = preds[0];
    if (best && atEnd) {
      const rest = best.tail ? (best.word.toLowerCase().startsWith(best.tail.toLowerCase()) ? best.word.slice(best.tail.length) : '') : best.word;
      if (rest) {
        ghostWord = `${best.before}${best.tail ? best.tail + rest : best.word}`;
        const pre = el('span', 'pre', text);
        ghost.append(pre, el('span', 'g', rest), el('span', 'tab', 'Tab'));
      }
    }

    // Question list
    qList.textContent = '';
    shown = text.trim() ? brain.suggest(typedEn ? LANG.toVi(text) : text, 4) : idle.filter(Boolean).slice(0, 4);
    active = -1;
    shown.forEach((e, i) => {
      const li = el('li');
      li.id = `chat-q-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      highlight(li, T(e.q));
      li.addEventListener('mousedown', (ev) => ev.preventDefault());
      li.addEventListener('click', () => submit(e.q, true));
      qList.append(li);
    });
    input.setAttribute('aria-expanded', String(shown.length > 0));
    input.removeAttribute('aria-activedescendant');
  }

  function mark() {
    [...qList.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    if (active >= 0) input.setAttribute('aria-activedescendant', `chat-q-${active}`);
    else input.removeAttribute('aria-activedescendant');
  }

  input.addEventListener('input', refresh);
  input.addEventListener('click', refresh);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!shown.length) return;
      e.preventDefault();
      const n = shown.length;
      active = e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n;
      mark();
    } else if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && input.selectionStart === input.value.length)) {
      if (ghostWord) {
        e.preventDefault();
        input.value = `${ghostWord} `;
        refresh();
      }
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      submit(shown[active].q, true);
    }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(input.value); });

  /* Open and close */
  function open() {
    if (!panel.hidden) return;
    panel.hidden = false;
    launcher.hidden = true;
    if (!log.children.length) {
      botSay((m) => {
        const p = el('p');
        richText(p, '**Trợ lý Sổ tay ULIS xin chào Sinh viên.** Trợ lý hỗ trợ tra cứu về Portal, học phí, phòng ban, đường đi trong trường.');
        m.append(p);
        m.append(el('p', '', 'Sinh viên nhập câu hỏi (có thể không dấu) hoặc chọn một gợi ý bên dưới.'));
      });
    }
    refresh();
    input.focus();
  }

  function close(returnFocus = true) {
    panel.hidden = true;
    launcher.hidden = false;
    if (returnFocus) launcher.focus();
  }

  launcher.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) close();
  });
})();
