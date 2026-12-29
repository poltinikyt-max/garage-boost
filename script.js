(() => {
  const STORAGE_KEY = 'garage_boost_settings_v1';

  const DEFAULT_SETTINGS = {
    music: 65,
    sfx: 80,
    graphics: 'high',
    screen: 'fullscreen',
    controls: 'wasd',
    soundUi: true,
    motion: true,
  };

  let settings = loadSettings();
  let activeModal = null;
  let toastTimer = null;
  let audioCtx = null;

  const sceneBg = document.querySelector('.scene__bg');
  const dustLayer = document.getElementById('dust');
  const toastEl = document.getElementById('toast');
  const menuButtons = Array.from(document.querySelectorAll('.menu__btn'));

  // Элементы настроек
  const optMusic = document.getElementById('opt-music');
  const valMusic = document.getElementById('val-music');
  const optSfx = document.getElementById('opt-sfx');
  const valSfx = document.getElementById('val-sfx');
  const optGraphics = document.getElementById('opt-graphics');
  const optScreen = document.getElementById('opt-screen');
  const optControls = document.getElementById('opt-controls');
  const optSoundUi = document.getElementById('opt-sound-ui');
  const optMotion = document.getElementById('opt-motion');

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Игнорируем ошибку, если localStorage недоступен
    }
  }

  function syncSettingsUI() {
    optMusic.value = settings.music;
    valMusic.textContent = `${settings.music}%`;
    optSfx.value = settings.sfx;
    valSfx.textContent = `${settings.sfx}%`;
    optGraphics.value = settings.graphics;
    optScreen.value = settings.screen;
    optControls.value = settings.controls;
    optSoundUi.checked = settings.soundUi;
    optMotion.checked = settings.motion;
    dustLayer.classList.toggle('is-hidden', !settings.motion);
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3000);
  }

  // Тонкий механический звук интерфейса через Web Audio API
  function playUiSound(type = 'hover') {
    if (!settings.soundUi || settings.sfx <= 0) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const vol = (settings.sfx / 100) * (type === 'click' ? 0.08 : 0.035);

      osc.type = type === 'click' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(type === 'click' ? 240 : 170, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'click' ? 110 : 120, now + 0.06);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // Аудио может быть заблокировано браузером
    }
  }

  // Пылинки в луче лампы
  function createDust() {
    const count = 26;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const mote = document.createElement('span');
      mote.className = 'dust-mote';
      const size = (Math.random() * 2.2 + 1).toFixed(1);
      mote.style.width = `${size}px`;
      mote.style.height = `${size}px`;
      mote.style.left = `${40 + Math.random() * 52}%`;
      mote.style.top = `${6 + Math.random() * 72}%`;
      mote.style.setProperty('--dx', `${(Math.random() - 0.5) * 36}px`);
      mote.style.setProperty('--dy', `${-16 - Math.random() * 44}px`);
      mote.style.animationDuration = `${8 + Math.random() * 14}s`;
      mote.style.animationDelay = `${-Math.random() * 18}s`;
      frag.appendChild(mote);
    }
    dustLayer.appendChild(frag);
  }

  // Легкий параллакс фона от мыши
  window.addEventListener('mousemove', (e) => {
    if (!settings.motion || activeModal) return;
    const x = (e.clientX / window.innerWidth - 0.5) * -1.4;
    const y = (e.clientY / window.innerHeight - 0.5) * -1.0;
    sceneBg.style.transform = `scale(1.04) translate(${x}%, ${y}%)`;
  });

  // Модальные окна
  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    activeModal = modal;
    modal.hidden = false;
    const firstClose = modal.querySelector('.modal__close');
    if (firstClose) firstClose.focus();
  }

  function closeModal() {
    if (!activeModal) return;
    activeModal.hidden = true;
    activeModal = null;
    playUiSound('click');
  }

  document.querySelectorAll('[data-close]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  // Обработка кнопок главного меню
  menuButtons.forEach((btn) => {
    btn.addEventListener('mouseenter', () => playUiSound('hover'));
    btn.addEventListener('click', () => {
      playUiSound('click');
      const action = btn.dataset.action;

      if (action === 'play') {
        if (window.GaragePrologue && typeof window.GaragePrologue.start === 'function') {
          window.GaragePrologue.start();
        }
      } else if (action === 'settings') {
        syncSettingsUI();
        openModal('modal-settings');
      } else if (action === 'about') {
        openModal('modal-about');
      } else if (action === 'exit') {
        openModal('modal-exit');
      }
    });
  });

  // Обновление значений ползунков в реальном времени
  optMusic.addEventListener('input', () => {
    valMusic.textContent = `${optMusic.value}%`;
  });

  optSfx.addEventListener('input', () => {
    valSfx.textContent = `${optSfx.value}%`;
  });

  // Сохранить настройки
  document.getElementById('btn-save-settings').addEventListener('click', () => {
    settings = {
      music: Number(optMusic.value),
      sfx: Number(optSfx.value),
      graphics: optGraphics.value,
      screen: optScreen.value,
      controls: optControls.value,
      soundUi: optSoundUi.checked,
      motion: optMotion.checked,
    };
    saveSettings();
    dustLayer.classList.toggle('is-hidden', !settings.motion);
    if (!settings.motion) {
      sceneBg.style.transform = 'scale(1.03)';
    }
    closeModal();
    showToast('Настройки сохранены');
  });

  // Сбросить настройки
  document.getElementById('btn-reset-settings').addEventListener('click', () => {
    settings = { ...DEFAULT_SETTINGS };
    saveSettings();
    syncSettingsUI();
    playUiSound('click');
    showToast('Настройки сброшены по умолчанию');
  });

  // Подтверждение выхода
  document.getElementById('btn-confirm-exit').addEventListener('click', () => {
    playUiSound('click');
    closeModal();
    showToast('В браузере вкладку можно закрыть вручную.');
  });

  // Управление с клавиатуры
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) {
      e.preventDefault();
      closeModal();
      return;
    }

    if (activeModal) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const current = menuButtons.indexOf(document.activeElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next =
        current === -1
          ? 0
          : (current + step + menuButtons.length) % menuButtons.length;
      menuButtons[next].focus();
      playUiSound('hover');
    }
  });

  createDust();
  syncSettingsUI();
})();
