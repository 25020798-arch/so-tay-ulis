(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* lasts for this visit */ } },
  };

  /* ---- Source / update note on each page ---- */
  const NOTES = {
    'co-cau-to-chuc': ['', ''],
    'portal-guide': ['', ''],
    'ho-tro-sinh-vien': ['warn', ''],
    'doi-song-sinh-vien': ['', ''],
    'quy-che-hoc-vu': ['warn', ''],
  };
  Object.entries(NOTES).forEach(([id, [kind]]) => {
    const body = $(`#${id} .unit__body`);
    if (!body) return;
    const p = document.createElement('p');
    p.className = `unit__source${kind ? ' unit__source--warn' : ''}`;
    p.innerHTML = '<b>Nguồn:</b> Sổ tay sinh viên ULIS 2026 và các trang chính thức của Trường. <b>Cập nhật:</b> 01/11/2026.'
      + (kind ? ' Học phí, học bổng và quy định có thể thay đổi: hãy kiểm tra lại thông báo mới nhất trên website Trường.' : '');
    body.prepend(p);
  });

  /* ---- Fold long blocks into open/close cards ---- */
  $$('.unit__body').forEach((body) => {
    const blocks = $$(':scope > .block', body).filter((b) => b.querySelector(':scope > h3'));
    if (!blocks.length) return;
    blocks.forEach((b, i) => {
      const h3 = $(':scope > h3', b);
      const det = document.createElement('details');
      det.className = 'fold block';
      det.open = blocks.length <= 2 || i === 0;
      const sum = document.createElement('summary');
      sum.append(h3);
      const inner = document.createElement('div');
      inner.className = 'fold__body';
      while (b.firstChild) inner.append(b.firstChild);
      det.append(sum, inner);
      b.replaceWith(det);
    });
    if (false) {
      const bar = document.createElement('div');
      bar.className = 'foldbar';
      bar.innerHTML = '<button type="button" data-fold="open">Mở tất cả</button><button type="button" data-fold="close">Thu gọn tất cả</button>';
      const first = $('.fold', body);
      first.before(bar);
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-fold]');
        if (!b) return;
        $$('.fold', body).forEach((d) => { d.open = b.dataset.fold === 'open'; });
      });
    }
  });

  /* ---- Tool bar slides in once the banner is out of view ---- */
  (() => {
    const mnav = $('.mnav');
    if (!mnav) return;
    const strip = $('.topstrip'), banner = $('.banner');
    const limit = () => (strip ? strip.offsetHeight : 0) + (banner ? banner.offsetHeight : 0);
    const upd = () => document.body.classList.toggle('hd-on', window.scrollY > limit());
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  })();

  /* ---- One page at a time ---- */
  const views = $$('#home, section.unit');
  views.forEach((v) => { v.dataset.view = ''; });
  const navLinks = $$('.mnav__list > li > a');
  const crumbs = $('[data-crumbs]');
  const crumbNow = $('[data-crumb-now]');
  const bar = () => ($('.mnav') ? $('.mnav').offsetHeight : 52) + ($('#hd') ? $('#hd').offsetHeight : 0);
  let current = null;

  function viewOf(id) {
    const el = document.getElementById(id);
    return el ? el.closest('[data-view]') : null;
  }

  function showView(v) {
    if (!v || v === current) return;
    current = v;
    views.forEach((x) => { x.hidden = x !== v; });
    navLinks.forEach((a) => {
      if (a.dataset.sec === `#${v.id}`) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const isHome = v.id === 'home';
    if (crumbs) crumbs.hidden = isHome;
    if (!isHome) {
      const h = $('.opener h2', v);
      if (crumbNow) crumbNow.textContent = h ? h.textContent : '';
    }
    window.dispatchEvent(new Event('resize'));
  }

  function openFolds(el) {
    let d = el && el.closest('details');
    while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); }
  }

  // Show the right page and open the fold, without scrolling (used by search and the chatbot too).
  window.ulisShow = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    showView(viewOf(id));
    openFolds(el);
  };

  function route(scroll) {
    const id = decodeURIComponent(location.hash.slice(1)) || 'home';
    const el = document.getElementById(id);
    const v = el ? viewOf(id) : null;
    if (!el || (!v && id !== 'main-content' && !el.closest('footer'))) { showView($('#home')); if (scroll) window.scrollTo(0, 0); return; }
    if (v) showView(v);
    openFolds(el);
    if (!scroll) return;
    if (el === v) {
      const main = $('#main-content');
      window.scrollTo({ top: Math.max(0, main.getBoundingClientRect().top + scrollY - bar() - 4), behavior: 'auto' });
    } else {
      el.scrollIntoView();
      if (el.matches('h3, h2')) el.focus({ preventScroll: true });
    }
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (window.ulisOpenFinder) window.ulisOpenFinder(''); }
  });
  window.addEventListener('hashchange', () => route(true));
  route(true);

  /* ---- Back to top ---- */
  (() => {
    const btn = $('[data-totop]');
    if (!btn) return;
    const upd = () => { btn.hidden = scrollY < 500; };
    addEventListener('scroll', upd, { passive: true });
    upd();
    btn.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  })();

  /* ---- Home search and year picker ---- */
  (() => {
    const form = $('[data-home-search]');
    if (form && window.ulisOpenFinder) {
      form.addEventListener('submit', (e) => { e.preventDefault(); window.ulisOpenFinder($('input', form).value); });
      $$('[data-q]').forEach((b) => b.addEventListener('click', () => window.ulisOpenFinder(b.dataset.q)));
    }
    const LINKS = {
      1: [['Đăng nhập và đổi mật khẩu', '#dang-nhap'], ['Đăng ký học phần', '#hoc-vu'], ['Lưu ý khi dùng Portal', '#luu-y-portal'], ['Học phí', '#hoc-phi'], ['BHYT và VssID', '#bhyt'], ['Bản đồ khuôn viên', '#ban-do']],
      2: [['Học bổng', '#hoc-bong'], ['Điểm rèn luyện', '#ren-luyen'], ['Câu lạc bộ, Đoàn – Hội', '#doan-hoi'], ['Chuẩn đầu ra ngoại ngữ', '#chuan-dau-ra'], ['Xử lý học vụ', '#xu-ly-hoc-vu'], ['Trao đổi nước ngoài', '#trao-doi']],
      3: [['Chuẩn đầu ra ngoại ngữ', '#chuan-dau-ra'], ['Nghiên cứu khoa học', '#nckh'], ['Thực tập và việc làm', '#thuc-tap-viec-lam'], ['Trao đổi nước ngoài', '#trao-doi'], ['Bằng kép', '#bang-kep'], ['Các đề án', '#de-an']],
      4: [['Khóa luận và tốt nghiệp', '#tot-nghiep'], ['Thực tập và việc làm', '#thuc-tap-viec-lam'], ['Chuẩn đầu ra ngoại ngữ', '#chuan-dau-ra'], ['Xử lý học vụ', '#xu-ly-hoc-vu'], ['Bằng kép', '#bang-kep']],
    };
    const list = $('[data-yearlist]');
    const btns = $$('[data-year]');
    if (!list) return;
    function pick(y) {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.year === y)));
      list.textContent = '';
      LINKS[y].forEach(([t, h]) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = h; a.textContent = t;
        li.append(a); list.append(li);
      });
      store.set('so-tay-ulis-2026-year', y);
    }
    btns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.year)));
    const saved = store.get('so-tay-ulis-2026-year');
    if (saved && LINKS[saved]) pick(saved);
  })();

  /* ---- Language: English translates the whole page with Google Translate (needs internet) ---- */
  (() => {
    const btns = $$('[data-lang]');
    const host = location.hostname;
    const setCookie = (v) => {
      const base = `googtrans=${v}; path=/`;
      document.cookie = base;
      if (host.includes('.')) document.cookie = `${base}; domain=${host}`;
    };
    const clearCookie = () => {
      const past = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      document.cookie = past;
      if (host.includes('.')) document.cookie = `${past}; domain=${host}`;
    };
    const isEn = /(?:^|;\s*)googtrans=\/vi\/en/.test(document.cookie);
    let loadGoogle = () => {};
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === (isEn ? 'en' : 'vi'))));
    if (isEn) {
      document.documentElement.lang = 'en';
      document.body.classList.add('is-en');
      document.title = 'ULIS Student Handbook 2026 (unofficial)';
      // Hand-made English text (en.js) first; whatever it does not cover is left to Google Translate.
      const uiScript = document.createElement('script');
      uiScript.src = 'en-ui.js';
      uiScript.async = false;
      document.head.append(uiScript);
      const addScript = document.createElement('script');
      addScript.src = 'en-add.js';
      addScript.async = false;
      document.head.append(addScript);
      const newScript = document.createElement('script');
      newScript.src = 'en-new.js';
      newScript.async = false;
      document.head.append(newScript);
      const moreScript = document.createElement('script');
      moreScript.src = 'en-more.js';
      moreScript.async = false;
      document.head.append(moreScript);
      // Used by the search dialog (app.js) to show its hard-coded entries in English.
      window.ulisT = (s) => {
        const k = String(s).replace(/\s+/g, ' ').trim();
        const ui = window.ULIS_EN_UI || {};
        const d = window.ULIS_EN || {};
        return ui[k] || d[k] || k.replace(/^Tòa nhà /, 'Building ').replace(/^Nhà /, 'Building ');
      };
      const dictScript = document.createElement('script');
      dictScript.src = 'en.js';
      dictScript.async = false;
      dictScript.onload = () => {
        const dict = window.ULIS_EN || {};
        const warn = ' Học phí, học bổng và quy định có thể thay đổi: hãy kiểm tra lại thông báo mới nhất trên website Trường.';
        const base = 'Nguồn: Sổ tay sinh viên ULIS 2026 và các trang chính thức của Trường. Cập nhật: 01/11/2026.';
        const extra = {
          'Mở tất cả': 'Open all', 'Thu gọn tất cả': 'Collapse all',
          [base]: 'Source: ULIS Student Handbook 2026 and the school\'s official pages. Updated: 01/11/2026.',
          [base + warn]: 'Source: ULIS Student Handbook 2026 and the school\'s official pages. Updated: 01/11/2026. Fees, scholarships and rules can change: check the latest notice on the school website.',
        };
        const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const lookup = (s) => { const k = s.replace(/\s+/g, ' ').trim(); return extra[k] || (window.ULIS_EN_UI || {})[k] || dict[k]; };
        $$('body *').forEach((el) => {
          if (el.closest('script, style, #gt-el, .lang')) return;
          ['placeholder', 'aria-label', 'title'].forEach((a) => {
            const v = el.getAttribute(a);
            const t = v && lookup(v);
            if (t) el.setAttribute(a, t);
          });
          const t = lookup(el.textContent);
          if (!t) return;
          if (el.children.length) {
            const kid = el.children[0];
            const squeeze = (s) => s.replace(/\s+/g, ' ').trim();
            if (el.children.length === 1 && squeeze(kid.textContent) === squeeze(el.textContent)) return; // the child gets its own turn
            const simple = [...el.querySelectorAll('*')].every((c) => /^(A|B|STRONG|I|EM|SMALL|CODE|SPAN)$/.test(c.tagName) && !c.children.length);
            if (!simple) return;
            let head = '';
            let rest = t;
            const lead = el.firstChild;
            if (lead === kid && /^(B|STRONG)$/.test(kid.tagName) && /:$/.test(squeeze(kid.textContent))) {
              const i = t.indexOf(':');
              if (i > 0 && i < 60) { head = `<b>${esc(t.slice(0, i + 1))}</b>`; rest = t.slice(i + 1); }
            }
            let out = esc(rest);
            const links = [...el.querySelectorAll('a')];
            const lost = links.some((a) => !out.includes(esc(a.textContent.trim())));
            if (lost) return; // keep the Vietnamese rather than break a link
            links.forEach((a) => {
              const c = a.cloneNode(false);
              c.textContent = a.textContent.trim();
              out = out.replace(esc(c.textContent), c.outerHTML);
            });
            el.innerHTML = head + out;
            el.setAttribute('translate', 'no');
            el.classList.add('notranslate');
            return;
          }
          el.textContent = t;
          el.setAttribute('translate', 'no');
          el.classList.add('notranslate');
        });
        // Second pass: single text nodes next to links/bold (sentences with a link inside, small labels).
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach((n) => {
          const p = n.parentElement;
          if (!p || p.closest('script, style, #gt-el, .notranslate, [translate="no"]')) return;
          const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
          const t = m && m[2] && lookup(m[2]);
          if (t) n.nodeValue = m[1] + t + m[3];
        });
        const crumb = $('[data-crumb-now]');
        if (crumb && current && current.id !== 'home') { const h = $('.opener h2', current); crumb.textContent = h ? h.textContent : ''; }
        loadGoogle();
      };
      dictScript.onerror = () => loadGoogle();
      document.head.append(dictScript);
      // Google Translate skips text inside the SVG map, so translate its labels by hand.
      const MAP_EN = {
        'Hội trường NVĐ': 'Nguyen Van Dao Hall', 'HT Vũ Đình Liên': 'Vu Dinh Lien Hall', 'Nhà đa năng': 'Multipurpose hall',
        'Sân GDTC': 'Sports field', 'Nhà để xe': 'Parking', 'Nhà ăn SV': 'Canteen', 'Nhà A KTX': 'Dorm A', 'Nhà B KTX': 'Dorm B',
        'Nhà C KTX': 'Dorm C', 'Cổng chính': 'Main gate', 'Cổng 144': 'Gate 144',
      };
      const mapRoot = $('[data-map]');
      if (mapRoot) {
        let busy = false;
        const fix = () => {
          if (busy) return;
          busy = true;
          $$('svg text, svg tspan', mapRoot).forEach((t) => {
            if (t.children.length) return;
            const en = MAP_EN[t.textContent.trim()];
            if (en) t.textContent = en;
          });
          busy = false;
        };
        fix();
        new MutationObserver(fix).observe(mapRoot, { childList: true, subtree: true, characterData: true });
      }
      loadGoogle = () => {
        const holder = document.createElement('div');
        holder.id = 'gt-el';
        holder.hidden = true;
        document.body.append(holder);
        window.gtInit = () => new window.google.translate.TranslateElement({ pageLanguage: 'vi', includedLanguages: 'en', autoDisplay: false }, 'gt-el');
        const sc = document.createElement('script');
        sc.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit';
        document.head.append(sc);
      };
    }
    btns.forEach((b) => b.addEventListener('click', () => {
      const want = b.dataset.lang;
      if ((want === 'en') === isEn) return;
      if (want === 'en') setCookie('/vi/en'); else clearCookie();
      location.reload();
    }));
  })();

  /* ---- GPA sheet: course table, CPA and per-term GPA in one row, target GPA beside it ---- */
  // Same rules as the students' spreadsheet: 10-point score rounded to 1 decimal, then letter and 4-point value
  const SCALE = [[9, 'A+', 4], [8.5, 'A', 3.7], [8, 'B+', 3.5], [7, 'B', 3], [6.5, 'C+', 2.5], [5.5, 'C', 2], [5, 'D+', 1.5], [4, 'D', 1], [0, 'F', 0]];
  const num = (el) => parseFloat(String(el.value).replace(',', '.'));
  const round = (v, d) => Math.round(v * 10 ** d + 1e-7) / 10 ** d;
  const vn = (v, d) => v.toFixed(d).replace('.', ',');
  (() => {
    const root = $('[data-gpa]');
    if (!root) return;
    const termsBox = $('[data-gpa-terms]', root);
    const tabs = $$('[data-gpa-tab]', root);
    const side = $('[data-gpa-target]', root);
    const q = (a) => side.querySelector(a);
    const HINT = 'Tín chỉ đã tích lũy và CPA hiện tại tự lấy theo các bảng kỳ; gõ số vào ô để dùng số của bạn, xóa ô để quay lại tự động.';
    const ROWS = 6;
    let sheet = { cr: 0, g4: NaN };
    let year = 1;
    // One card per term, like the spreadsheet's term blocks: course, credits, score, letter, 4-point, then the term GPA at the foot
    function addRow(tbody) {
      const r = document.createElement('tr');
      r.className = 'gpa__row';
      r.innerHTML = '<td><input type="text" class="gpa__name" aria-label="Tên môn" placeholder="Tên môn"></td>'
        + '<td><input type="number" class="gpa__cr" min="0" max="20" step="1" inputmode="numeric" aria-label="Số tín chỉ" placeholder="TC"></td>'
        + '<td><input type="text" class="gpa__score" inputmode="decimal" aria-label="Điểm hệ 10" placeholder="Hệ 10"></td>'
        + '<td class="gpa__res gpa__letter">–</td><td class="gpa__res gpa__g4">–</td>'
        + '<td><button type="button" aria-label="Xóa môn này">×</button></td>';
      $('button', r).addEventListener('click', () => { r.remove(); calc(); });
      tbody.append(r);
    }
    for (let t = 1; t <= 8; t++) {
      const sec = document.createElement('section');
      sec.className = 'gpa__term';
      sec.dataset.term = t;
      sec.innerHTML = `<h4>Kỳ ${t}</h4><div class="gpa__scroll"><table class="gpa__tbl"><thead><tr><th scope="col">Môn học</th><th scope="col">TC</th><th scope="col">Điểm 10</th><th scope="col">Chữ</th><th scope="col">Hệ 4</th><th scope="col"><span class="sr-only">Xóa</span></th></tr></thead><tbody></tbody>`
        + `<tfoot><tr><th scope="row">GPA kỳ ${t}</th><td data-term-cr>0</td><td></td><td></td><td data-term-g4>–</td><td></td></tr></tfoot></table></div>`
        + '<button type="button" class="chip" data-term-add>+ Thêm môn</button>';
      const body = $('tbody', sec);
      for (let i = 0; i < ROWS; i++) addRow(body);
      $('[data-term-add]', sec).addEventListener('click', () => addRow(body));
      termsBox.append(sec);
    }
    function showYear(y) {
      year = y;
      tabs.forEach((b) => { const on = Number(b.dataset.gpaTab) === y; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      $$('.gpa__term', termsBox).forEach((s) => { s.hidden = Math.ceil(Number(s.dataset.term) / 2) !== y; });
    }
    tabs.forEach((b) => b.addEventListener('click', () => showYear(Number(b.dataset.gpaTab))));
    const sumUp = (list) => {
      const cr = list.reduce((t, x) => t + x.c, 0);
      return { cr, g4: list.reduce((t, x) => t + x.c * x.g4, 0) / cr, g10: list.reduce((t, x) => t + x.c * x.g10, 0) / cr };
    };
    const show = (list) => (list.length ? vn(round(sumUp(list).g4, 2), 2) : '–');
    function target() {
      // Credits done and current CPA come from the term tables unless the student types their own numbers
      const accBox = q('[data-t-acc]');
      const curBox = q('[data-t-cur]');
      accBox.placeholder = '70';
      curBox.placeholder = '2,80';
      // Filled in from the term tables until the student types a number of their own (clear the box to go back to automatic)
      const fill = (box, auto) => { if (!box.dataset.own) box.value = sheet.cr ? auto : ''; };
      fill(accBox, String(sheet.cr));
      fill(curBox, vn(round(sheet.g4, 2), 2));
      const pick = (box) => (box.value.trim() !== '' ? num(box) : NaN);
      const total = num(q('[data-t-total]'));
      const acc = pick(accBox);
      const cur = pick(curBox);
      const goal = num(q('[data-t-goal]'));
      const out = q('[data-t-out]');
      const note = q('[data-t-note]');
      const rem = total - acc;
      q('[data-t-left]').textContent = isFinite(rem) && rem >= 0 ? rem : '–';
      if (![cur, acc, total, goal].every(isFinite) || rem <= 0) {
        out.textContent = '–';
        note.textContent = isFinite(rem) && rem <= 0 ? 'Số tín chỉ đã tích lũy phải nhỏ hơn tổng tín chỉ cần tích lũy.' : HINT;
        return;
      }
      const need = (goal * total - cur * acc) / rem;
      out.textContent = vn(need, 2);
      note.textContent = need > 4 ? 'Vượt 4,00: mục tiêu này không thể đạt với số tín chỉ còn lại.' : need <= 0 ? 'Bạn đã đạt mục tiêu dù các môn còn lại điểm thấp.' : `Điểm hệ 4 trung bình cần đạt cho ${rem} tín chỉ còn lại.`;
    }
    function calc() {
      const list = [];
      $$('.gpa__term', termsBox).forEach((sec) => {
        const term = Number(sec.dataset.term);
        const mine = [];
        $$('.gpa__row', sec).forEach((r) => {
          const c = num($('.gpa__cr', r));
          const box = $('.gpa__score', r);
          const g10 = num(box);
          const valid = g10 >= 0 && g10 <= 10;
          box.toggleAttribute('aria-invalid', box.value.trim() !== '' && !valid);
          const grade = valid ? SCALE.find(([min]) => round(g10, 1) >= min) : null;
          $('.gpa__letter', r).textContent = grade ? grade[1] : '–';
          $('.gpa__g4', r).textContent = grade ? vn(grade[2], 1) : '–';
          if (c > 0 && grade) mine.push({ term, c, g10: round(g10, 1), g4: grade[2] });
        });
        list.push(...mine);
        $('[data-term-cr]', sec).textContent = mine.reduce((t, x) => t + x.c, 0);
        $('[data-term-g4]', sec).textContent = show(mine);
      });
      const all = sumUp(list);
      $('[data-gpa-out]', root).textContent = all.cr ? vn(round(all.g4, 2), 2) : '–';
      $('[data-gpa-out10]', root).textContent = all.cr ? vn(round(all.g10, 1), 1) : '–';
      $('[data-gpa-cr]', root).textContent = all.cr;
      // Summary: one line per year, with the running CPA up to the end of that year
      const tb = $('[data-gpa-sum]', root);
      tb.textContent = '';
      for (let y = 1; y <= 4; y++) {
        const inYear = list.filter((x) => Math.ceil(x.term / 2) === y);
        const cells = [`Năm ${y}`, String(inYear.reduce((t, x) => t + x.c, 0)), show(list.filter((x) => x.term === 2 * y - 1)), show(list.filter((x) => x.term === 2 * y)), show(inYear), inYear.length ? show(list.filter((x) => Math.ceil(x.term / 2) <= y)) : '–'];
        const tr = document.createElement('tr');
        if (y === year) tr.className = 'is-on';
        cells.forEach((v, i) => { const c = document.createElement(i ? 'td' : 'th'); if (!i) c.scope = 'row'; c.textContent = v; tr.append(c); });
        tr.addEventListener('click', () => { showYear(y); calc(); });
        tb.append(tr);
      }
      sheet = all;
      target();
    }
    termsBox.addEventListener('input', calc);
    termsBox.addEventListener('keydown', (e) => {
      // Enter moves down the same column, like a spreadsheet
      if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
      e.preventDefault();
      const tr = e.target.closest('tr');
      const col = [...tr.querySelectorAll('input')].indexOf(e.target);
      let next = tr.nextElementSibling;
      if (!next) { addRow(tr.parentElement); next = tr.nextElementSibling; }
      const box = next.querySelectorAll('input')[col];
      if (box) box.focus();
    });
    side.addEventListener('input', (e) => {
      if (e.target.matches('[data-t-acc], [data-t-cur]')) e.target.dataset.own = e.target.value.trim() !== '' ? '1' : '';
      target();
    });
    $('[data-gpa-clear]', root).addEventListener('click', () => { $$('.gpa__row input', termsBox).forEach((i) => { i.value = ''; }); calc(); });
    showYear(1);
    calc();
  })();

  /* ---- Foreign language filter ---- */
  (() => {
    const root = document.querySelector('[data-prog-filter]');
    if (!root) return;
    const btns = [...root.querySelectorAll('[data-prog]')];
    const rows = [...root.querySelectorAll('[data-prog-row]')];
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      rows.forEach((r) => { r.hidden = b.dataset.prog !== 'all' && !r.dataset.progRow.split(' ').includes(b.dataset.prog); });
    }));
  })();

  /* ---- Graduation checklist ---- */
  (() => {
    const list = document.querySelector('[data-checklist]');
    if (!list) return;
    const out = document.querySelector('[data-checklist-out]');
    const boxes = [...list.querySelectorAll('input')];
    list.addEventListener('change', () => {
      const n = boxes.filter((b) => b.checked).length;
      out.textContent = n === boxes.length ? 'Bạn đã tick đủ các điều kiện. Hãy đối chiếu lại trên Portal hoặc hỏi Văn phòng Khoa trước khi nộp hồ sơ.' : `Đã hoàn thành ${n}/${boxes.length} mục.`;
    });
  })();
  /* Stat cards open and jump to the matching detail block */
  (() => {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-open]');
      if (!a) return;
      const t = document.getElementById(a.dataset.open);
      if (!t) return;
      e.preventDefault();
      if (window.ulisShow) window.ulisShow(t.id);
      for (let d = t; d; d = d.parentElement && d.parentElement.closest('details')) if (d.tagName === 'DETAILS') d.open = true;
      t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      t.classList.remove('flash');
      void t.offsetWidth;
      t.classList.add('flash');
    });
  })();
})();
