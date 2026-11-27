import { TRANSLATIONS, getStageTranslation } from '../i18n.js';

/**
 * Manages the preloader, TR/EN localization, optical viewfinder HUD,
 * stage narrative captions, right-side chapter rail, controls hint, and final portfolio card.
 */
export function createHUD({ isMobile, soundEngine, onEnter, onSelectStage, onResetCamera, onReplay }) {
  let lang = 'tr';
  let currentStage = 0;
  let hasEntered = false;
  let isInspecting = false;

  const root = document.createElement('div');
  root.id = 'hud-root';
  root.classList.add('is-active');
  root.innerHTML = `
    <!-- Bottom-right Corner Loader -->
    <div id="preloader" class="preloader" role="status" aria-live="polite">
      <div id="preloader-popup" class="preloader-popup" aria-hidden="true">
        <span class="preloader-popup-dot"></span>
        <span id="preloader-popup-text" class="preloader-popup-text"></span>
      </div>
      <div class="aperture-ring">
        <svg viewBox="0 0 64 64" class="aperture-svg">
          <circle cx="32" cy="32" r="27" class="ring-track" />
          <circle cx="32" cy="32" r="27" class="ring-fill" id="preloader-ring" />
        </svg>
        <span class="preloader-pct" id="preloader-pct">0%</span>
      </div>
    </div>

    <!-- Persistent Header -->
    <header id="top-hud" class="top-hud">
      <div class="brand-lockup">
        <span class="brand-mark">LOXIW</span>
        <span class="brand-divider"></span>
        <span class="brand-sub" id="hud-brand-sub"></span>
      </div>
      <div class="hud-actions">
        <button id="btn-sound" class="hud-pill" type="button" aria-label="Sound Toggle">
          <span class="sound-bars" id="sound-bars" aria-hidden="true">
            <i></i><i></i><i></i>
          </span>
          <span id="hud-sound-label"></span>
        </button>
        <button id="btn-lang" class="hud-pill lang-pill" type="button" aria-label="Language Switch">
          <span data-lang="tr" class="active">TR</span>
          <span class="lang-sep">/</span>
          <span data-lang="en">EN</span>
        </button>
      </div>
    </header>

    <!-- Optical Viewfinder Overlay (visible inside Stages 1-2) -->
    <div id="viewfinder-hud" class="viewfinder-hud" aria-hidden="true">
      <div class="vf-bracket vf-tl"></div>
      <div class="vf-bracket vf-tr"></div>
      <div class="vf-bracket vf-bl"></div>
      <div class="vf-bracket vf-br"></div>

      <div class="vf-reticle">
        <span class="vf-cross-h"></span>
        <span class="vf-cross-v"></span>
      </div>

      <div class="vf-telemetry">
        <span class="vf-mode" id="vf-mode"></span>
        <span>f/1.4</span>
        <span>1/1000</span>
        <span>ISO 100</span>
        <span>50mm</span>
        <span class="vf-meter">−2··−1··0··+1··+2</span>
        <span class="vf-lock"><i class="vf-dot"></i><span id="vf-focus"></span></span>
      </div>
    </div>

    <!-- Right-Edge Stage Navigation Rail -->
    <nav id="progress-rail" class="progress-rail" aria-label="Scene Stages">
      <div class="rail-track">
        <div class="rail-fill" id="rail-fill"></div>
      </div>
      <div class="rail-dots" id="rail-dots"></div>
    </nav>

    <!-- Bottom-Left Editorial Stage Caption -->
    <section id="stage-caption" class="stage-caption" aria-live="polite">
      <div class="stage-kicker">
        <span id="stage-num">01</span>
        <span class="kicker-slash">/</span>
        <span id="stage-label"></span>
      </div>
      <h1 class="stage-title" id="stage-title"></h1>
      <p class="stage-desc" id="stage-desc"></p>
    </section>

    <!-- Opening Scroll Prompt -->
    <div id="scroll-prompt" class="scroll-prompt">
      <span class="scroll-line"><i></i></span>
      <span id="scroll-prompt-text"></span>
    </div>

    <!-- Bottom-Center Controls Pill -->
    <div id="controls-hint" class="controls-hint">
      <span class="controls-dot" id="controls-dot"></span>
      <span id="controls-text"></span>
      <button id="btn-reset-cam" class="btn-reset-cam" type="button" hidden></button>
    </div>

    <!-- Stage 5 Final Portfolio Card -->
    <aside id="final-card" class="final-card" aria-hidden="true">
      <div class="final-tag" id="final-tag"></div>
      <h2 class="final-title" id="final-title"></h2>
      <p class="final-desc" id="final-desc"></p>
      <div class="final-actions">
        <a
          id="btn-github"
          class="btn-primary"
          href="https://github.com/loxiwwxd"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
          </svg>
          <span id="final-github-label"></span>
        </a>
        <button id="btn-replay" class="btn-secondary" type="button"></button>
      </div>
    </aside>
  `;
  document.body.appendChild(root);

  // Cache DOM refs
  const el = {
    preloader: root.querySelector('#preloader'),
    preloaderRing: root.querySelector('#preloader-ring'),
    preloaderPct: root.querySelector('#preloader-pct'),
    preloaderPopup: root.querySelector('#preloader-popup'),
    preloaderPopupText: root.querySelector('#preloader-popup-text'),
    brandSub: root.querySelector('#hud-brand-sub'),
    btnSound: root.querySelector('#btn-sound'),
    soundBars: root.querySelector('#sound-bars'),
    soundLabel: root.querySelector('#hud-sound-label'),
    btnLang: root.querySelector('#btn-lang'),
    viewfinder: root.querySelector('#viewfinder-hud'),
    vfMode: root.querySelector('#vf-mode'),
    vfFocus: root.querySelector('#vf-focus'),
    railFill: root.querySelector('#rail-fill'),
    railDots: root.querySelector('#rail-dots'),
    stageCaption: root.querySelector('#stage-caption'),
    stageNum: root.querySelector('#stage-num'),
    stageLabel: root.querySelector('#stage-label'),
    stageTitle: root.querySelector('#stage-title'),
    stageDesc: root.querySelector('#stage-desc'),
    scrollPrompt: root.querySelector('#scroll-prompt'),
    scrollPromptText: root.querySelector('#scroll-prompt-text'),
    controlsHint: root.querySelector('#controls-hint'),
    controlsText: root.querySelector('#controls-text'),
    btnResetCam: root.querySelector('#btn-reset-cam'),
    finalCard: root.querySelector('#final-card'),
    finalTag: root.querySelector('#final-tag'),
    finalTitle: root.querySelector('#final-title'),
    finalDesc: root.querySelector('#final-desc'),
    finalGithubLabel: root.querySelector('#final-github-label'),
    btnReplay: root.querySelector('#btn-replay')
  };

  const RING_CIRCUMFERENCE = 2 * Math.PI * 27;
  el.preloaderRing.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  el.preloaderRing.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;

  function getProgressColor(pct) {
    if (pct <= 20) return '#ef4444';
    if (pct <= 50) return '#f97316';
    if (pct <= 70) return '#eab308';
    return '#22c55e';
  }

  // Build 5 stage dots
  const dotButtons = [];
  for (let i = 0; i < 5; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rail-dot';
    btn.dataset.index = String(i);
    btn.innerHTML = `<span class="dot-pip"></span><span class="dot-tooltip"></span>`;
    btn.addEventListener('click', () => {
      soundEngine?.unlock();
      soundEngine?.playClick();
      onSelectStage?.(i);
    });
    el.railDots.appendChild(btn);
    dotButtons.push(btn);
  }

  function renderCopy() {
    const dict = TRANSLATIONS[lang];
    document.documentElement.lang = lang;

    if (el.preloader.classList.contains('is-ready') && !el.preloader.classList.contains('is-error')) {
      el.preloaderPopupText.textContent = lang === 'tr' ? 'Hazır' : 'Ready';
    }
    el.brandSub.textContent = dict.brandSub;
    el.soundLabel.textContent = soundEngine?.muted ? dict.soundOff : dict.soundOn;
    el.vfMode.textContent = dict.vfMode;
    el.vfFocus.textContent = dict.vfFocus;
    el.scrollPromptText.textContent = dict.scrollPrompt;
    el.btnResetCam.textContent = dict.resetCam;
    el.finalTag.textContent = dict.finalTag;
    el.finalTitle.textContent = dict.finalTitle;
    el.finalDesc.textContent = dict.finalDesc;
    el.finalGithubLabel.textContent = dict.githubBtn;
    el.btnReplay.textContent = dict.replayBtn;

    el.controlsText.textContent = isInspecting ? dict.controlsInspecting : dict.controlsIdle;

    el.btnLang.querySelectorAll('[data-lang]').forEach((node) => {
      node.classList.toggle('active', node.dataset.lang === lang);
    });

    dotButtons.forEach((btn, idx) => {
      const s = getStageTranslation(lang, idx);
      btn.querySelector('.dot-tooltip').textContent = `${s.num} · ${s.label}`;
      btn.setAttribute('aria-label', `${s.num} ${s.title}`);
    });

    updateStageText(currentStage, true);
  }

  function updateStageText(stageIndex, force = false) {
    if (!force && stageIndex === currentStage) return;
    currentStage = stageIndex;
    const s = getStageTranslation(lang, stageIndex);

    el.stageCaption.classList.add('is-swapping');
    setTimeout(() => {
      el.stageNum.textContent = s.num;
      el.stageLabel.textContent = s.label;
      el.stageTitle.textContent = s.title;
      el.stageDesc.textContent = s.desc;
      el.stageCaption.classList.remove('is-swapping');
    }, force ? 0 : 140);

    dotButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === stageIndex);
    });
  }

  function completeLoading() {
    if (hasEntered) return;
    hasEntered = true;
    el.preloaderPopupText.textContent = lang === 'tr' ? 'Hazır' : 'Ready';
    el.preloaderPopup.setAttribute('aria-hidden', 'false');
    el.preloader.classList.add('is-ready');
    onEnter?.();

    setTimeout(() => {
      if (!el.preloader.classList.contains('is-error')) {
        el.preloader.classList.add('is-hidden');
      }
    }, 1500);
  }

  el.btnLang.addEventListener('click', () => {
    soundEngine?.unlock();
    soundEngine?.playClick();
    lang = lang === 'tr' ? 'en' : 'tr';
    renderCopy();
  });

  el.btnSound.addEventListener('click', () => {
    const isMuted = soundEngine?.toggleMute();
    el.soundBars.classList.toggle('is-muted', Boolean(isMuted));
    el.soundLabel.textContent = isMuted
      ? TRANSLATIONS[lang].soundOff
      : TRANSLATIONS[lang].soundOn;
  });

  el.btnResetCam.addEventListener('click', () => {
    soundEngine?.unlock();
    soundEngine?.playClick();
    onResetCamera?.();
  });

  el.btnReplay.addEventListener('click', () => {
    soundEngine?.unlock();
    soundEngine?.playShutter();
    onReplay?.();
  });

  renderCopy();

  return {
    setProgress(pct) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      const color = getProgressColor(clamped);
      el.preloader.style.setProperty('--loader-color', color);
      el.preloaderPct.textContent = `${clamped}%`;
      const offset = RING_CIRCUMFERENCE * (1 - clamped / 100);
      el.preloaderRing.style.strokeDashoffset = `${offset}`;
      if (clamped >= 100) {
        completeLoading();
      }
    },
    showError(type = 'load') {
      const dict = TRANSLATIONS[lang];
      el.preloader.style.setProperty('--loader-color', '#ef4444');
      el.preloader.classList.remove('is-hidden');
      el.preloader.classList.add('is-error');
      el.preloaderPopup.setAttribute('aria-hidden', 'false');
      el.preloaderPopupText.textContent = type === 'webgl' ? dict.webglError : dict.loadError;
    },
    setInspecting(inspecting) {
      isInspecting = inspecting;
      const dict = TRANSLATIONS[lang];
      el.controlsHint.classList.toggle('is-inspecting', inspecting);
      el.controlsText.textContent = inspecting ? dict.controlsInspecting : dict.controlsIdle;
      el.btnResetCam.hidden = !inspecting;
    },
    update({ progress, stageIndex, viewfinderOpacity }) {
      el.railFill.style.transform = `scaleY(${Math.max(0.02, progress)})`;
      updateStageText(stageIndex);

      // Viewfinder HUD opacity
      el.viewfinder.style.opacity = viewfinderOpacity.toFixed(3);

      // Scroll prompt disappears once scrolling starts
      el.scrollPrompt.classList.toggle('is-hidden', progress > 0.03);

      // Final card opens cleanly in Stage 5, hiding lower-left caption to prevent overlap
      const showFinal = progress >= 0.87;
      el.finalCard.classList.toggle('is-visible', showFinal);
      el.finalCard.setAttribute('aria-hidden', String(!showFinal));
      el.stageCaption.classList.toggle('is-hidden', showFinal);
    }
  };
}
