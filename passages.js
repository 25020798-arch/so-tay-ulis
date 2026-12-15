/* Second opinion for the assistant: searches the handbook text on this very page (BM25 + phrase bonus), so topics the
   hand-written answers do not cover are still found, and so wrong keyword hits can be overruled. No server, no model. */
(function (root) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd');
  const toks = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

  const STOP = new Set(('la cua nao o dau bao nhieu co khong toi minh em ban gi nhu the lam sao de va voi cho hay can phai nen ma ' +
    'duoc se nhe a oi vay cac mot nay kia trong tai tu den ve hoi muon biet xin vui long giup cam on cach nhung thi bi roi ' +
    'nhieu it sao vay the nao kieu nua cung con nhe nha ah u uh thu ra vao khi neu thay ai gi ' +
    'the is are of to in on for and or a an how what do does i my').split(' '));

  // Short forms and wording people use, rewritten to the words the handbook uses (applied to the normalized question).
  const REWRITE = [
    [/\bmon hoc\b/g, 'hoc phan'], [/\bmon\b/g, 'hoc phan'], [/\bdkhp\b/g, 'dang ky hoc phan'], [/\bdk\b/g, 'dang ky'],
    [/\bsv\b/g, 'sinh vien'], [/\bhp\b/g, 'hoc phi'], [/\bclb\b/g, 'cau lac bo'], [/\bktx\b/g, 'ky tuc xa'], [/\bki tuc xa\b/g, 'ky tuc xa'],
    [/\brl\b/g, 'ren luyen'], [/\bqmk\b/g, 'quen mat khau'], [/\bsdt\b/g, 'so dien thoai'], [/\bso dt\b/g, 'so dien thoai'],
    [/\bkhoa luan\b/g, 'khoa luan kltn'], [/\bgpa\b/g, 'gpa diem trung binh'], [/\bdiem f\b/g, 'diem f no hoc phan'],
    [/\btot nghiep\b/g, 'tot nghiep xet tot nghiep'], [/\bhoc bong\b/g, 'hoc bong'], [/\bbhyt\b/g, 'bao hiem y te bhyt'],
    [/\bchuan dau ra\b/g, 'chuan dau ra ngoai ngu'], [/\bhoc lai\b/g, 'hoc lai cai thien'], [/\bbao luu\b/g, 'bao luu nghi hoc'],
    [/\bcanh bao\b/g, 'canh bao hoc vu'],
  ];
  const expand = (q) => REWRITE.reduce((s, [re, to]) => s.replace(re, to), norm(q).replace(/(^| )(thong tin|chi tiet)(?= |$)/g, ' '));

  const lev = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let min = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < min) min = cur[j];
      }
      if (min > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  };

  let index = null;

  const SKIP = 'script, style, svg, nav, footer, dialog, .chat, .chat-open, .finder, .hd, .mnav, .lang, #gt-el, .theme, [data-lookup] form, .sr';
  const UNIT = 'h2, h3, h4, summary, p, li, tr, figcaption, dd';
  const LEAD = /^(h2|h3|h4|summary)$/;

  function build() {
    const root0 = document.querySelector('main') || document.body;
    const list = [];
    const df = new Map();
    let h2 = ''; let h3 = ''; let n = 0;
    const seen = new Set();
    root0.querySelectorAll(UNIT).forEach((el) => {
      if (el.closest(SKIP)) return;
      const tag = el.tagName.toLowerCase();
      let text;
      if (tag === 'li') {
        const c = el.cloneNode(true);
        c.querySelectorAll('ul, ol, details').forEach((x) => x.remove());
        text = c.textContent;
      } else if (tag === 'tr') {
        text = [...el.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' – ');
      } else {
        text = el.textContent;
      }
      text = text.replace(/\s+/g, ' ').trim();
      if (tag === 'h2') { h2 = text; h3 = ''; } else if (tag === 'h3') h3 = text;
      if (text.length < (LEAD.test(tag) ? 4 : 24)) return;
      const key = tag + text;
      if (seen.has(key)) return;
      seen.add(key);
      const sum = el.closest('details') && el.closest('details').querySelector(':scope > summary');
      const head = [h2, h3, sum && sum.textContent.replace(/\s+/g, ' ').trim()].filter(Boolean).join(' › ');
      const body = toks(text);
      const ctx = toks(head);
      const tf = new Map();
      body.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
      ctx.forEach((w) => tf.set(w, (tf.get(w) || 0) + 0.6));
      tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1));
      if (!el.id) el.id = `pas-${n}`;
      list.push({ el, id: el.id, tag, text, head, tf, len: body.length + ctx.length * 0.6, norm: ` ${body.join(' ')} `, headNorm: ` ${ctx.join(' ')} `, i: n });
      n++;
    });
    const avg = list.reduce((s, u) => s + u.len, 0) / (list.length || 1);
    return { list, df, avg, N: list.length, vocab: [...df.keys()] };
  }

  function queryTerms(q) {
    const words = toks(expand(q)).filter((w) => !STOP.has(w));
    return [...new Set(words)];
  }

  // A query word may match a few vocabulary words (exact, longer word it starts, or a small typo).
  function variants(w) {
    const out = new Map([[w, 1]]);
    if (w.length >= 3) {
      for (const v of index.vocab) {
        if (v === w) continue;
        if (v.length > w.length && v.startsWith(w) && w.length >= 3) out.set(v, Math.max(out.get(v) || 0, 0.7));
        else if (w.length >= 5 && lev(w, v, 1) <= 1) out.set(v, Math.max(out.get(v) || 0, 0.6));
      }
    }
    return out;
  }

  function search(q, limit) {
    if (!index) index = build();
    const terms = queryTerms(q);
    if (!terms.length || !index.N) return { terms, hits: [], confident: false };
    const { list, df, avg, N } = index;
    const idf = (w) => Math.log(1 + (N - (df.get(w) || 0) + 0.5) / ((df.get(w) || 0) + 0.5));
    const vs = terms.map((w) => ({ w, v: variants(w) }));
    const known = vs.filter((t) => [...t.v.keys()].some((x) => df.has(x)));
    const unknown = vs.filter((t) => t.w.length >= 3 && ![...t.v.keys()].some((x) => df.has(x))).map((t) => t.w);
    if (!known.length) return { terms, unknown, hits: [], confident: false };
    const maxIdf = known.reduce((s, t) => s + Math.max(...[...t.v.keys()].map((x) => (df.has(x) ? idf(x) : 0))), 0);
    const k1 = 1.3; const b = 0.5;
    const scored = list.map((u) => {
      let s = 0; let hit = 0;
      known.forEach((t) => {
        let best = 0;
        t.v.forEach((wt, x) => {
          const f = u.tf.get(x);
          if (!f) return;
          const sc = wt * idf(x) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * u.len) / avg)));
          if (sc > best) best = sc;
        });
        if (best > 0) hit++;
        s += best;
      });
      const ws = known.map((t) => t.w);
      for (let i = 0; i + 1 < ws.length; i++) {
        const bg = ` ${ws[i]} ${ws[i + 1]} `;
        if (u.norm.includes(bg)) s += 1.5; else if (u.headNorm.includes(bg)) s += 1;
      }
      const coverage = hit / known.length;
      if (!terms.includes('kep') && (u.headNorm.includes(' kep ') || u.norm.includes(' bk '))) s *= 0.5; // double-degree text only when asked for
      s *= Math.min(1, (u.len + 6) / 22); // one-word labels match everything
      if (LEAD.test(u.tag)) s *= 0.85; // headings carry little on their own; the units under them do
      return { u, s: s * (0.35 + 0.65 * coverage), coverage };
    }).filter((r) => r.s > 0).sort((a, c) => c.s - a.s);
    const top = scored[0];
    let rel = top ? top.s / maxIdf : 0;
    // The question is (nearly) the title of a section: that is as good a match as it gets.
    if (top && known.length >= 2) {
      const last = [top].find((r) => known.every((t) => [...t.v.keys()].some((x) => r.u.headNorm.includes(` ${x} `))));
      if (last && last.coverage >= 0.99) rel = Math.max(rel, 0.9);
    }
    return { terms, unknown, hits: scored.slice(0, limit || 5), top, rel, confident: !!top && top.coverage >= 0.7 && rel >= 0.75 };
  }

  // Text to show for a hit: the unit itself, plus what follows it in the same section when it is short (or a heading).
  function excerpt(hit) {
    const u = hit.u;
    const clip = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
    let first = u.text;
    if (u.tag === 'tr') {
      const t = u.el.closest('table');
      const heads = t ? [...t.querySelectorAll('thead th')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()) : [];
      const cells = [...u.el.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim());
      if (heads.length === cells.length) first = cells.map((c, i) => (c ? `${heads[i]}: ${c}` : '')).filter(Boolean).join('; ');
    }
    const out = [clip(first, 420)];
    if (u.tag === 'tr' || (!LEAD.test(u.tag) && u.text.length >= 120)) return out;
    let len = first.length;
    for (let i = u.i + 1; i < index.list.length && out.length < 4 && len < 380; i++) {
      const nx = index.list[i];
      if (LEAD.test(nx.tag) && nx.tag !== 'summary') break;
      if (nx.head !== u.head && !LEAD.test(u.tag)) break;
      if (nx.tag === 'tr') break;
      out.push(clip(nx.text, 240));
      len += nx.text.length;
    }
    return out;
  }

  // How much of the question a hand-written answer really talks about (its question and answer text, not its hidden keyword bag).
  function entryCover(entry, q) {
    const have = new Set(toks(`${entry.q} ${entry.a.join(' ')}`));
    const words = [...new Set(toks(q).filter((w) => !STOP.has(w)))];
    if (!words.length) return 0;
    const ok = words.filter((w) => {
      const alt = [w, ...toks(expand(w))];
      return alt.some((x) => have.has(x) || (x.length >= 5 && [...have].some((h) => h.length >= 5 && lev(x, h, 1) <= 1)));
    });
    return ok.length / words.length;
  }

  // Is the question already (nearly) the title of the hand-written answer?
  function qCover(entry, q) {
    const have = new Set(toks(entry.q));
    const words = [...new Set(toks(q).filter((w) => !STOP.has(w)))];
    return words.length ? words.filter((w) => have.has(w)).length / words.length : 0;
  }

  root.UlisPassages = { search, excerpt, entryCover, qCover, reset: () => { index = null; } };
})(window);
