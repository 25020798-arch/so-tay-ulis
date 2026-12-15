(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Diacritics are ignored: many students type without them.
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd').trim();
  const wordsOf = (s) => s.split(/[^a-z0-9]+/).filter(Boolean);
  const matches = (hay, words) => words.every((w) => hay.some((h) => h.startsWith(w)));
  const expandRange = (s) => s.replace(/([A-Z])(\d)-[A-Z](\d)/g, (m, l, a, b) => {
    const out = [m];
    for (let i = +a; i <= +b; i++) out.push(l + i);
    return out.join(' ');
  });

  function flash(el) {
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    el.addEventListener('animationend', () => el.classList.remove('flash'), { once: true });
  }

  // Scroll to a heading, focus it and flash it; optionally show a place in the campus table first.
  function jump(id, place) {
    if (place && lookup) lookup.show(place);
    if (window.ulisShow) window.ulisShow(id);
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView();
    if (target.matches('h3, h2')) { target.focus({ preventScroll: true }); flash(target); }
    history.replaceState(null, '', `#${id}`);
  }

  /* Campus lookup */
  const lookup = (() => {
    const root = $('[data-lookup]');
    if (!root) return null;
    const input = $('input', root);
    const chips = $$('[data-group]', root);
    const rows = $$('tbody tr', root);
    const status = $('.lookup__status', root);
    const places = rows.flatMap((row) => $$('li', row).map((li) => ({
      li,
      row,
      hay: wordsOf(norm(`${expandRange(li.textContent)} ${$('th', row).textContent} ${row.dataset.kw || ''}`)),
    })));
    let group = 'all';

    function apply() {
      const words = wordsOf(norm(input.value));
      let shown = 0;
      rows.forEach((row) => { row.hidden = true; });
      places.forEach(({ li, row, hay }) => {
        const inGroup = group === 'all' || row.dataset.row === group;
        const hit = matches(hay, words);
        const on = inGroup && hit;
        li.hidden = !on;
        li.classList.toggle('hit', on && words.length > 0);
        if (on) { row.hidden = false; shown++; }
      });
      root.toggleAttribute('data-empty', shown === 0);
      status.textContent = shown === 0
        ? `Không thấy “${input.value.trim()}” trong nhóm này. Thử tên tòa nhà như A1, B2, hoặc loại tiện ích như ký túc xá, nhà ăn; hoặc chọn nhóm Tất cả.`
        : words.length || group !== 'all' ? `Có ${shown} mục phù hợp.` : '';
    }

    input.addEventListener('input', apply);
    chips.forEach((chip) => chip.addEventListener('click', () => {
      group = chip.dataset.group;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      apply();
    }));

    return {
      places: places.map(({ li, row }) => ({ name: (li.firstChild ? li.firstChild.textContent : li.textContent), area: $('th', row).textContent })),
      show(name) {
        group = 'all';
        chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.group === 'all')));
        input.value = name;
        apply();
      },
    };
  })();

  /* Portal stepper */
  (() => {
    const root = $('[data-stepper]');
    if (!root) return;
    const rail = $('[role="tablist"]', root);
    const tabs = $$('[role="tab"]', root);
    const panels = $$('[role="tabpanel"]', root);

    function select(i, focus) {
      tabs.forEach((tab, n) => {
        const on = n === i;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        tab.toggleAttribute('data-past', n < i);
        panels[n].hidden = !on;
      });
      rail.style.setProperty('--fill', i / (tabs.length - 1));
      if (focus) tabs[i].focus();
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        select((to + tabs.length) % tabs.length, true);
      });
    });
    $$('[data-next]', root).forEach((btn, i) => btn.addEventListener('click', () => select(i + 1, true)));
    select(0);
  })();

  /* Copy buttons */
  $$('[data-copy]').forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = 'Đã chép';
      } catch {
        btn.textContent = 'Không chép được';
      }
      setTimeout(() => { btn.textContent = label; }, 1800);
    });
  });

  /* Review checklist, remembered in this browser */
  (() => {
    const KEY = 'so-tay-ulis-2026-review';
    const boxes = $$('[data-task]');
    if (!boxes.length) return;
    const counts = $$('[data-count]');
    const tally = $('[data-tally]');
    const cheers = $('[data-cheers]');
    const reset = $('[data-reset]');
    const list = $('[data-tasks]');
    $$('li', cheers).forEach((li, i) => li.style.setProperty('--i', i));

    function load() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
    }
    function save() {
      const done = boxes.filter((b) => b.checked).map((b) => b.dataset.task);
      try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* state stays for this visit */ }
    }
    function render() {
      const done = boxes.filter((b) => b.checked).length;
      const next = boxes.find((b) => !b.checked);
      counts.forEach((c) => { c.textContent = `${done}/${boxes.length}`; });
      boxes.forEach((b) => {
        const task = b.closest('.task');
        task.classList.toggle('is-done', b.checked);
        task.classList.toggle('is-now', b === next && done > 0);
      });
      tally.textContent = done === 0
        ? 'Tick từng bước khi làm xong, trang sẽ nhớ cho bạn.'
        : next ? `Bạn đang ở ${$('label', next.closest('.task')).textContent.split(' - ')[0]}.` : 'Bạn đã hoàn thành kế hoạch.';
      cheers.hidden = done !== boxes.length;
      reset.hidden = done === 0;
    }

    const saved = load();
    boxes.forEach((b) => {
      b.checked = saved.includes(b.dataset.task);
      b.addEventListener('change', () => {
        list.classList.remove('no-anim');
        cheers.classList.remove('no-anim');
        save();
        render();
      });
    });
    reset.addEventListener('click', () => {
      boxes.forEach((b) => { b.checked = false; });
      save();
      render();
      boxes[0].focus();
    });
    list.classList.add('no-anim');
    cheers.classList.add('no-anim');
    render();
  })();

  /* Current section in the bar and on the tabs */
  (() => {
    const links = $$('.bar__nav a, .tabs a');
    const sections = ['co-cau-to-chuc', 'portal-guide', 'ho-tro-sinh-vien', 'doi-song-sinh-vien', 'action-plan']
      .map((id) => document.getElementById(id)).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => {
          if ((a.getAttribute('data-sec') || a.getAttribute('href')) === `#${en.target.id}`) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach((s) => seen.observe(s));
  })();

  /* Finder */
  (() => {
    const dlg = $('#finder');
    const input = $('#finder-q');
    const list = $('#finder-list');
    if (!dlg || !dlg.showModal) return;

    const ENTRIES = [
      { t: 'Phòng Đào tạo và Người học', s: 'Phòng 105 - Nhà A1, 0945991689', g: 'Liên hệ', h: 'phong-dao-tao', k: 'p105 a1 diem bang diem tot nghiep canh bao hoc vu thoi khoa bieu chuan dau ra dtnh' },
      { t: 'Hỗ trợ sinh viên chính quy', s: 'Phòng 106 - Nhà A1, 024 6686 3316', g: 'Liên hệ', h: 'phong-dao-tao', k: 'p106 a1 quen mat khau tro giup' },
      { t: 'Bộ phận UPC', s: 'Phòng 400, tầng 4 nhà B2, 024 6296 6295', g: 'Liên hệ', h: 'upc', k: 'tu van tam ly suc khoe tinh than ap luc phat trien ca nhan b2 tang 4' },
      { t: 'Đường dây nóng Nhà trường', s: '(84 - 24) 3754 7269', g: 'Liên hệ', h: 'kenh-lien-he', k: 'hotline dien thoai so dien thoai' },
      { t: 'Email Nhà trường', s: 'dhnn@vnu.edu.vn', g: 'Liên hệ', h: 'kenh-lien-he', k: 'mail lien he' },
      { t: 'Email cá nhân sinh viên', s: 'MSSV@vnu.edu.vn', g: 'Liên hệ', h: 'kenh-lien-he', k: 'mail mssv ma so sinh vien' },
      { t: 'Fanpage chính thức', s: 'Trường Đại học Ngoại ngữ – ĐHQGHN', g: 'Liên hệ', h: 'kenh-lien-he', k: 'facebook' },
      { t: 'Lấy mật khẩu khởi tạo', s: 'uliser.ulis.vnu.edu.vn, mục “Tài khoản truy cập email”', g: 'Portal', h: 'dang-nhap', k: 'password tai khoan email' },
      { t: 'Đăng nhập Portal', s: 'daotao.vnu.edu.vn, tên đăng nhập là Mã số sinh viên', g: 'Portal', h: 'dang-nhap', k: 'login mssv cong thong tin dao tao' },
      { t: 'Đổi mật khẩu', s: 'Bắt buộc ngay lần đăng nhập đầu tiên', g: 'Portal', h: 'dang-nhap', k: 'password bao mat quen mat khau' },
      { t: 'Đăng ký / Hủy học phần', s: 'Thao tác trên Portal, tránh trùng lịch học', g: 'Portal', h: 'hoc-vu', k: 'dang ky mon hoc lop mon hoc' },
      { t: 'Cập nhật hồ sơ sinh viên', s: 'uliser.ulis.vnu.edu.vn, mục số 12', g: 'Portal', h: 'cap-nhat-ho-so', k: 'muc 12 ho so ca nhan' },
      { t: 'Ứng dụng VssID', s: 'Bắt buộc cài để dùng thẻ BHYT điện tử', g: 'BHYT', h: 'bhyt', k: 'vss id bao hiem y te the' },
      { t: 'Tra cứu mã số BHXH/BHYT', s: 'Điền các trường có dấu (*)', g: 'BHYT', h: 'bhyt', k: 'bao hiem xa hoi ma so' },
      { t: 'Tra cứu giá trị sử dụng thẻ BHYT', s: 'Kiểm tra thời hạn sử dụng thẻ', g: 'BHYT', h: 'bhyt', k: 'bao hiem y te han the' },
      { t: 'Đoàn Thanh niên – Hội Sinh viên', s: 'Tinh thần “Be ULISER Be Cool”', g: 'Đời sống', h: 'be-uliser', k: 'cau lac bo clb hoat dong ngoai khoa doan hoi' },
      { t: 'Nghiên cứu khoa học, khởi nghiệp', s: 'Định hướng ngay từ năm nhất', g: 'Đời sống', h: 'nghien-cuu-thuc-tap', k: 'nckh startup' },
      { t: 'Xây dựng hồ sơ thực tập', s: 'Tích lũy xuyên suốt 3–4 năm học', g: 'Đời sống', h: 'nghien-cuu-thuc-tap', k: 'thuc tap viec lam cv' },
      { t: "Danh bạ khoa, phòng, cán bộ", s: "Số điện thoại, email, vị trí", g: "Liên hệ", h: "danh-ba", k: "danh ba so dien thoai email khoa phong truong khoa truong phong" },
      { t: "Thủ tục một cửa", s: "Giấy xác nhận, bảng điểm, thẻ sinh viên, làm trực tuyến", g: "Thủ tục", h: "mot-cua", k: "giay xac nhan bang diem the sinh vien nghi hoc hoc tiep mot cua yeu cau" },
      { t: "Học phí", s: "Quy trình nộp, nợ học phí, gia hạn", g: "Thủ tục", h: "hoc-phi", k: "nop hoc phi no hoc phi gia han chuyen khoan" },
      { t: "Miễn giảm học phí, trợ cấp xã hội", s: "Đối tượng, mức, hồ sơ", g: "Chính sách", h: "chinh-sach", k: "mien giam tro cap xa hoi ho ngheo dan toc thieu so nguoi co cong khuyet tat" },
      { t: "Học bổng", s: "Khuyến khích học tập và ngoài ngân sách", g: "Chính sách", h: "hoc-bong", k: "hoc bong xuat sac gioi kha tai tro" },
      { t: "Điểm rèn luyện, khen thưởng, kỷ luật", s: "Xếp loại 5 bậc, 4 mức kỷ luật", g: "Chính sách", h: "ren-luyen", k: "ren luyen khen thuong ky luat canh cao khien trach thoi hoc" },
      { t: "Sinh viên ngoại trú", s: "Khai báo tạm trú trong 30 ngày", g: "Thủ tục", h: "ngoai-tru", k: "o tro thue nha tam tru cu tru" },
      { t: "Trao đổi, thực tập nước ngoài", s: "9 điều kiện, 8 bước quy trình", g: "Chính sách", h: "trao-doi", k: "du hoc trao doi nuoc ngoai ho chieu" },
      { t: "Đề án “làn xanh”", s: "Tốt nghiệp sớm trong 3 năm", g: "Chính sách", h: "de-an", k: "lan xanh hoc vuot de an ho tro nguoi hoc" },
      { t: "Xử lý học vụ", s: "Ngưỡng cảnh báo, buộc thôi học", g: "Quy chế", h: "xu-ly-hoc-vu", k: "canh bao hoc vu thoi hoc diem f" },
      { t: "Chuẩn đầu ra ngoại ngữ", s: "Bậc 5 ngoại ngữ chuyên, bậc 3 ngoại ngữ 2", g: "Quy chế", h: "chuan-dau-ra", k: "chuan dau ra ngoai ngu vnu test chung chi" },
      { t: "Khóa luận và tốt nghiệp", s: "KLTN, điều kiện xét tốt nghiệp", g: "Quy chế", h: "tot-nghiep", k: "khoa luan kltn tot nghiep xet tot nghiep" },
      { t: "Bằng kép", s: "Học chương trình đào tạo thứ hai", g: "Quy chế", h: "bang-kep", k: "bang kep nganh 2 chuong trinh thu hai" },
      { t: "Đoàn – Hội, 42 câu lạc bộ", s: "Phòng 204 Nhà C3, tình nguyện, Ước mơ Xanh", g: "Đời sống", h: "doan-hoi", k: "clb cau lac bo tinh nguyen doan hoi uoc mo xanh dang vien" },
      { t: "ULIS FIRE, nghiên cứu khoa học", s: "Nghiệm thu, UI Award, ươm mầm", g: "Đời sống", h: "nckh", k: "nckh fire khoi nghiep ui award uom mam nghien cuu" },
      { t: "Thực tập và việc làm", s: "Hồ sơ thực tập, Job Bank, Career Hub", g: "Đời sống", h: "thuc-tap-viec-lam", k: "thuc tap viec lam canvas job bank job fair career hub" },
      { t: 'Lưu ý khi dùng Portal', s: 'Giới hạn 20 phút, chờ 30 phút, giờ bảo trì', g: 'Portal', h: 'luu-y-portal', k: '20 phut 30 phut bao tri 1h 14h dangkyhoc cho dang nhap lai' },
      { t: 'Tính điểm GPA', s: 'Nhập tín chỉ và điểm hệ 10 để tính GPA, CPA', g: 'Công cụ', h: 'gpa', k: 'gpa diem trung binh tinh diem tin chi thang 4' },
      { t: 'Giải thích thuật ngữ', s: 'Tín chỉ, chương trình đào tạo, cảnh báo học vụ, học cải thiện', g: 'Công cụ', h: 'thuat-ngu', k: 'tin chi chuong trinh dao tao canh bao hoc cai thien la gi' },
    ];
    const places = lookup ? lookup.places.map((p) => ({
      t: /^[A-Z]\d?(-[A-Z]\d)?$/.test(p.name) ? `Tòa nhà ${p.name}` : p.name,
      s: p.area, g: 'Khuôn viên', h: 'ban-do', place: p.name, k: expandRange(p.name),
    })) : [];
    const known = new Set(ENTRIES.map((e) => e.h));
    const bodyOf = (id) => {
      const el = document.getElementById(id);
      const root = el && el.closest('.block, article, section');
      return root ? norm(root.textContent).slice(0, 5000) : '';
    };
    ENTRIES.forEach((e) => { e.k = `${e.k || ''} ${bodyOf(e.h)}`; });
    const auto = $$('h3[id]').filter((h) => !known.has(h.id)).map((h) => ({
      t: h.textContent.trim(), s: 'Nội dung trong sổ tay', g: 'Nội dung', h: h.id, k: bodyOf(h.id),
    }));
    const all = [...ENTRIES, ...auto, ...places].map((e) => ({ ...e, nt: norm(e.t), hay: wordsOf(norm(`${e.t} ${e.s} ${e.g} ${e.k}`)) }));
    const STARTERS = ['Bộ phận UPC', 'Phòng Đào tạo và Người học', 'Ứng dụng VssID', 'Homies B2', 'Đổi mật khẩu'];

    // Which years each topic matters for (same idea as "What to read first, by year"). Contacts and campus places fit every year.
    const YEARS = {
      1: ['dang-nhap', 'luu-y-portal', 'hoc-vu', 'cap-nhat-ho-so', 'hoc-phi', 'bhyt', 'chinh-sach', 'ngoai-tru', 'mot-cua', 'doan-hoi', 'be-uliser', 'ban-do', 'thuat-ngu', 'noi-tru', 'phong-dao-tao'],
      2: ['hoc-bong', 'ren-luyen', 'doan-hoi', 'chuan-dau-ra', 'xu-ly-hoc-vu', 'trao-doi', 'nckh', 'nghien-cuu-thuc-tap', 'gpa', 'hoc-vu', 'thuat-ngu'],
      3: ['chuan-dau-ra', 'nckh', 'thuc-tap-viec-lam', 'nghien-cuu-thuc-tap', 'trao-doi', 'bang-kep', 'de-an', 'hoc-bong', 'xu-ly-hoc-vu'],
      4: ['tot-nghiep', 'thuc-tap-viec-lam', 'chuan-dau-ra', 'xu-ly-hoc-vu', 'bang-kep', 'de-an', 'gpa', 'mot-cua'],
    };
    const tagged = new Set(Object.values(YEARS).flat());
    let year = '';
    const fits = (e) => !year || !tagged.has(e.h) || YEARS[year].includes(e.h);
    const isTagged = (e) => !!year && tagged.has(e.h) && YEARS[year].includes(e.h);

    // Year chips under the search field
    const bar = document.createElement('div');
    bar.className = 'finder__years';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Lọc theo năm học');
    [['', 'Tất cả'], ['1', 'Năm 1'], ['2', 'Năm 2'], ['3', 'Năm 3'], ['4', 'Năm 4+']].forEach(([v, t]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.y = v;
      b.textContent = window.ulisT ? window.ulisT(t) : t;
      b.setAttribute('aria-pressed', String(v === year));
      b.addEventListener('click', () => {
        year = v;
        $$('button', bar).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.y === year)));
        run();
        input.focus();
      });
      bar.append(b);
    });
    list.before(bar);

    let hits = [];
    let active = 0;

    function search(raw) {
      const q = norm(raw);
      if (!q) {
        // No query: the usual starters, or with a year chosen the topics that year needs first
        if (year) return all.filter(isTagged).filter((e) => e.g !== 'Nội dung').slice(0, 10);
        return STARTERS.map((name) => all.find((e) => e.t === name)).filter(Boolean);
      }
      const words = wordsOf(q);
      // An English query is also searched as its Vietnamese keywords (lang.js)
      const L = window.UlisLang;
      const viWords = L && L.isEnglish(raw) ? wordsOf(norm(L.toVi(raw))) : null;
      return all
        .filter(fits)
        .filter((e) => matches(e.hay, words) || (viWords && matches(e.hay, viWords)) || (window.ulisT && matches(wordsOf(norm(`${window.ulisT(e.t)} ${window.ulisT(e.s)} ${window.ulisT(e.g)}`)), words)))
        .map((e) => ({ e, rank: (e.nt === q ? 0 : e.nt.startsWith(q) ? 1 : e.nt.includes(q) ? 2 : viWords && viWords.every((w) => wordsOf(e.nt).some((h) => h.startsWith(w))) ? 1.5 : 3) + (isTagged(e) ? 0 : year ? 0.5 : 0) }))
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 10)
        .map((r) => r.e);
    }

    function paint() {
      list.textContent = '';
      if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'none';
        li.textContent = window.ulisT
          ? `Nothing found for "${input.value.trim()}". Try insurance, UPC, A1, or call the hotline (84 - 24) 3754 7269.`
          : `Không tìm thấy “${input.value.trim()}”. Thử BHYT, UPC, A1 hoặc gọi đường dây nóng (84 - 24) 3754 7269.`;
        list.append(li);
        input.removeAttribute('aria-activedescendant');
        return;
      }
      hits.forEach((e, i) => {
        const li = document.createElement('li');
        li.id = `hit-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === active));
        for (const [cls, raw] of [['t', e.t], ['s', e.s], ['g', e.g]]) {
          const text = window.ulisT ? window.ulisT(raw) : raw;
          const span = document.createElement('span');
          span.className = cls;
          span.textContent = text;
          li.append(span);
        }
        li.addEventListener('mouseenter', () => { active = i; mark(); });
        li.addEventListener('click', () => pick(e));
        list.append(li);
      });
      input.setAttribute('aria-activedescendant', 'hit-0');
    }

    function mark() {
      $$('[role="option"]', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
      input.setAttribute('aria-activedescendant', `hit-${active}`);
      const cur = $(`#hit-${active}`);
      if (cur) cur.scrollIntoView({ block: 'nearest' });
    }

    function run() {
      hits = search(input.value);
      active = 0;
      paint();
    }

    function pick(e) {
      dlg.close();
      jump(e.h, e.place);
    }

    function open(q) {
      if (dlg.open) return;
      input.value = typeof q === 'string' ? q : '';
      run();
      dlg.showModal();
      input.focus();
    }

    $$('[data-finder-open]').forEach((b) => b.addEventListener('click', () => open()));
    window.ulisOpenFinder = open;
    $('[data-finder-close]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!hits.length) return;
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
        mark();
      } else if (e.key === 'Enter' && hits[active]) {
        e.preventDefault();
        pick(hits[active]);
      }
    });
    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      } else if (e.key === '/' && !typing) {
        e.preventDefault();
        open();
      }
    });
  })();

  /* Light / dark switch: remembered, follows the system until the visitor picks */
  (() => {
    const KEY = 'so-tay-ulis-2026-theme';
    const root = document.documentElement;
    const btns = Array.from(document.querySelectorAll('[data-theme-toggle]'));
    const meta = $('meta[name="theme-color"]');
    if (!btns.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    function paint(t) {
      root.dataset.theme = t;
      btns.forEach((b) => {
        b.setAttribute('aria-checked', String(t === 'dark'));
        b.setAttribute('aria-label', t === 'dark' ? 'Chế độ tối, bấm để chuyển sang sáng' : 'Chế độ sáng, bấm để chuyển sang tối');
      });
      if (meta) meta.content = t === 'dark' ? '#0D1623' : '#1B365D';
    }
    paint(root.dataset.theme === 'dark' ? 'dark' : 'light');

    btns.forEach((btn) => btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch { /* choice lasts for this visit */ }
      if (!document.startViewTransition || reduce.matches) { paint(next); return; }
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(() => paint(next));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      }).catch(() => {});
    }));
  })();

  window.ulis = { jump, norm, wordsOf, matches, places: lookup ? lookup.places : [] };
})();
