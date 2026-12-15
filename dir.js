/* Directory filter and "show on map" buttons */
(function () {
  const root = document.querySelector('[data-dir-q]');
  const ul = window.ulis;
  if (!root || !ul) return;
  const cards = [...document.querySelectorAll('.dcard')].map((c) => ({ c, hay: ul.wordsOf(ul.norm(c.dataset.k || '')) }));
  const note = document.querySelector('[data-dir-n]');
  const none = document.querySelector('[data-dir-none]');
  function run() {
    const words = ul.wordsOf(ul.norm(root.value));
    let n = 0;
    cards.forEach((x) => {
      const ok = !words.length || ul.matches(x.hay, words);
      x.c.hidden = !ok;
      if (ok) n += 1;
    });
    note.textContent = words.length ? `${n} mục khớp` : '';
    none.hidden = n > 0;
  }
  root.addEventListener('input', run);
  document.querySelectorAll('.dcard__map').forEach((b) => {
    b.addEventListener('click', () => {
      const m = window.ulisMap;
      const p = m && m.findPlace(b.dataset.place);
      if (p) m.show(null, p.id);
    });
  });
})();
