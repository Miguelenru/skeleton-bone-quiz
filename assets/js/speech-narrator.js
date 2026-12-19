/* global window, speechSynthesis, SpeechSynthesisUtterance */
(function () {
  const LANG_BCP = { es: 'es', en: 'en', ru: 'ru' };

  function supportsSpeech() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  /**
   * @param {string} langCode es|en|ru
   * @returns {SpeechSynthesisVoice[]}
   */
  function voicesForLang(langCode) {
    if (!supportsSpeech()) return [];
    const prefix = LANG_BCP[langCode] || langCode;
    const all = window.speechSynthesis.getVoices();
    const matched = all.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix));
    if (matched.length) return matched.sort((a, b) => a.name.localeCompare(b.name));
    return all.slice().sort((a, b) => a.name.localeCompare(b.name));
  }

  function createNarrator(options) {
    const {
      getLang,
      getPartNumbers,
      getTextForPart,
      onPartChange,
      getUi,
    } = options;

    let tourPlaying = false;
    let tourPaused = false;
    let currentPartIndex = 0;
    let utterance = null;
    let selectedVoiceUri = '';
    let rate = 1;

    function partNumbers() {
      return getPartNumbers();
    }

    function currentPartN() {
      const nums = partNumbers();
      return nums[currentPartIndex] ?? nums[0] ?? 1;
    }

    function refreshVoiceSelect(selectEl) {
      if (!selectEl) return;
      const lang = getLang();
      const voices = voicesForLang(lang);
      const prev = selectedVoiceUri || selectEl.value;
      selectEl.innerHTML = '';
      voices.forEach((v, i) => {
        const opt = document.createElement('option');
        opt.value = v.voiceURI;
        opt.textContent = v.name + (v.localService ? '' : ' ·');
        if (i === 0 && !prev) opt.selected = true;
        if (v.voiceURI === prev) opt.selected = true;
        selectEl.appendChild(opt);
      });
      if (selectEl.options.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '—';
        selectEl.appendChild(opt);
      }
      selectedVoiceUri = selectEl.value;
    }

    function pickVoice(utt) {
      const voices = voicesForLang(getLang());
      let voice = voices.find((v) => v.voiceURI === selectedVoiceUri);
      if (!voice && voices.length) voice = voices[0];
      if (voice) {
        utt.voice = voice;
        utt.lang = voice.lang;
      } else {
        utt.lang = getLang() === 'ru' ? 'ru-RU' : getLang() === 'en' ? 'en-US' : 'es-ES';
      }
    }

    function cancelSpeech() {
      if (supportsSpeech()) window.speechSynthesis.cancel();
      utterance = null;
    }

    function stopAll() {
      tourPlaying = false;
      tourPaused = false;
      cancelSpeech();
      syncPlayButton();
    }

    function highlightCurrent() {
      onPartChange(currentPartN());
    }

    function speakPart(n, onDone) {
      cancelSpeech();
      highlightCurrent();
      const text = getTextForPart(n);
      if (!supportsSpeech() || !text) {
        if (onDone) {
          const ms = supportsSpeech() ? 400 : 4500;
          window.setTimeout(onDone, ms);
        }
        return;
      }
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = rate;
      pickVoice(utt);
      utt.onend = () => {
        utterance = null;
        if (onDone) onDone();
      };
      utterance = utt;
      window.speechSynthesis.speak(utt);
    }

    function advanceAfterUtterance() {
      if (!tourPlaying || tourPaused) return;
      const nums = partNumbers();
      if (currentPartIndex >= nums.length - 1) {
        stopAll();
        return;
      }
      currentPartIndex += 1;
      updatePartLabel();
      speakPart(currentPartN(), advanceAfterUtterance);
    }

    function syncPlayButton() {
      const btn = document.getElementById('narr-play');
      const ui = getUi();
      if (!btn) return;
      if (tourPlaying && !tourPaused) {
        btn.textContent = ui.narrPause;
        btn.dataset.mode = 'pause';
      } else if (tourPlaying && tourPaused) {
        btn.textContent = ui.narrPlay;
        btn.dataset.mode = 'resume';
      } else {
        btn.textContent = ui.narrPlay;
        btn.dataset.mode = 'play';
      }
    }

    function updatePartLabel() {
      const el = document.getElementById('narr-part-label');
      if (el) {
        const ui = getUi();
        el.textContent = `${ui.narrPart} ${currentPartN()} / 25`;
      }
    }

    function playTour() {
      if (!supportsSpeech()) {
        tourPlaying = true;
        highlightCurrent();
        updatePartLabel();
        syncPlayButton();
        return;
      }
      tourPlaying = true;
      tourPaused = false;
      syncPlayButton();
      speakPart(currentPartN(), advanceAfterUtterance);
    }

    function pauseOrResumeTour() {
      if (!tourPlaying) {
        currentPartIndex = 0;
        updatePartLabel();
        playTour();
        return;
      }
      if (!supportsSpeech()) {
        if (tourPaused) tourPaused = false;
        else tourPaused = true;
        syncPlayButton();
        return;
      }
      if (tourPaused) {
        tourPaused = false;
        window.speechSynthesis.resume();
        syncPlayButton();
        if (!window.speechSynthesis.speaking) advanceAfterUtterance();
      } else {
        tourPaused = true;
        window.speechSynthesis.pause();
        syncPlayButton();
      }
    }

    function goPrev() {
      const wasTour = tourPlaying;
      stopAll();
      const nums = partNumbers();
      currentPartIndex = Math.max(0, currentPartIndex - 1);
      updatePartLabel();
      highlightCurrent();
      if (wasTour) playTour();
    }

    function goNext() {
      const wasTour = tourPlaying;
      stopAll();
      const nums = partNumbers();
      currentPartIndex = Math.min(nums.length - 1, currentPartIndex + 1);
      updatePartLabel();
      highlightCurrent();
      if (wasTour) playTour();
    }

    function speakSingle(n) {
      const nums = partNumbers();
      const idx = nums.indexOf(n);
      if (idx >= 0) currentPartIndex = idx;
      stopAll();
      updatePartLabel();
      speakPart(n, null);
    }

    function onLangChange() {
      stopAll();
      currentPartIndex = 0;
      updatePartLabel();
      refreshVoiceSelect(document.getElementById('narr-voice'));
      const notice = document.getElementById('narr-unsupported');
      if (notice) notice.hidden = supportsSpeech();
    }

    function bindControls() {
      const playBtn = document.getElementById('narr-play');
      const stopBtn = document.getElementById('narr-stop');
      const prevBtn = document.getElementById('narr-prev');
      const nextBtn = document.getElementById('narr-next');
      const voiceSel = document.getElementById('narr-voice');
      const rateSel = document.getElementById('narr-rate');

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          const mode = playBtn.dataset.mode || 'play';
          if (mode === 'pause') {
            tourPaused = true;
            if (supportsSpeech()) window.speechSynthesis.pause();
            syncPlayButton();
          } else if (mode === 'resume') {
            tourPaused = false;
            if (supportsSpeech()) window.speechSynthesis.resume();
            syncPlayButton();
          } else {
            updatePartLabel();
            playTour();
          }
        });
      }
      if (stopBtn) stopBtn.addEventListener('click', () => stopAll());
      if (prevBtn) prevBtn.addEventListener('click', () => goPrev());
      if (nextBtn) nextBtn.addEventListener('click', () => goNext());
      if (voiceSel) {
        voiceSel.addEventListener('change', () => {
          selectedVoiceUri = voiceSel.value;
        });
      }
      if (rateSel) {
        rateSel.addEventListener('change', () => {
          rate = Number(rateSel.value) || 1;
        });
      }

      if (supportsSpeech()) {
        const loadVoices = () => refreshVoiceSelect(voiceSel);
        loadVoices();
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      }
    }

    return {
      supportsSpeech,
      bindControls,
      onLangChange,
      stopAll,
      speakSingle,
      refreshUiLabels(ui) {
        const title = document.getElementById('narr-title');
        if (title) title.textContent = ui.narrTitle;
        const notice = document.getElementById('narr-unsupported');
        if (notice) {
          notice.textContent = ui.narrUnsupported;
          notice.hidden = supportsSpeech();
        }
        const vLabel = document.querySelector('label[for="narr-voice"] span');
        const rLabel = document.querySelector('label[for="narr-rate"] span');
        if (vLabel) vLabel.textContent = ui.narrVoice;
        if (rLabel) rLabel.textContent = ui.narrSpeed;
        document.getElementById('narr-stop').textContent = ui.narrStop;
        document.getElementById('narr-prev').textContent = ui.narrPrev;
        document.getElementById('narr-next').textContent = ui.narrNext;
        syncPlayButton();
        updatePartLabel();
      },
      resetPartIndex() {
        currentPartIndex = 0;
        updatePartLabel();
      },
    };
  }

  window.createSpeechNarrator = createNarrator;
  window.quizSpeechSupported = supportsSpeech;
})();