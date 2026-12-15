/* Language bridge: spots an English question and rewrites it as Vietnamese keywords (no diacritics) for the Vietnamese search and answers. */
(function (root) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');

  // English phrase -> Vietnamese keywords. Longest phrase wins, so keep specific phrases next to general ones.
  const PHRASES = [
    ['tuition fees', 'hoc phi'], ['tuition fee', 'hoc phi'], ['tuition', 'hoc phi'], ['pay tuition', 'nop hoc phi'], ['unpaid tuition', 'no hoc phi'],
    ['tuition waiver', 'mien giam hoc phi'], ['fee waiver', 'mien giam hoc phi'], ['exemption', 'mien giam hoc phi'], ['waiver', 'mien giam hoc phi'],
    ['social allowance', 'tro cap xa hoi'], ['allowance', 'tro cap xa hoi'], ['financial aid', 'mien giam hoc phi tro cap xa hoi'],
    ['scholarships', 'hoc bong'], ['scholarship', 'hoc bong'], ['bursary', 'hoc bong'],
    ['health insurance', 'bao hiem y te bhyt'], ['medical insurance', 'bao hiem y te bhyt'], ['insurance', 'bao hiem y te bhyt'],
    ['transcripts', 'bang diem'], ['transcript', 'bang diem'], ['grade report', 'bang diem'],
    ['student id card', 'the sinh vien'], ['student card', 'the sinh vien'], ['id card', 'the sinh vien'], ['lost card', 'mat the sinh vien lam lai the'],
    ['confirmation letter', 'giay xac nhan'], ['student certificate', 'giay xac nhan'], ['certificate', 'giay xac nhan'], ['one stop', 'mot cua'], ['one-stop', 'mot cua'],
    ['leave of absence', 'nghi hoc co thoi han bao luu'], ['take a break', 'nghi hoc co thoi han'], ['suspend my studies', 'nghi hoc co thoi han'], ['suspend', 'nghi hoc co thoi han'],
    ['resume studies', 'hoc tiep'], ['return to study', 'hoc tiep'], ['drop out', 'thoi hoc'], ['withdraw', 'thoi hoc'], ['dismissed', 'buoc thoi hoc'],
    ['failed a course', 'diem f truot mon'], ['fail a course', 'diem f truot mon'], ['failing grade', 'diem f truot mon'], ['failed', 'diem f truot mon'], ['fail', 'diem f truot mon'], ['f grade', 'diem f'],
    ['retake', 'hoc lai'], ['resit', 'hoc lai'], ['repeat a course', 'hoc lai'], ['improve my grade', 'hoc cai thien diem'], ['grade improvement', 'hoc cai thien diem'],
    ['academic warning', 'canh bao hoc vu'], ['academic probation', 'canh bao hoc vu'], ['warning', 'canh bao hoc vu'],
    ['disciplinary action', 'ky luat'], ['disciplinary', 'ky luat'], ['discipline', 'ky luat'], ['punishment', 'ky luat'],
    ['training score', 'diem ren luyen'], ['conduct score', 'diem ren luyen'], ['conduct', 'diem ren luyen'], ['rewards', 'khen thuong'], ['commendation', 'khen thuong'],
    ['off-campus housing', 'ngoai tru o tro'], ['off campus', 'ngoai tru o tro'], ['renting', 'ngoai tru o tro thue nha'], ['rent a room', 'ngoai tru o tro thue nha'], ['temporary residence', 'tam tru ngoai tru'], ['residence registration', 'tam tru ngoai tru'],
    ['dormitory', 'ky tuc xa noi tru'], ['dormitories', 'ky tuc xa noi tru'], ['dorms', 'ky tuc xa noi tru'], ['dorm', 'ky tuc xa noi tru'], ['boarding', 'ky tuc xa noi tru'],
    ['exchange program', 'trao doi nuoc ngoai'], ['exchange', 'trao doi nuoc ngoai'], ['study abroad', 'trao doi nuoc ngoai du hoc'], ['overseas', 'nuoc ngoai'], ['abroad', 'nuoc ngoai'], ['passport', 'ho chieu'],
    ['internships', 'thuc tap'], ['internship', 'thuc tap'], ['jobs', 'viec lam'], ['job', 'viec lam'], ['career', 'viec lam thuc tap'], ['employment', 'viec lam'], ['cv', 'viec lam thuc tap cv'],
    ['student clubs', 'cau lac bo'], ['clubs', 'cau lac bo'], ['club', 'cau lac bo'], ['youth union', 'doan hoi'], ['student union', 'doan hoi'], ['volunteering', 'tinh nguyen'], ['volunteer', 'tinh nguyen'],
    ['five good students', 'sinh vien 5 tot'], ['5 good', 'sinh vien 5 tot'],
    ['scientific research', 'nghien cuu khoa hoc nckh'], ['research', 'nghien cuu khoa hoc nckh'], ['startup', 'khoi nghiep'], ['start-up', 'khoi nghiep'], ['incubation', 'uom mam khoi nghiep'],
    ['graduation thesis', 'khoa luan tot nghiep'], ['thesis', 'khoa luan tot nghiep'], ['graduate', 'tot nghiep'], ['graduation', 'tot nghiep'], ['diploma', 'tot nghiep bang'],
    ['double degree', 'bang kep'], ['second degree', 'bang kep'], ['second major', 'bang kep'],
    ['language requirement', 'chuan dau ra ngoai ngu'], ['english requirement', 'chuan dau ra ngoai ngu'], ['output standard', 'chuan dau ra ngoai ngu'], ['english certificate', 'chuan dau ra ngoai ngu chung chi'], ['ielts', 'chuan dau ra ngoai ngu chung chi'],
    ['green lane', 'lan xanh'], ['graduate early', 'lan xanh tot nghiep som'], ['early graduation', 'lan xanh tot nghiep som'],
    ['course registration', 'dang ky hoc phan'], ['register for courses', 'dang ky hoc phan'], ['register courses', 'dang ky hoc phan'], ['register for classes', 'dang ky hoc phan'], ['enrol', 'dang ky hoc phan'], ['enroll', 'dang ky hoc phan'], ['registration', 'dang ky hoc phan'], ['add or drop', 'dang ky huy hoc phan'], ['courses', 'hoc phan'], ['course', 'hoc phan'], ['classes', 'hoc phan'],
    ['timetable', 'thoi khoa bieu'], ['schedule', 'thoi khoa bieu'], ['credits', 'tin chi'], ['credit', 'tin chi'], ['gpa', 'gpa diem trung binh'], ['cpa', 'gpa cpa'], ['grades', 'diem'], ['grade', 'diem'], ['score', 'diem'],
    ['forgot my password', 'quen mat khau'], ['forgot password', 'quen mat khau'], ['reset password', 'quen mat khau'], ['change password', 'doi mat khau'], ['password', 'mat khau'],
    ['log in', 'dang nhap'], ['login', 'dang nhap'], ['sign in', 'dang nhap'], ['student account', 'tai khoan'], ['account', 'tai khoan'], ['portal', 'portal'],
    ['phone numbers', 'so dien thoai lien he'], ['phone number', 'so dien thoai lien he'], ['phone', 'so dien thoai'], ['hotline', 'duong day nong'], ['contact', 'lien he'], ['email', 'email'], ['directory', 'danh ba'],
    ['rector', 'hieu truong'], ['principal', 'hieu truong'], ['president', 'hieu truong'], ['vice rector', 'pho hieu truong'], ['dean', 'truong khoa'], ['history', 'lich su'], ['mission', 'su menh'],
    ['mental health', 'tu van tam ly upc'], ['counseling', 'tu van tam ly upc'], ['counselling', 'tu van tam ly upc'], ['psychological', 'tu van tam ly upc'],
    ['training office', 'phong dao tao'], ['academic affairs', 'phong dao tao'], ['student affairs', 'phong dao tao nguoi hoc'],
    ['library', 'thu vien'], ['canteen', 'nha an can tin'], ['cafeteria', 'nha an can tin'], ['dining hall', 'nha an'], ['gymnasium', 'nha the thao'], ['gym', 'nha the thao'], ['sports', 'the thao'], ['playground', 'san'],
    ['main gate', 'cong chinh pham van dong'], ['xuan thuy gate', 'cong 144 xuan thuy'], ['pham van dong gate', 'cong pham van dong'], ['gate', 'cong'], ['gates', 'cong'],
    ['campus map', 'ban do'], ['map', 'ban do'], ['directions', 'chi duong'], ['how do i get to', 'chi duong den'], ['how to get to', 'chi duong den'], ['how can i get to', 'chi duong den'], ['route', 'chi duong'], ['building', 'toa nha'],
    ['where is', 'o dau'], ["where's", 'o dau'], ['where can i find', 'o dau'], ['where do i', 'o dau'], ['where', 'o dau'], ['located', 'o dau'], ['location', 'o dau'], ['find', 'tim'],
    ['from', 'tu'], ['to', 'den'], ['freshmen', 'tan sinh vien nam nhat'], ['freshman', 'tan sinh vien nam nhat'], ['first year', 'nam nhat'], ['new student', 'tan sinh vien'], ['new students', 'tan sinh vien'],
    ['party', 'dang'], ['communist party', 'dang doan'], ['health check', 'kham suc khoe'], ['health', 'suc khoe'],
    ['opening hours', 'gio lam viec'], ['office hours', 'gio lam viec'], ['deadline', 'han nop'], ['submit', 'nop ho so'], ['application', 'ho so don'], ['documents', 'ho so'], ['procedure', 'thu tuc'], ['process', 'quy trinh thu tuc'], ['requirements', 'dieu kien'], ['conditions', 'dieu kien'],
  ].map(([en, vi]) => [en, vi]).sort((a, b) => b[0].length - a[0].length);

  // Words that only an English sentence has (nothing in Vietnamese typed without diacritics looks like these)
  const MARKERS = new Set(('the is are was were what how where when why which who whom does did can could would should will my your our please need want tell about ' +
    'and for of with from have has get give help know any there this that these those it its am been being into than then also just ' +
    'where\'s what\'s how\'s i\'m i\'d i\'ll').split(' '));

  const wordsOf = (s) => (s.toLowerCase().match(/[a-z']+/g) || []);
  const hasMarks = (s) => /[ăâêôơưđà-ỹ]/i.test(s);

  function isEnglish(text) {
    if (!text || hasMarks(text)) return false;
    const w = wordsOf(text);
    if (!w.length) return false;
    const strong = w.filter((x) => MARKERS.has(x)).length;
    if (strong >= 1) return true;
    // Only content words ("tuition fee", "library"): English when all of them are in the glossary
    const joined = ` ${w.join(' ')} `;
    const known = PHRASES.filter(([en]) => joined.includes(` ${en} `) && /[a-z]/.test(en));
    if (!known.length) return false;
    const rest = known.reduce((s, [en]) => s.split(` ${en} `).join(' '), joined).trim();
    return rest.split(/\s+/).filter(Boolean).length <= 1 && known.some(([en]) => en.length > 3);
  }

  function toVi(text) {
    let s = ` ${text.toLowerCase().replace(/[^a-z0-9'+\- ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
    let out = s;
    PHRASES.forEach(([en, vi]) => {
      if (!/[a-z]/.test(en)) return;
      if (en === 'from' || en === 'to') return;
      const token = ` ${en} `;
      let guard = 0;
      while (out.includes(token) && guard++ < 6) out = out.replace(token, ` \u0001${vi}\u0002 `);
    });
    // "from X to Y" keeps the Vietnamese route pattern "tu X den Y"
    out = out.replace(/ from (.+?) to (.+?) /, ' tu $1 den $2 ');
    // keep translated chunks and bare codes like A1, 144, B2; drop English filler
    const keep = [];
    out.split(/(\u0001[^\u0002]*\u0002)/).forEach((part) => {
      if (part.startsWith('\u0001')) keep.push(part.slice(1, -1));
      else part.split(/\s+/).forEach((x) => { if (x && (/\d/.test(x) || x === 'tu' || x === 'den')) keep.push(x); });
    });
    return norm(keep.join(' ')).replace(/\s+/g, ' ').trim() || text;
  }

  root.UlisLang = { isEnglish, toVi };
})(window);
