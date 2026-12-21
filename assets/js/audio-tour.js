/* global window */
(function () {
  const TOUR_ORDER = Array.from({ length: 25 }, (_, i) => i + 1);
  const SPEEDS = [0.85, 1, 1.15];
  const GAPS_MS = [1000, 2500, 4000];

  /** @type {() => string} */
  let getLang = () => 'es';
  /** @type {() => object} */
  let getUi = () => ({});
  /** @type {(n: number) => { d: string } | undefined} */
  let getItemByPart = () => undefined;
  /** @type {(n: number, tour?: boolean) => void} */
  let highlightPart = () => {};
  /** @type {() => boolean} */
  let isListShuffled = () => false;

  const audio = new Audio();
  audio.preload = 'auto';

  let tourIndex = 0;
  let playing = false;
  let paused = false;
  let gapTimer = 0;
  let speedIdx = 1;
  let gapIdx = 1;
  let gen = 0;

  const els = {};

  function fmt(template, vars) {
    return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  }

  function titleCaseDisplay(d) {
    const s = d.trim();
    if (!s) return s;
    return s.charAt(0) + s.slice(1).toLowerCase();
  }

  function audioSrc(partN) {
    return `assets/audio/${getLang()}/${partN}.mp3`;
  }

  function clearGapTimer() {
    if (gapTimer) {
      window.clearTimeout(gapTimer);
      gapTimer = 0;
    }
  }

  function setTourChrome(on) {
    document.body.classList.toggle('audio-tour-on', on);
    const callout = els.callout;
    if (callout) callout.hidden = !on;
  }

  function clearTourHighlight() {
    document.querySelectorAll('#list .row.tour-active').forEach((r) => {
      r.classList.remove('tour-active');
    });
    document.querySelectorAll('.skeleton-pin.tour-active').forEach((p) => {
      p.classList.remove('tour-active');
    });
    const hl = document.getElementById('hl');
    if (hl) hl.classList.remove('tour-glow');
  }

  function syncPlayButton() {
    const ui = getUi();
    const btn = els.play;
    if (!btn) return;
    const showPause = playing && !paused;
    btn.textContent = showPause ? ui.audioPause : ui.audioPlayAll;
    btn.setAttribute('aria-pressed', showPause ? 'true' : 'false');
  }

  function updateProgress(partN) {
    const ui = getUi();
    const item = getItemByPart(partN);
    const name = item ? titleCaseDisplay(item.d) : String(partN);
    const pos = TOUR_ORDER.indexOf(partN) + 1;
  if (els.progress) {
      els.progress.textContent = fmt(ui.audioProgress, {
        i: pos,
        n: TOUR_ORDER.length,
        name,
      });
    }
    if (els.callout) {
      els.callout.textContent = fmt(ui.audioCallout, { name });
    }
  }

  function focusListRow(partN) {
    const row = document.querySelector(`#list .row[data-part="${partN}"]`);
    if (!row) return;
    row.classList.add('tour-active');
    const pin = document.querySelector(`.skeleton-pin[data-part="${partN}"]`);
    if (pin) pin.classList.add('tour-active');
    const hl = document.getElementById('hl');
    if (hl) hl.classList.add('tour-glow');
    highlightPart(partN, true);
    if (!isListShuffled()) {
      row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function stopInternal() {
    gen += 1;
    clearGapTimer();
    playing = false;
    paused = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    clearTourHighlight();
    setTourChrome(false);
    syncPlayButton();
  }

  function stop() {
    stopInternal();
    tourIndex = 0;
    if (els.progress) els.progress.textContent = '';
  }

  function playClip(partN, myGen) {
    return new Promise((resolve, reject) => {
      const onEnd = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error('audio error'));
      };
      const cleanup = () => {
        audio.removeEventListener('ended', onEnd);
        audio.removeEventListener('error', onErr);
      };
      audio.addEventListener('ended', onEnd);
      audio.addEventListener('error', onErr);
      audio.src = audioSrc(partN);
      audio.playbackRate = SPEEDS[speedIdx];
      audio
        .play()
        .then(() => {
          if (myGen !== gen) {
            audio.pause();
            cleanup();
            resolve();
          }
        })
        .catch((err) => {
          cleanup();
          reject(err);
        });
    });
  }

  async function runFrom(index) {
    const myGen = gen;
    playing = true;
    paused = false;
    setTourChrome(true);
    syncPlayButton();

    for (let i = index; i < TOUR_ORDER.length; i += 1) {
      if (myGen !== gen) return;
      tourIndex = i;
      const partN = TOUR_ORDER[i];
      updateProgress(partN);
      clearTourHighlight();
      focusListRow(partN);

      try {
        if (paused) return;
        await playClip(partN, myGen);
      } catch {
        /* skip missing clip */
      }
      if (myGen !== gen) return;

      if (i < TOUR_ORDER.length - 1) {
        const waitMs = GAPS_MS[gapIdx];
        await new Promise((resolve) => {
          gapTimer = window.setTimeout(resolve, waitMs);
        });
        clearGapTimer();
        if (myGen !== gen || paused) return;
      }
    }

    if (myGen === gen) {
      stopInternal();
      tourIndex = 0;
    }
  }

  function playAll() {
    if (playing && !paused) {
      paused = true;
      audio.pause();
      clearGapTimer();
      syncPlayButton();
      return;
    }
    if (playing && paused) {
      paused = false;
      syncPlayButton();
      if (audio.src && !audio.ended) {
        audio.play().catch(() => {});
      } else {
        runFrom(tourIndex);
      }
      return;
    }
    runFrom(tourIndex);
  }

  function playOne(partN) {
    const myGen = ++gen;
    clearGapTimer();
    audio.pause();
    playing = true;
    paused = false;
    setTourChrome(true);
    syncPlayButton();
    tourIndex = Math.max(0, TOUR_ORDER.indexOf(partN));
    updateProgress(partN);
    clearTourHighlight();
    focusListRow(partN);
    playClip(partN, myGen).finally(() => {
      if (gen === myGen) {
        stopInternal();
      }
    });
  }

  function step(delta) {
    const idx = Math.max(0, Math.min(TOUR_ORDER.length - 1, tourIndex + delta));
    gen += 1;
    clearGapTimer();
    audio.pause();
    tourIndex = idx;
    runFrom(idx);
  }

  function applyUiLabels() {
    const ui = getUi();
    if (els.play) els.play.textContent = ui.audioPlayAll;
    if (els.prev) els.prev.textContent = ui.audioPrev;
    if (els.next) els.next.textContent = ui.audioNext;
    if (els.speedLabel) els.speedLabel.textContent = ui.audioSpeed;
    if (els.gapLabel) els.gapLabel.textContent = ui.audioGap;
    document.querySelectorAll('.audio-speak').forEach((btn) => {
      const n = btn.dataset.part;
      btn.setAttribute('aria-label', `${ui.audioSpeak} ${n}`);
    });
    document.querySelectorAll('.skeleton-pin').forEach((pin) => {
      const n = pin.dataset.part;
      pin.setAttribute('aria-label', fmt(ui.audioPin, { n }));
    });
    if (playing) updateProgress(TOUR_ORDER[tourIndex]);
  }

  function bindControls() {
    els.play = document.getElementById('audio-tour-play');
    els.prev = document.getElementById('audio-tour-prev');
    els.next = document.getElementById('audio-tour-next');
    els.progress = document.getElementById('audio-tour-progress');
    els.callout = document.getElementById('audio-tour-callout');
    els.speed = document.getElementById('audio-tour-speed');
    els.gap = document.getElementById('audio-tour-gap');
    els.speedLabel = document.getElementById('audio-tour-speed-label');
    els.gapLabel = document.getElementById('audio-tour-gap-label');

    els.play.addEventListener('click', playAll);
    els.prev.addEventListener('click', () => step(-1));
    els.next.addEventListener('click', () => step(1));
    els.speed.addEventListener('change', () => {
      speedIdx = Number(els.speed.value);
      audio.playbackRate = SPEEDS[speedIdx];
    });
    els.gap.addEventListener('change', () => {
      gapIdx = Number(els.gap.value);
    });
  }

  window.SkeletonAudioTour = {
    init(deps) {
      getLang = deps.getLang;
      getUi = deps.getUi;
      getItemByPart = deps.getItemByPart;
      highlightPart = deps.highlightPart;
      isListShuffled = deps.isListShuffled;
      bindControls();
      applyUiLabels();
    },
    onLangChange() {
      stop();
      applyUiLabels();
    },
    onRender() {
      applyUiLabels();
    },
    playOne,
    stop,
  };
})();