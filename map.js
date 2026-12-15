/* Campus map on real coordinates: satellite or street base map, building outlines from OpenStreetMap
   (traced on satellite imagery where OSM has none), walking routes along real paths and turn-by-turn steps.
   Geometry comes from map-data.js, built by tools/build_map_data.py. */
(() => {
  const root = document.querySelector('[data-map]');
  const page = window.ulis;
  const data = window.ULIS_MAP;
  const L = window.L;
  if (!root || !page || !data || !L) return;
  const { norm, wordsOf } = page;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const WALK_M_PER_MIN = 75;

  const GROUPS = {
    teach: 'Nhà học và hành chính',
    homies: 'Có không gian Homies',
    hall: 'Hội trường',
    ktx: 'Ký túc xá',
    util: 'Tiện ích',
    sport: 'Sân thể thao',
  };
  const COLORS = {
    teach: '#5B8DEF', homies: '#F59E0B', hall: '#22B8CF', ktx: '#A78BFA', util: '#94A3B8', sport: '#4ADE80',
  };

  const BLD = [
    { id: 'D1', g: 'hall', name: 'Hội trường Nguyễn Văn Đạo', short: 'HT Nguyễn Văn Đạo' },
    { id: 'G3', g: 'teach' },
    { id: 'B3', g: 'homies' },
    { id: 'C2', g: 'teach' },
    { id: 'VDL', g: 'hall', name: 'Hội trường Vũ Đình Liên', short: 'HT Vũ Đình Liên' },
    { id: 'C3', g: 'homies' },
    { id: 'C4', g: 'teach' },
    { id: 'C5', g: 'teach' },
    { id: 'C1', g: 'teach' },
    { id: 'A9', g: 'teach' },
    { id: 'DN', g: 'util', name: 'Nhà đa năng', short: 'Nhà đa năng' },
    { id: 'KC', g: 'ktx', name: 'Nhà C ký túc xá', short: 'KTX nhà C' },
    { id: 'KB', g: 'ktx', name: 'Nhà B ký túc xá', short: 'KTX nhà B' },
    { id: 'KA', g: 'ktx', name: 'Nhà A ký túc xá', short: 'KTX nhà A' },
    { id: 'SGD', g: 'sport', name: 'Sân giáo dục thể chất', short: 'Sân GDTC' },
    { id: 'DX1', g: 'util', name: 'Nhà để xe 1', short: 'Để xe' },
    { id: 'DX2', g: 'util', name: 'Nhà để xe 2', short: 'Để xe' },
    { id: 'G4', g: 'teach' },
    { id: 'B2', g: 'homies' },
    { id: 'C1T', g: 'teach' },
    { id: 'A3', g: 'teach' },
    { id: 'A2', g: 'homies' },
    { id: 'A1', g: 'teach' },
    { id: 'A5', g: 'teach' },
    { id: 'A6', g: 'teach' },
    { id: 'NA', g: 'util', name: 'Nhà ăn sinh viên', short: 'Nhà ăn' },
  ].filter((b) => data.b[b.id]);
  const bld = Object.fromEntries(BLD.map((b) => [b.id, b]));
  BLD.forEach((b) => {
    b.name = b.name || `Nhà ${b.id}`;
    b.short = b.short || b.id;
    b.geo = data.b[b.id];
  });

  /* Local metric frame for distances and directions */
  const LAT0 = 21.039;
  const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
  const KY = 110574;
  const xy = (p) => [(p[1] - 105.782) * KX, (p[0] - LAT0) * KY];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  BLD.forEach((b) => { b.xy = b.geo.p.map(xy); });

  // Places a visitor can pick. bld = which building lights up; gate = one of the two gates.
  const P = [];
  const add = (id, name, sub, kind, ref, kw = '') => P.push({ id, name, sub, kind, ...ref, kw: `${name} ${sub} ${kw}` });
  add('gate144', 'Cổng 144 Xuân Thủy', 'Cổng Đại học Quốc gia Hà Nội phía đường Xuân Thủy', 'Cổng', { gate: 'gate144' }, 'cong vao lối vào xuan thuy dhqg');
  add('gatepvd', 'Cổng Phạm Văn Đồng', 'Cổng chính của Trường, số 2 Phạm Văn Đồng', 'Cổng', { gate: 'gatepvd' }, 'cong chinh pham van dong so 2');
  [
    ['o-pdt', 'Phòng Đào tạo và Người học', 'P105 – P109 · Nhà A1', 'A1', 'dao tao nguoi hoc dtnh p105 p106 p107 p108 p109 diem bang diem tot nghiep dang ky hoc phan'],
    ['o-p106', 'Hỗ trợ sinh viên, thủ tục một cửa', 'P106 · Nhà A1', 'A1', 'mot cua the sinh vien hoc bong chinh sach quen mat khau'],
    ['o-career', 'Hỗ trợ thực tập và việc làm', 'P304 · Nhà A1', 'A1', 'thuc tap viec lam career hub p304'],
    ['o-khtc', 'Phòng Kế hoạch – Tài chính', 'P401 – P403, P411 · Nhà A1', 'A1', 'ke hoach tai chinh hoc phi bhyt mien giam khtc'],
    ['o-vpth', 'Bộ phận Đảng – Đoàn thể', 'P202 · Nhà A1', 'A1', 'dang vien doan the van phong tong hop chuyen sinh hoat dang'],
    ['o-upc', 'Bộ phận Tư vấn UPC', 'Phòng 400 · Nhà B2', 'B2', 'upc tu van tam ly phat trien ca nhan phong 400'],
    ['o-doan', 'Đoàn Thanh niên – Hội Sinh viên', 'Phòng 204 · Nhà C3', 'C3', 'doan hoi cau lac bo clb van phong doan p204'],
    ['o-fire', 'Bộ phận Đổi mới sáng tạo', 'P201 – P203 · Nhà C3', 'C3', 'doi moi sang tao nghien cuu khoa hoc khoi nghiep fire khcn htpt'],
    ['o-incub', 'Không gian Ươm mầm Khởi nghiệp', 'Tầng 3 · Nhà A9', 'A9', 'uom mam khoi nghiep incubation space'],
    ['k-anh', 'Khoa Ngôn ngữ và Văn hóa Anh', 'Tầng 2 · Nhà A5', 'A5', 'khoa anh tieng anh'],
    ['k-trung', 'Khoa Ngôn ngữ và Văn hóa Trung Quốc', 'Tầng 3 · Nhà A5', 'A5', 'khoa trung tieng trung'],
    ['k-nga', 'Khoa Ngôn ngữ và Văn hóa Nga', 'Tầng 3 · Nhà A5', 'A5', 'khoa nga tieng nga'],
    ['k-arap', 'Khoa Ngôn ngữ và Văn hóa Ả Rập', 'Tầng 3 · Nhà A5', 'A5', 'khoa a rap tieng a rap'],
    ['k-vn', 'Khoa Ngôn ngữ – Văn hóa Việt Nam và Đông Nam Á', 'Tầng 2 · Nhà A5', 'A5', 'khoa viet nam dong nam a'],
    ['k-tlgd', 'Khoa Tâm lý – Giáo dục khai phóng', 'Phòng 301 · Nhà A5', 'A5', 'khoa tam ly giao duc khai phong'],
    ['k-nhat', 'Khoa Ngôn ngữ và Văn hóa Nhật Bản', 'Tầng 3 · Nhà A3', 'A3', 'khoa nhat tieng nhat'],
    ['k-han', 'Khoa Ngôn ngữ và Văn hóa Hàn Quốc', 'Tầng 2 · Nhà A3', 'A3', 'khoa han tieng han'],
    ['k-duc', 'Khoa Ngôn ngữ và Văn hóa Đức', 'P202, P206 · Nhà A3', 'A3', 'khoa duc tieng duc german'],
    ['k-gdqt', 'Khoa Giáo dục Quốc tế', 'P102 – P104 · Nhà A3', 'A3', 'khoa giao duc quoc te kinh te tai chinh snhu'],
    ['k-phap', 'Khoa Ngôn ngữ và Văn hóa Pháp', 'Nhà C4 · Công trình khoa Pháp', 'C4', 'khoa phap tieng phap'],
    ['h-b2', 'Homies B2', 'Không gian Homies · Nhà B2', 'B2', 'homies b2'],
    ['h-b3', 'Homies tầng 2 – B3', 'Không gian Homies · Nhà B3', 'B3', 'homies b3 tang 2'],
    ['h-c3', 'Homies C3', 'Không gian Homies · Nhà C3', 'C3', 'homies c3'],
    ['h-a2', 'Homies tầng 5 – A2', 'Không gian Homies · Nhà A2', 'A2', 'homies a2 tang 5'],
    ['f-nhaan', 'Nhà ăn sinh viên', 'Ăn uống', 'NA', 'nha an can tin an trua an uong'],
    ['f-ktxa', 'Nhà A ký túc xá', 'Ký túc xá', 'KA', 'ktx ky tuc xa nha a o noi tru'],
    ['f-ktxb', 'Nhà B ký túc xá', 'Ký túc xá', 'KB', 'ktx ky tuc xa nha b o noi tru'],
    ['f-ktxc', 'Nhà C ký túc xá', 'Ký túc xá', 'KC', 'ktx ky tuc xa nha c o noi tru'],
    ['f-sgd', 'Sân giáo dục thể chất', 'Thể dục, thể thao', 'SGD', 'san the duc giao duc the chat bong'],
    ['f-dn', 'Nhà đa năng', 'Thể thao, sự kiện', 'DN', 'nha da nang the thao'],
    ['f-vdl', 'Hội trường Vũ Đình Liên', 'Sự kiện', 'VDL', 'hoi truong vu dinh lien'],
    ['f-nvd', 'Hội trường Nguyễn Văn Đạo', 'Sự kiện · Tòa nhà D1', 'D1', 'hoi truong nguyen van dao d1'],
  ].forEach(([id, name, sub, b, kw]) => add(id, name, sub, id[0] === 'o' ? 'Phòng và đơn vị' : id[0] === 'k' ? 'Khoa đào tạo' : id[0] === 'h' ? 'Homies' : 'Tiện ích', { bld: b }, kw));
  const SUB = {
    A1: 'Phòng Đào tạo và Người học, Kế hoạch – Tài chính, hỗ trợ việc làm',
    A2: 'Homies tầng 5', A3: 'Khoa Nhật, Hàn, Đức, Giáo dục Quốc tế', A5: 'Khoa Anh, Trung, Nga, Ả Rập, Việt Nam và Đông Nam Á, Tâm lý',
    A9: 'Không gian Ươm mầm Khởi nghiệp (tầng 3)', B2: 'Bộ phận UPC (P400), Homies B2', B3: 'Homies tầng 2', C3: 'Đoàn – Hội (P204), Đổi mới sáng tạo, Homies C3',
    C4: 'Khoa Pháp', D1: 'Hội trường Nguyễn Văn Đạo', VDL: 'Hội trường sự kiện',
  };
  BLD.forEach((b) => {
    const code = /^[A-Z]\d?[A-Z]?\d?$/.test(b.id) && b.id.length <= 3 && !['DN', 'KC', 'KB', 'KA', 'NA', 'DX1', 'DX2', 'VDL', 'SGD'].includes(b.id);
    P.push({
      id: b.id, name: b.name, sub: SUB[b.id] || GROUPS[b.g], kind: 'Tòa nhà', bld: b.id,
      kw: `${b.name} ${b.short} toa nha ${b.id} ${GROUPS[b.g]} ${SUB[b.id] || ''} ${code ? '' : ''}`,
    });
  });
  const KIND_ORDER = ['Cổng', 'Phòng và đơn vị', 'Khoa đào tạo', 'Homies', 'Tiện ích', 'Tòa nhà'];
  P.forEach((p) => { p.hay = wordsOf(norm(p.kw)); p.nt = norm(p.name); });
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const pos = (p) => (p.me ? p.me : p.gate ? data.g[p.gate].c : bld[p.bld].geo.c);
  const nodeKey = (p) => (p.me ? p.node : p.gate ? data.g[p.gate].n : bld[p.bld].geo.n);

  /* Walking network */
  const NXY = data.n.map(xy);
  const adj = data.n.map(() => []);
  data.e.forEach(([a, b, w]) => {
    const d = dist(NXY[a], NXY[b]);
    adj[a].push([b, d, w]);
    adj[b].push([a, d, w]);
  });
  const nearestNode = (ll) => {
    const p = xy(ll);
    let best = 0;
    NXY.forEach((q, i) => { if (dist(p, q) < dist(p, NXY[best])) best = i; });
    return best;
  };

  function shortest(from, to) {
    const D = new Float64Array(NXY.length).fill(Infinity);
    const prev = new Int32Array(NXY.length).fill(-1);
    const done = new Uint8Array(NXY.length);
    const heap = [[0, from]];
    D[from] = 0;
    while (heap.length) {
      let k = 0;
      heap.forEach((h, i) => { if (h[0] < heap[k][0]) k = i; });
      const [d, u] = heap.splice(k, 1)[0];
      if (done[u]) continue;
      done[u] = 1;
      if (u === to) break;
      adj[u].forEach(([v, w]) => {
        if (d + w < D[v]) { D[v] = d + w; prev[v] = u; heap.push([D[v], v]); }
      });
    }
    if (!Number.isFinite(D[to])) return null;
    const path = [to];
    while (path[0] !== from) path.unshift(prev[path[0]]);
    return { path, length: D[to] };
  }
  const wayName = (a, b) => { const e = adj[a].find((x) => x[0] === b); return e ? data.w[e[2]] : ''; };

  /* Map */
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  root.innerHTML = `
    <div class="map__pills" role="group" aria-label="Chọn nhanh tòa nhà">${['A1', 'A2', 'A3', 'A5', 'A6', 'A9', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4', 'C5', 'G4', 'VDL', 'D1', 'DN', 'SGD', 'KA', 'NA'].filter((id) => bld[id]).map((id) => `<button type="button" data-pill="${id}" aria-pressed="false">${esc(bld[id].short)}</button>`).join('')}</div>
    <div class="map__ctl">
      <div class="mp is-active" data-pick="from">
        <label for="mp-from"><span class="mp__dot mp__dot--a">A</span>Tôi đang ở</label>
        <div class="mp__box"><input id="mp-from" type="text" role="combobox" aria-expanded="false" aria-controls="mp-from-list" aria-autocomplete="list" placeholder="Gõ tên tòa nhà hoặc phòng" autocomplete="off" spellcheck="false"><button type="button" class="mp__x" aria-label="Xóa điểm đi" hidden>×</button></div>
        <ul class="mp__list" id="mp-from-list" role="listbox" hidden></ul>
      </div>
      <button type="button" class="map__swap" aria-label="Đổi chỗ hai điểm"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v13M2.5 12.5 6 16l3.5-3.5M14 17V4M10.5 7.5 14 4l3.5 3.5"/></svg></button>
      <div class="mp" data-pick="to">
        <label for="mp-to"><span class="mp__dot mp__dot--b">B</span>Tôi muốn đến</label>
        <div class="mp__box"><input id="mp-to" type="text" role="combobox" aria-expanded="false" aria-controls="mp-to-list" aria-autocomplete="list" placeholder="Gõ nơi bạn cần đến" autocomplete="off" spellcheck="false"><button type="button" class="mp__x" aria-label="Xóa điểm đến" hidden>×</button></div>
        <ul class="mp__list" id="mp-to-list" role="listbox" hidden></ul>
      </div>
      <div class="map__quick" role="group" aria-label="Chọn nhanh">
        <button type="button" data-locate>Dùng vị trí của tôi</button>
        <button type="button" data-q="from:gate144">Từ cổng 144</button>
        <button type="button" data-q="from:gatepvd">Từ cổng chính</button>
        <button type="button" data-q="to:o-pdt">Đến Phòng Đào tạo</button>
        <button type="button" data-q="to:f-nhaan">Đến nhà ăn</button>
      </div>
      <div class="map__out" role="status" aria-live="polite"></div>
    </div>
    <div class="map__stage">
      <div class="lmap" aria-label="Bản đồ khuôn viên Trường Đại học Ngoại ngữ"></div>
      <div class="map__tools" role="group" aria-label="Công cụ bản đồ">
        <button type="button" data-base aria-pressed="false">Bản đồ đường</button>
        <button type="button" data-locate aria-label="Vị trí của tôi"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.2"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3"/><circle cx="10" cy="10" r="6.5"/></svg></button>
        <button type="button" data-fit aria-label="Xem cả khuôn viên"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/></svg></button>
      </div>
    </div>
    <aside class="map__info" aria-live="polite"></aside>
    <ul class="map__key" aria-label="Chú giải">
      <li class="k-teach">Nhà học và hành chính</li><li class="k-homies">Có Homies</li><li class="k-hall">Hội trường</li><li class="k-ktx">Ký túc xá</li><li class="k-util">Tiện ích</li><li class="k-sport">Sân thể thao</li><li class="k-route">Đường đi bộ gợi ý</li>
    </ul>`;

  const stage = $('.map__stage');
  const out = $('.map__out');
  const map = L.map($('.lmap'), { zoomSnap: 0.5, maxZoom: 20, minZoom: 15, scrollWheelZoom: false, attributionControl: true });
  map.attributionControl.setPrefix(false);
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxNativeZoom: 18, maxZoom: 20, attribution: 'Ảnh vệ tinh © Esri, Maxar · Lối đi © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  });
  const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxNativeZoom: 19, maxZoom: 20, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  });
  let base = sat.addTo(map);
  const baseBtn = $('[data-base]');
  baseBtn.addEventListener('click', () => {
    map.removeLayer(base);
    base = (base === sat ? street : sat).addTo(map);
    const isStreet = base === street;
    baseBtn.textContent = isStreet ? 'Ảnh vệ tinh' : 'Bản đồ đường';
    stage.classList.toggle('is-street', isStreet);
  });
  // Wheel zoom only after the map is clicked, so scrolling the page does not get stuck on the map
  map.on('click focus', () => map.scrollWheelZoom.enable());
  map.on('mouseout blur', () => map.scrollWheelZoom.disable());

  const campus = L.latLngBounds(BLD.flatMap((b) => b.geo.p).concat(Object.values(data.g).map((g) => g.c)));
  const fitAll = (animate = true) => map.fitBounds(campus, { padding: [24, 24], animate: animate && !reduce.matches });
  $('[data-fit]').addEventListener('click', () => fitAll());

  const styleOf = (b, mode) => {
    const c = mode === 'from' ? '#1A73E8' : mode === 'to' ? '#F59E0B' : COLORS[b.g];
    return {
      color: mode === 'sel' ? '#F5B800' : mode ? '#fff' : c,
      weight: mode ? 3.5 : 2,
      fillColor: c,
      fillOpacity: mode === 'from' || mode === 'to' ? 0.75 : mode === 'sel' ? 0.55 : 0.32,
      opacity: 1,
    };
  };
  BLD.forEach((b) => {
    b.layer = L.polygon(b.geo.p, { ...styleOf(b), className: `lbld g-${b.g}` }).addTo(map);
    b.layer.bindTooltip(esc(b.short), { permanent: true, direction: 'center', className: 'm-lbl', interactive: false });
    b.layer.on('click', () => showInfo(b.id));
  });
  const gateIcon = L.divIcon({ className: 'lgate', html: '<span></span>', iconSize: [22, 22] });
  const gateMarkers = {};
  Object.entries({ gate144: 'Cổng 144 Xuân Thủy', gatepvd: 'Cổng chính, số 2 Phạm Văn Đồng' }).forEach(([id, t]) => {
    if (!data.g[id]) return;
    gateMarkers[id] = L.marker(data.g[id].c, { icon: gateIcon, title: t, keyboard: false }).addTo(map)
      .bindTooltip(t, { permanent: true, direction: 'right', offset: [12, 0], className: 'm-lbl m-lbl--gate' })
      .on('click', () => showInfo(id));
  });
  const routeLayer = L.layerGroup().addTo(map);
  const pinLayer = L.layerGroup().addTo(map);
  const zoomClass = () => stage.classList.toggle('is-far', map.getZoom() < 17.5);
  map.on('zoomend', zoomClass);
  if ('ResizeObserver' in window) new ResizeObserver(() => map.invalidateSize()).observe(stage);

  /* State and pickers */
  const state = { from: null, to: null };
  let active = 'from';
  const pickers = {};

  function markActive(key) {
    active = key;
    $$('.mp').forEach((m) => m.classList.toggle('is-active', m.dataset.pick === key));
  }

  function makePicker(el) {
    const key = el.dataset.pick;
    const input = $('input', el);
    const list = $('.mp__list', el);
    const clear = $('.mp__x', el);
    let hits = [];
    let cur = -1;

    function find(q) {
      const words = wordsOf(norm(q));
      if (!words.length) {
        return ['gate144', 'o-pdt', 'o-upc', 'f-nhaan', 'h-b2', 'A1', 'B2', 'C3'].map((id) => byId[id]);
      }
      return P.map((p) => {
        if (!words.every((w) => p.hay.some((h) => h.startsWith(w)))) return null;
        const rank = p.nt === norm(q) ? 0 : p.nt.startsWith(norm(q)) ? 1 : p.nt.includes(norm(q)) ? 2 : 3;
        return { p, rank };
      }).filter(Boolean).sort((a, b) => a.rank - b.rank).slice(0, 9).map((r) => r.p);
    }
    function paint() {
      list.textContent = '';
      if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'none';
        li.textContent = 'Chưa thấy nơi này. Thử gõ A1, B2, UPC hoặc Homies.';
        list.append(li);
        return;
      }
      let last = '';
      hits.forEach((p, i) => {
        if (!input.value.trim() && p.kind !== last) { const h = document.createElement('li'); h.className = 'mp__h'; h.textContent = 'Gợi ý'; if (!last) list.append(h); last = p.kind; }
        const li = document.createElement('li');
        li.id = `${input.id}-o${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === cur));
        const t = document.createElement('span'); t.className = 't'; t.textContent = p.name;
        const s = document.createElement('span'); s.className = 's'; s.textContent = p.sub;
        const k = document.createElement('span'); k.className = 'g'; k.textContent = p.kind;
        li.append(t, s, k);
        li.addEventListener('mousedown', (e) => e.preventDefault());
        li.addEventListener('click', () => choose(p.id));
        list.append(li);
      });
    }
    function open() {
      hits = find(input.value);
      cur = hits.length ? 0 : -1;
      paint();
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      mark();
    }
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function mark() {
      $$('[role="option"]', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === cur)));
      if (cur >= 0) {
        input.setAttribute('aria-activedescendant', `${input.id}-o${cur}`);
        const o = $(`#${input.id}-o${cur}`, list);
        if (o) o.scrollIntoView({ block: 'nearest' });
      }
    }
    function choose(id) { close(); pick(key, id); }

    input.addEventListener('focus', () => { markActive(key); open(); });
    input.addEventListener('input', () => { if (state[key]) { state[key] = null; refresh(false); } open(); });
    input.addEventListener('blur', () => setTimeout(close, 120));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) { open(); return; }
        cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
        mark();
      } else if (e.key === 'Enter') {
        if (!list.hidden && hits[cur]) { e.preventDefault(); choose(hits[cur].id); }
      } else if (e.key === 'Escape') {
        if (!list.hidden) { e.stopPropagation(); close(); }
      }
    });
    clear.addEventListener('click', () => { state[key] = null; input.value = ''; refresh(false); input.focus(); });
    return { input, clear };
  }
  $$('.mp').forEach((el) => { pickers[el.dataset.pick] = makePicker(el); });

  /* Info card beside the map. Photos: put files in img/map/ and list them here, e.g. A6: ['img/map/a6-1.jpg'] */

  const P_ = (n) => `img/map/${n}.jpg`;

  const PHOTOS = {

    A1: [P_('a1')], A2: [P_('a2')], A3: [P_('a3'), P_('a3-2')], B2: [P_('b2'), P_('b2-2'), P_('b2-3')], B3: [P_('b3')],

    C1: [P_('c1')], C2: [P_('c2')], C3: [P_('c3'), P_('c3-2')], C5: [P_('c5')],

    KA: [P_('ktx'), P_('ktx-2')], KB: [P_('ktx'), P_('ktx-2')], KC: [P_('ktx'), P_('ktx-2')], D1: [P_('d1')], A9: [P_('a9'), P_('a6')], G4: [P_('g4')],

    SGD: [P_('sgd'), P_('sgd-2')], DN: [P_('sgd-2')], DX1: [P_('dexe')], DX2: [P_('dexe')],

    A6: [P_('a6-2')],

    gate144: [P_('gate144'), P_('gate144-2'), P_('gate144-4'), P_('gate144-3')],

    gatepvd: [P_('gatepvd')],
    A5: [P_('a5'), P_('a5-2')], C4: [P_('c4')], C1T: [P_('c1t')], VDL: [P_('vdl'), P_('vdl-2')],

  };

  // Photos for a single room or unit; anything not listed falls back to its building's photos

  const ROOM_PHOTOS = {

    'h-b2': [P_('b2'), P_('b2-3')], 'o-upc': [P_('b2')], 'h-b3': [P_('b3')], 'h-c3': [P_('c3'), P_('c3-2')], 'h-a2': [P_('a2')],

  };

  const DETAIL = {
    B2: ["Không gian học tập, làm việc nhóm và sinh hoạt chung dành cho sinh viên. Homies B2 nằm tại Nhà B2; Bộ phận Tư vấn UPC ở Phòng 400."],
    B3: ["Không gian học tập, làm việc nhóm và sinh hoạt chung dành cho sinh viên. Homies nằm ở tầng 2."],
    C3: ["Không gian học tập, làm việc nhóm và sinh hoạt chung dành cho sinh viên. Homies nằm tại Nhà C3, cùng tòa với văn phòng Đoàn – Hội (Phòng 204)."],
    A2: ["Không gian học tập, làm việc nhóm và sinh hoạt chung dành cho sinh viên. Homies nằm ở tầng 5."],
    VDL: ["Nơi tổ chức sự kiện, hội thảo và các chương trình lớn của trường."],
    D1: ["Nơi tổ chức sự kiện, hội thảo và các chương trình lớn của trường."],
    KA: ["Khu ký túc xá dành cho sinh viên nội trú."],
    KB: ["Khu ký túc xá dành cho sinh viên nội trú."],
    KC: ["Khu ký túc xá dành cho sinh viên nội trú."],
    NA: ["Nơi ăn uống của sinh viên trong khuôn viên."],
    DN: ["Không gian luyện tập thể thao và tổ chức các hoạt động tập thể."],
    SGD: ["Nơi học môn Giáo dục Thể chất và rèn luyện thể thao ngoài trời."],

    G4: ['Tòa nhà ULIS – Sunwah: Trung tâm Văn hóa ULIS – Jonathan KS Choi.'],

    A9: ['Tầng 3: Không gian Ươm mầm Khởi nghiệp sáng tạo (ULIS Incubation Space), rộng hơn 700 m².', 'Gồm sân khấu ngoài trời, gian hàng sáng tạo và hội trường sáng tạo dành cho các dự án khởi nghiệp.'],

  };

  const EN_ = /googtrans=\/vi\/en/.test(document.cookie);

  const info = $('.map__info');

  function showInfo(id) {

    const p = byId[id];

    if (!p) return;

    selectOnMap(id);


    const inside = P.filter((q) => q.bld === id && q.kind !== 'Tòa nhà');

    const photos = PHOTOS[id] || [];

    info.innerHTML = '';

    const tag = document.createElement('span'); tag.className = 'mi__tag'; tag.textContent = p.kind === 'Tòa nhà' ? GROUPS[bld[id].g] : p.kind;

    const h = document.createElement('h3'); h.className = 'mi__t'; h.textContent = p.name;

    const sub = document.createElement('p'); sub.className = 'mi__sub'; sub.textContent = p.sub || '';

    info.append(tag, h, sub);

    (DETAIL[id] || []).forEach((t) => { const d = document.createElement('p'); d.className = 'mi__card'; d.textContent = t; info.append(d); });

    const photoBox = (list, alt) => {

      const box = document.createElement('div'); box.className = 'mi__ph';

      if (list.length) list.forEach((src) => { const im = document.createElement('img'); im.src = src; im.alt = alt; im.loading = 'lazy'; box.append(im); });

      else { box.classList.add('is-empty'); box.textContent = EN_ ? 'Photo coming soon' : 'Ảnh sẽ được bổ sung'; }

      return box;

    };

    if (inside.length) {

      // Each room is a toggle: pressing it opens its photo right under it (rooms without their own photo show the building's)

      const l = document.createElement('ul'); l.className = 'mi__in';

      inside.forEach((q, i) => {

        const li = document.createElement('li');

        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mi__room';

        const b = document.createElement('b'); b.textContent = q.name;

        const caret = document.createElement('span'); caret.className = 'mi__caret'; caret.setAttribute('aria-hidden', 'true');

        btn.append(b, document.createTextNode(q.sub ? ` · ${q.sub}` : ''), caret);

        const box = photoBox(ROOM_PHOTOS[q.id] || photos, q.name); box.hidden = true;

        btn.setAttribute('aria-expanded', 'false');

        btn.addEventListener('click', () => {

          const open = box.hidden;

          box.hidden = !open;

          btn.setAttribute('aria-expanded', String(open));

        });

        li.append(btn, box); l.append(li);

        if (inside.length === 1 || i === 0) btn.click();

      });

      info.append(l);

    } else {

      info.append(photoBox(photos, p.name));

    }

    const row = document.createElement('div'); row.className = 'mi__go';

    [['from', EN_ ? 'I am here' : 'Tôi đang ở đây'], ['to', EN_ ? 'I want to go here' : 'Tôi muốn đến đây']].forEach(([k, t]) => {

      const b = document.createElement('button'); b.type = 'button'; b.textContent = t;

      b.addEventListener('click', () => pick(k, id));

      row.append(b);

    });

    info.append(row);

    info.hidden = false;

  }

  info.hidden = true;
  function pick(key, id) {
    const p = byId[id];
    if (!p) return;
    state[key] = p;
    markActive(key === 'from' && !state.to ? 'to' : key);
    refresh(true);
  }

  $('.map__swap').addEventListener('click', () => {
    [state.from, state.to] = [state.to, state.from];
    refresh(true);
  });
  $$('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const [k, id] = b.dataset.q.split(':');
    pick(k, id);
  }));


  $$('[data-pill]').forEach((b) => b.addEventListener('click', () => {
    showInfo(b.dataset.pill);
    $$('[data-pill]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    map.flyToBounds(bld[b.dataset.pill].layer.getBounds(), { maxZoom: 19, padding: [60, 60], animate: !reduce.matches });
  }));

  /* My location */
  let meLayer = null;
  $$('[data-locate]').forEach((btn) => btn.addEventListener('click', () => {
    if (!navigator.geolocation) { out.textContent = 'Trình duyệt này không cho lấy vị trí.'; return; }
    out.textContent = 'Đang lấy vị trí của bạn…';
    navigator.geolocation.getCurrentPosition((g) => {
      const ll = [g.coords.latitude, g.coords.longitude];
      if (meLayer) map.removeLayer(meLayer);
      meLayer = L.layerGroup([
        L.circle(ll, { radius: Math.min(g.coords.accuracy, 150), color: '#1A73E8', weight: 1, fillOpacity: 0.12, interactive: false }),
        L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }),
      ]).addTo(map);
      const far = campus.pad(0.6).contains(ll) ? 0 : map.distance(ll, campus.getCenter());
      const me = { id: 'me', name: 'Vị trí của tôi', sub: `sai số khoảng ${Math.round(g.coords.accuracy)} m`, kind: 'Vị trí', me: ll, node: nearestNode(ll), far };
      byId.me = me;
      pick('from', 'me');
    }, (err) => {
      out.textContent = err.code === 1
        ? 'Bạn chưa cho phép trang web lấy vị trí. Hãy bật quyền vị trí cho trình duyệt rồi bấm lại.'
        : 'Chưa lấy được vị trí. Hãy thử lại ở chỗ thoáng hoặc bật GPS.';
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }));

  /* Render the current choice */
  const pinIcon = (kind, p) => L.divIcon({
    className: `lpin lpin--${kind}`,
    html: `<b>${kind.toUpperCase()}</b><em>${esc(p.name.length > 28 ? `${p.name.slice(0, 27)}…` : p.name)}</em>`,
    iconSize: null,
  });

  const COMPASS = ['bắc', 'đông bắc', 'đông', 'đông nam', 'nam', 'tây nam', 'tây', 'tây bắc'];
  const bearing = (a, b) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
  function simplify(pts, tol) {
    // Douglas–Peucker on metre coordinates; keeps the indexes of the corner points
    const keep = new Set([0, pts.length - 1]);
    const rec = (i, j) => {
      let best = -1; let bd = tol;
      for (let k = i + 1; k < j; k++) {
        const [ax, ay] = pts[i]; const [bx, by] = pts[j]; const [px, py] = pts[k];
        const L2 = (bx - ax) ** 2 + (by - ay) ** 2;
        const t = L2 ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L2)) : 0;
        const d = Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
        if (d > bd) { bd = d; best = k; }
      }
      if (best > 0) { keep.add(best); rec(i, best); rec(best, j); }
    };
    rec(0, pts.length - 1);
    return [...keep].sort((a, b) => a - b);
  }
  function polyDist(p, poly) {
    let inside = false;
    let d = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [x1, y1] = poly[i]; const [x2, y2] = poly[j];
      if ((y1 > p[1]) !== (y2 > p[1]) && p[0] < ((x2 - x1) * (p[1] - y1)) / (y2 - y1) + x1) inside = !inside;
      const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      const t = L2 ? Math.max(0, Math.min(1, ((p[0] - x1) * (x2 - x1) + (p[1] - y1) * (y2 - y1)) / L2)) : 0;
      d = Math.min(d, Math.hypot(p[0] - (x1 + t * (x2 - x1)), p[1] - (y1 + t * (y2 - y1))));
    }
    return inside ? 0 : d;
  }

  function steps(path, from, to) {
    // Merge the walk into straight legs, then say direction, distance, street, what it passes and the turn
    const pts = path.map((n) => NXY[n]);
    const corner = simplify(pts, 6);
    const legs = [];
    for (let c = 0; c < corner.length - 1; c++) {
      const i = corner[c]; const j = corner[c + 1];
      let len = 0; const names = {};
      for (let k = i; k < j; k++) {
        const d = dist(pts[k], pts[k + 1]); len += d;
        const w = wayName(path[k], path[k + 1]); if (w) names[w] = (names[w] || 0) + d;
      }
      const name = Object.entries(names).sort((a, b) => b[1] - a[1])[0];
      const leg = { len, dir: bearing(pts[i], pts[j]), i, j, name: name && name[1] > len / 2 ? name[0] : '' };
      const prev = legs[legs.length - 1];
      const turn = prev ? ((leg.dir - prev.dir + 540) % 360) - 180 : 0;
      if (prev && (len < 12 || prev.len < 12 || Math.abs(turn) < 30)) {
        if (prev.len < 12 && len >= 12) prev.dir = leg.dir;
        prev.len += len; prev.j = j; prev.name = prev.name || leg.name;
      } else legs.push(leg);
    }
    const skip = new Set([from.bld, to.bld]);
    const metres = (m) => Math.max(5, Math.round(m / 5) * 5);
    const lines = [];
    legs.forEach((leg, n) => {
      const seen = [];
      for (let k = leg.i; k <= leg.j; k++) {
        BLD.forEach((b) => {
          if (b.g === 'util' && b.id.startsWith('DX')) return;
          if (!skip.has(b.id) && !seen.includes(b.id) && polyDist(pts[k], b.xy) < 14) seen.push(b.id);
        });
      }
      seen.forEach((id) => skip.add(id));
      const pass = seen.slice(0, 3).map((id) => bld[id].name);
      const where = COMPASS[Math.round(leg.dir / 45) % 8];
      const start = n === 0
        ? (from.bld ? `Ra khỏi ${bld[from.bld].name}, đi` : `Từ ${from.name}, đi`)
        : 'Đi';
      let t = `${start} về hướng ${where} khoảng ${metres(leg.len)} m`;
      if (leg.name) t += ` theo ${/^(Đường|Phố|Ngõ)/.test(leg.name) ? leg.name.replace(/^Đường/, 'đường').replace(/^Phố/, 'phố').replace(/^Ngõ/, 'ngõ') : leg.name}`;
      if (pass.length) t += `, qua ${pass.join(', ')}`;
      const next = legs[n + 1];
      if (next) {
        const turn = ((next.dir - leg.dir + 540) % 360) - 180;
        t += Math.abs(turn) > 150 ? ', rồi quay ngược lại.'
          : Math.abs(turn) < 50 ? `, rồi đi chếch sang ${turn > 0 ? 'phải' : 'trái'}.`
            : `, rồi rẽ ${turn > 0 ? 'phải' : 'trái'}.`;
      } else {
        t += `, tới ${to.bld ? bld[to.bld].name : to.name}.`;
      }
      lines.push(t);
    });
    return lines;
  }

  const gmaps = (from, to) => {
    const ll = (p) => pos(p).map((v) => v.toFixed(6)).join(',');
    return `https://www.google.com/maps/dir/?api=1${from ? `&origin=${ll(from)}` : ''}&destination=${ll(to)}&travelmode=walking`;
  };
  const gLink = (from, to) => {
    const a = document.createElement('a');
    a.className = 'map__gm'; a.href = gmaps(from, to); a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Mở chỉ đường trên Google Maps';
    return a;
  };

  function selectOnMap(id) {
    BLD.forEach((b) => b.layer.setStyle(styleOf(b, b.id === id ? 'sel' : null)));
    Object.entries(gateMarkers).forEach(([g, m]) => m.getElement() && m.getElement().classList.toggle('is-sel', g === id));
    paintEnds();
  }
  function paintEnds() {
    const { from, to } = state;
    BLD.forEach((b) => {
      if (from && from.bld === b.id) b.layer.setStyle(styleOf(b, 'from'));
      else if (to && to.bld === b.id) b.layer.setStyle(styleOf(b, 'to'));
    });
  }

  function refresh(fit) {
    const { from, to } = state;
    BLD.forEach((b) => {
      b.layer.setStyle(styleOf(b));
      const tip = b.layer.getTooltip().getElement();
      if (tip) tip.style.visibility = (from && from.bld === b.id) || (to && to.bld === b.id) ? 'hidden' : '';
    });
    paintEnds();
    pickers.from.input.value = from ? from.name : pickers.from.input.value;
    pickers.to.input.value = to ? to.name : pickers.to.input.value;
    pickers.from.clear.hidden = !from && !pickers.from.input.value;
    pickers.to.clear.hidden = !to && !pickers.to.input.value;
    pinLayer.clearLayers();
    routeLayer.clearLayers();
    [[from, 'a'], [to, 'b']].forEach(([p, k]) => { if (p) L.marker(pos(p), { icon: pinIcon(k, p), interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(pinLayer); });
    Object.entries(gateMarkers).forEach(([g, m]) => {
      const tip = m.getTooltip() && m.getTooltip().getElement();
      if (tip) tip.style.visibility = (from && from.gate === g) || (to && to.gate === g) ? 'hidden' : '';
    });
    out.innerHTML = '';
    const say = (t) => { const p = document.createElement('p'); p.textContent = t; out.append(p); return p; };

    if (from && to) {
      const same = nodeKey(from) === nodeKey(to);
      const r = same ? null : shortest(nodeKey(from), nodeKey(to));
      if (from.far) {
        say(`Bạn đang ở cách trường khoảng ${(from.far / 1000).toFixed(1)} km, ngoài phạm vi bản đồ này. Hãy dùng Google Maps để tới cổng trường trước.`);
        out.append(gLink(from, to));
      } else if (r) {
        const line = [pos(from), ...r.path.map((n) => data.n[n]), pos(to)];
        L.polyline(line, { color: '#fff', weight: 10, opacity: 0.95, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(routeLayer);
        L.polyline(line, { color: '#1A73E8', weight: 6, opacity: 1, lineCap: 'round', lineJoin: 'round', interactive: false, className: 'lroute' }).addTo(routeLayer);
        const m = Math.max(10, Math.round(r.length / 10) * 10);
        const min = Math.max(1, Math.round(m / WALK_M_PER_MIN));
        const h = document.createElement('p'); h.className = 'map__sum';
        const b = document.createElement('strong'); b.textContent = `Khoảng ${m} m, ${min} phút đi bộ`;
        h.append(b, document.createTextNode(` từ ${from.name} đến ${to.name}.`));
        out.append(h);
        const ol = document.createElement('ol'); ol.className = 'map__steps';
        steps(r.path, from, to).forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.append(li); });
        out.append(ol);
        if (to.sub && to.kind !== 'Tòa nhà' && to.kind !== 'Cổng') say(`Nơi cần đến: ${to.name}, ${to.sub}.`);
        out.append(gLink(from, to));
        const f = say('Đường vẽ theo lối đi thật trên OpenStreetMap, số mét tính theo tọa độ thật, đi bộ 75 m mỗi phút. Lối đi trong trường có thể bị chắn tạm thời, hãy để ý biển chỉ dẫn.');
        f.className = 'map__fine';
      } else if (same) {
        say(`${from.name} và ${to.name} ở cùng một tòa nhà. Bạn chỉ cần tìm đúng tầng hoặc phòng.`);
      } else {
        say('Chưa tìm được đường đi giữa hai điểm này.');
      }
    } else if (from || to) {
      const p = from || to;
      say(`${from ? 'Điểm đang ở' : 'Điểm đến'}: ${p.name}${p.sub ? ` (${p.sub})` : ''}. Chọn thêm ${from ? 'nơi bạn muốn đến' : 'nơi bạn đang ở'} để xem đường đi.`);
      if (to) out.append(gLink(null, to));
    } else {
      say('Chọn nơi bạn đang ở và nơi muốn đến, bấm “Dùng vị trí của tôi”, hoặc chạm thẳng vào một tòa nhà trên bản đồ.');
    }

    if (!fit) return;
    const anim = { animate: !reduce.matches };
    const layers = routeLayer.getLayers();
    if (layers.length) map.fitBounds(layers[0].getBounds(), { padding: [50, 50], maxZoom: 19, ...anim });
    else if (from && to && !from.far) map.fitBounds(L.latLngBounds([pos(from), pos(to)]), { padding: [60, 60], maxZoom: 19, ...anim });
    else if (from || to) map.setView(pos(to || from), 18.5, anim);
    else fitAll();
  }

  /* Public hooks, used by the finder and the assistant */
  const stop = new Set(('o dau cho nao di den toi tu chi duong la cua muon hoi tim nam cac may phong nha ve lam sao the nao khu vuc cho duong').split(' '));
  function findPlace(text) {
    const words = wordsOf(norm(text)).filter((w) => !stop.has(w) || /^[a-z]\d$/.test(w));
    if (!words.length) return null;
    const hit = P.map((p) => {
      if (!words.every((w) => p.hay.some((h) => h === w || (w.length >= 3 && h.startsWith(w))))) return null;
      if (words.length > 1 && words.some((w) => w.length < 4) && !p.nt.includes(words.join(' '))) return null;
      const extra = p.hay.length - words.length;
      return { p, score: (p.nt === words.join(' ') ? -50 : 0) + (p.kind === 'Tòa nhà' && /^[a-z]\d$/.test(words[0]) && p.id.toLowerCase() === words[0] ? -30 : 0) + extra * 0.1 };
    }).filter(Boolean).sort((a, b) => a.score - b.score);
    return hit.length ? hit[0].p : null;
  }
  function show(fromId, toId) {
    if (fromId) state.from = byId[fromId] || state.from;
    if (toId) state.to = byId[toId] || state.to;
    markActive(state.to ? 'to' : 'from');
    refresh(true);
    const sec = document.getElementById('ban-do');
    if (sec) page.jump('ban-do');
  }
  window.ulisMap = { places: P, byId, findPlace, show, route: (a, b) => show(a, b), map };

  fitAll(false);
  zoomClass();
  refresh(false);
})();
