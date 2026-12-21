(function () {
  const LANG_CODES = window.QUIZ_LANG_CODES;
  const LOCALES = window.QUIZ_LOCALES;
  const POS = window.QUIZ_POS;
  const MNEMONICS = window.QUIZ_MNEMONICS;
  const HINT_CLUES = window.QUIZ_HINT_CLUES;
  const HINTS_STORAGE_KEY = 'skeleton-quiz-hints-global';

  /** @type {Record<number, 1 | 2>} per-part progressive hint level (0 = absent) */
  let rowHintLevel = {};

  const OPTIONAL_SUFFIX = {
    es: ['hueso', 'huesos', 'articulacion', 'articulaciones'],
    en: ['bone', 'bones', 'joint', 'joints'],
    ru: ['кость', 'кости', 'сустав', 'суставы'],
  };

  function parseLang() {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q && LANG_CODES.includes(q)) return q;
    const stored = localStorage.getItem('skeleton-quiz-lang');
    if (stored && LANG_CODES.includes(stored)) return stored;
    return 'es';
  }

  function setLang(code, replaceUrl) {
    if (!LANG_CODES.includes(code)) return;
    currentLang = code;
    localStorage.setItem('skeleton-quiz-lang', code);
    ITEMS = LOCALES[code].items;
    ui = LOCALES[code].ui;
    order = ITEMS.map((_, i) => i);
    applyDocumentMeta();
    updateLangSwitcher();
    if (replaceUrl) {
      const url = new URL(window.location.href);
      if (code === 'es') url.searchParams.delete('lang');
      else url.searchParams.set('lang', code);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    render();
    document.getElementById('score').textContent = '';
    if (window.SkeletonAudioTour) window.SkeletonAudioTour.onLangChange();
  }

  let currentLang = parseLang();
  let ITEMS = LOCALES[currentLang].items;
  let ui = LOCALES[currentLang].ui;
  let order = ITEMS.map((_, i) => i);

  function norm(raw) {
    let s = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (currentLang === 'ru') s = s.replace(/\u0451/g, '\u0435');
    if (currentLang === 'ru') {
      s = s.replace(/[^a-z\u0430-\u044f\s]/g, ' ');
    } else {
      s = s.replace(/[^a-z\s]/g, ' ');
    }
    s = s.replace(/\s+/g, ' ').trim();
  for (const w of OPTIONAL_SUFFIX[currentLang] || []) {
      const re =
        currentLang === 'ru'
          ? new RegExp('(?:^|\\s)' + w + '(?:\\s|$)', 'g')
          : new RegExp('\\b' + w + '\\b', 'g');
      s = s.replace(re, ' ').replace(/\s+/g, ' ').trim();
    }
    return s;
  }

  function normAlt(alt) {
    return norm(alt);
  }

  /** @type {Map<string, Set<string>>} */
  const normalizedCache = new Map();

  function altSetForGroup(itemIndex, groupIndex) {
    const key = currentLang + ':' + itemIndex + ':' + groupIndex;
    if (normalizedCache.has(key)) return normalizedCache.get(key);
    const alts = ITEMS[itemIndex].a[groupIndex].map(normAlt);
    const set = new Set(alts);
    normalizedCache.set(key, set);
    return set;
  }

  function allSubsNormalized(itemIndex) {
    const flat = [];
    const it = ITEMS[itemIndex];
    for (let j = 1; j < it.a.length; j++) {
      for (const a of it.a[j]) flat.push(normAlt(a));
    }
    return flat;
  }

  function applyDocumentMeta() {
    const meta = LOCALES[currentLang].meta;
    document.documentElement.lang = LOCALES[currentLang].htmlLang;
    document.title = meta.title;
    setMeta('description', meta.description);
    setMeta('og:title', meta.ogTitle, 'property');
    setMeta('og:description', meta.ogDescription, 'property');
    document.getElementById('page-title').textContent = ui.h1;
    document.getElementById('page-sub').textContent = ui.sub;
    document.getElementById('btn-check').textContent = ui.check;
    document.getElementById('btn-sol').textContent = ui.showSol;
    document.getElementById('btn-shuffle').textContent = ui.shuffle;
    document.getElementById('btn-reset').textContent = ui.reset;
    document.getElementById('live-label').textContent = ui.live;
    const hintsLabel = document.getElementById('hints-label');
    if (hintsLabel) hintsLabel.textContent = ui.hintsToggle;
    const alts = {
      es: 'Esqueleto humano con números',
      en: 'Numbered human skeleton',
      ru: 'Пронумерованная схема скелета человека',
    };
    document.getElementById('skeleton-img').alt = alts[currentLang];
  }

  function setMeta(name, content, attr) {
    const key = attr || 'name';
    let el = document.querySelector(`meta[${key}="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(key, name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function updateLangSwitcher() {
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const on = btn.dataset.lang === currentLang;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function isOrdered() {
    return order.every((v, k) => v === k);
  }

  function hintsGlobalOn() {
    const el = document.getElementById('hints');
    return el ? el.checked : false;
  }

  function clueText(partN) {
    const pack = HINT_CLUES[currentLang];
    return (pack && pack[partN]) || '';
  }

  function applyRowHintUi(row) {
    const partN = Number(row.dataset.part);
    const level = rowHintLevel[partN] || 0;
    const globalIcons = hintsGlobalOn();
    row.dataset.hintLevel = String(level);
    row.classList.toggle('hint-l1', level >= 1 || globalIcons);
    row.classList.toggle('hint-l2', level >= 2);
    const clue = row.querySelector('.hint-clue');
    if (clue) clue.textContent = level >= 2 ? clueText(partN) : '';
    const btn = row.querySelector('.hint-btn');
    if (btn) {
      btn.dataset.level = String(level);
      btn.setAttribute('aria-pressed', level > 0 ? 'true' : 'false');
    }
  }

  function applyAllRowHints() {
    document.querySelectorAll('#list .row').forEach(applyRowHintUi);
  }

  function cycleRowHint(partN) {
    const cur = rowHintLevel[partN] || 0;
    const next = (cur + 1) % 3;
    if (next === 0) delete rowHintLevel[partN];
    else rowHintLevel[partN] = /** @type {1|2} */ (next);
    const row = document.querySelector(`#list .row[data-part="${partN}"]`);
    if (row) applyRowHintUi(row);
  }

  function clearAllRowHints() {
    rowHintLevel = {};
    applyAllRowHints();
  }

  /**
   * @param {HTMLElement} hintIcons
   * @param {string} text
   * @param {string} className
   */
  function appendHintIconGroup(hintIcons, text, className) {
    if (!text) return;
    if (hintIcons.querySelector('.row-icon')) {
      const sep = document.createElement('span');
      sep.className = 'icon-sep';
      sep.setAttribute('aria-hidden', 'true');
      sep.textContent = '·';
      hintIcons.appendChild(sep);
    }
    const sym = document.createElement('span');
    sym.className = className;
    sym.textContent = text;
    hintIcons.appendChild(sym);
  }

  function render() {
    normalizedCache.clear();
    const L = document.getElementById('list');
    L.innerHTML = '';
    let lastKind = null;
    order.forEach((i) => {
      const it = ITEMS[i];
      if (it.kind !== lastKind && isOrdered()) {
        const h = document.createElement('h2');
        h.textContent = it.kind === 'bone' ? ui.bones : ui.joints;
        L.appendChild(h);
        lastKind = it.kind;
      }
      const r = document.createElement('div');
      r.className = 'row';
      r.dataset.part = String(it.n);
      const lead = document.createElement('div');
      lead.className = 'row-lead';
      const mnem = MNEMONICS[it.n] || { main: '' };
      const num = document.createElement('div');
      num.className = 'num';
      num.textContent = String(it.n);
      lead.appendChild(num);
      const hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'hint-btn';
      hintBtn.textContent = '💡';
      hintBtn.dataset.level = '0';
      hintBtn.setAttribute('aria-pressed', 'false');
      hintBtn.setAttribute('aria-label', ui.hintBtn + ' ' + it.n);
      hintBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        cycleRowHint(it.n);
      });
      const stack = document.createElement('div');
      stack.className = 'field-stack';
      const F = document.createElement('div');
      F.className = 'fields';
      const hintLine = document.createElement('div');
      hintLine.className = 'hint-line';
      const hintIcons = document.createElement('span');
      hintIcons.className = 'hint-icons';
      hintIcons.setAttribute('aria-hidden', 'true');
      appendHintIconGroup(hintIcons, mnem.main, 'row-icon');
      appendHintIconGroup(hintIcons, mnem.compound, 'row-icon row-icon-compound');
      if (mnem.subs) {
        Object.keys(mnem.subs)
          .map(Number)
          .sort((a, b) => a - b)
          .forEach((j) => {
            appendHintIconGroup(hintIcons, mnem.subs[j], 'row-icon row-icon-sub');
          });
      }
      const clue = document.createElement('span');
      clue.className = 'hint-clue';
      clue.setAttribute('aria-live', 'polite');
      hintLine.append(hintIcons, clue);
      stack.append(F, hintLine);
      const audioBtn = document.createElement('button');
      audioBtn.type = 'button';
      audioBtn.className = 'audio-speak';
      audioBtn.dataset.part = String(it.n);
      audioBtn.textContent = '🔊';
      audioBtn.setAttribute('aria-label', ui.audioSpeak + ' ' + it.n);
      audioBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        if (window.SkeletonAudioTour) window.SkeletonAudioTour.playOne(it.n);
      });
      r.append(lead, stack, audioBtn, hintBtn);
      it.a.forEach((alts, j) => {
        if (j === 1) {
          const p = document.createElement('span');
          p.className = 'paren';
          p.textContent = '(';
          F.appendChild(p);
        }
        const inp = document.createElement('input');
        if (j > 0) inp.className = 'sub';
        inp.dataset.i = String(i);
        inp.dataset.j = String(j);
        inp.autocomplete = 'off';
        inp.spellcheck = false;
        inp.placeholder =
          j === 0 ? (it.kind === 'bone' ? ui.bonePh : ui.jointPh) : '…';
        inp.addEventListener('input', () => {
          if (document.getElementById('live').checked) mark(inp);
          else inp.classList.remove('ok', 'ko');
        });
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const all = [...document.querySelectorAll('#list input')];
            const k = all.indexOf(inp);
            (all[k + 1] || all[0]).focus();
          }
        });
        F.appendChild(inp);
      });
      if (it.a.length > 1) {
        const p = document.createElement('span');
        p.className = 'paren';
        p.textContent = ')';
        F.appendChild(p);
      }
      const s = document.createElement('div');
      s.className = 'sol';
      s.textContent = ui.solution + ' ' + it.d;
      stack.appendChild(s);
      L.appendChild(r);
      applyRowHintUi(r);
    });
    if (window.SkeletonAudioTour) window.SkeletonAudioTour.onRender();
  }

  function buildSkeletonPins() {
    const wrap = document.getElementById('skeleton-pins');
    if (!wrap || wrap.childElementCount) return;
    Object.keys(POS).forEach((key) => {
      const n = Number(key);
      const p = POS[n];
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'skeleton-pin';
      pin.dataset.part = String(n);
      pin.style.left = p[0] + '%';
      pin.style.top = p[1] + '%';
      pin.textContent = String(n);
      pin.setAttribute('aria-label', ui.audioPin.replace('{n}', String(n)));
      pin.addEventListener('click', () => {
        if (window.SkeletonAudioTour) window.SkeletonAudioTour.playOne(n);
      });
      wrap.appendChild(pin);
    });
  }

  function itemByPart(n) {
    return ITEMS.find((it) => it.n === n);
  }

  function mark(inp) {
    const i = Number(inp.dataset.i);
    const j = Number(inp.dataset.j);
    const v = norm(inp.value);
    let ok;
    if (j > 0) {
      const subs = allSubsNormalized(i);
      ok = Boolean(v && subs.includes(v));
    } else {
      ok = altSetForGroup(i, j).has(v);
    }
    inp.classList.toggle('ok', ok);
    inp.classList.toggle('ko', !ok);
    return ok;
  }

  function check() {
    let ok = 0;
    let tot = 0;
    document.querySelectorAll('#list .row').forEach((r) => {
      const ins = [...r.querySelectorAll('input')];
      const seen = new Set();
      ins.forEach((inp) => {
        tot++;
        let g = mark(inp);
        const v = norm(inp.value);
        if (Number(inp.dataset.j) > 0 && g) {
          if (seen.has(v)) {
            g = false;
            inp.classList.replace('ok', 'ko');
          }
          seen.add(v);
        }
        if (g) ok++;
      });
    });
    const score = document.getElementById('score');
    score.textContent = `${ok} / ${tot}` + (ok === tot ? ui.scorePerfect : '');
  }

  function showSol() {
    check();
    document.querySelectorAll('#list .row').forEach((r) => {
      r.querySelector('.sol').classList.toggle('show', !!r.querySelector('input.ko'));
    });
  }

  function shuffle() {
    order = order
      .map((v) => [Math.random(), v])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
    render();
    document.getElementById('score').textContent = '';
  }

  function reset() {
    clearAllRowHints();
    order = ITEMS.map((_, i) => i);
    render();
    document.getElementById('score').textContent = '';
  }

  function highlightPart(n, tourMode) {
    const p = POS[n];
    if (!p) return;
    const hl = document.getElementById('hl');
    hl.style.left = p[0] + '%';
    hl.style.top = p[1] + '%';
    hl.style.display = 'block';
    document.querySelectorAll('#list .row').forEach((row) => {
      const on = Number(row.dataset.part) === n;
      if (!tourMode) row.classList.toggle('active', on);
    });
  }

  function focusNum(inp) {
    const it = ITEMS[Number(inp.dataset.i)];
    highlightPart(it.n);
  }

  window.check = check;
  window.showSol = showSol;
  window.shuffle = shuffle;
  window.reset = reset;

  document.getElementById('btn-check').addEventListener('click', check);
  document.getElementById('btn-sol').addEventListener('click', showSol);
  document.getElementById('btn-shuffle').addEventListener('click', shuffle);
  document.getElementById('btn-reset').addEventListener('click', reset);

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang, true));
  });

  document.addEventListener('focusin', (e) => {
    if (e.target.matches('#list input')) focusNum(e.target);
  });

  const hintsEl = document.getElementById('hints');
  const storedHints = localStorage.getItem(HINTS_STORAGE_KEY);
  if (hintsEl && storedHints === '1') hintsEl.checked = true;
  if (hintsEl) {
    hintsEl.addEventListener('change', () => {
      localStorage.setItem(HINTS_STORAGE_KEY, hintsGlobalOn() ? '1' : '0');
      applyAllRowHints();
    });
  }

  buildSkeletonPins();

  if (window.SkeletonAudioTour) {
    window.SkeletonAudioTour.init({
      getLang: () => currentLang,
      getUi: () => ui,
      getItemByPart: itemByPart,
      highlightPart,
      isListShuffled: () => !isOrdered(),
    });
  }

  setLang(currentLang, false);
  updateLangSwitcher();
})();