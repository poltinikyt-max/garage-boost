(() => {
  const SCENES = [
    {
      image: 'assets/prologue-1.jpg',
      chapter: '01 · НОЧНОЙ ПРОСПЕКТ',
      text: 'Заезд ключ на ключ. На кону всё, что ты строил два года в своём боксе...',
      duration: 8500,
      alt: false,
    },
    {
      image: 'assets/prologue-2.jpg',
      chapter: '02 · ПОЛНЫЙ БУСТ',
      text: 'На третьей передаче буст выходит на пик. Баварский V8 остаётся позади...',
      duration: 8500,
      alt: true,
    },
    {
      image: 'assets/prologue-3.jpg',
      chapter: '03 · СТО МЕТРОВ ДО ФИНИША',
      text: 'Удар под капотом. Давление масла падает в ноль за сто метров до финиша. Кто-то ослабил хомут перед стартом...',
      duration: 9500,
      alt: false,
      impact: true,
    },
    {
      image: 'assets/prologue-4.jpg',
      chapter: '04 · ПУСТОЙ БОКС',
      text: 'По правилам улицы машина ушла победителю. Но у тебя остались руки, инструмент и цель — собрать нового монстра и вернуть своё.',
      duration: 9500,
      alt: true,
    },
  ];

  let root = null;
  let stubRoot = null;
  let slideEls = [];
  let segFillEls = [];
  let segEls = [];
  let chapterEl = null;
  let subtitleEl = null;
  let activeIndex = -1;
  let isRunning = false;
  let slideTimer = null;
  let progressRaf = null;
  let slideStartTime = 0;

  function buildDOM() {
    if (root) return;

    // Оверлей пролог-катсцены
    root = document.createElement('section');
    root.className = 'prologue';
    root.id = 'prologue';
    root.hidden = true;
    root.setAttribute('aria-label', 'Пролог');

    const slidesHTML = SCENES.map(
      (s, i) => `
        <div
          class="prologue__slide ${s.alt ? 'prologue__slide--alt' : ''}"
          data-slide="${i}"
          style="background-image: url('${s.image}'); --slide-duration: ${s.duration}ms;"
        ></div>
      `
    ).join('');

    const segsHTML = SCENES.map(
      () => `<div class="prologue__seg"><div class="prologue__seg-fill"></div></div>`
    ).join('');

    root.innerHTML = `
      <div class="prologue__stage">
        ${slidesHTML}
        <div class="prologue__shade"></div>
      </div>
      <div class="prologue__bar prologue__bar--top"></div>
      <div class="prologue__bar prologue__bar--bottom"></div>

      <div class="prologue__top">
        <div class="prologue__badge">
          <span class="prologue__badge-line"></span>
          <span>ПРОЛОГ · ГАРАЖНЫЙ БУСТ</span>
        </div>
        <button class="prologue__skip" id="prologue-skip" type="button">ПРОПУСТИТЬ · SPACE</button>
      </div>

      <div class="prologue__hud">
        <h2 class="prologue__chapter" id="prologue-chapter"></h2>
        <p class="prologue__subtitle" id="prologue-subtitle"></p>
        <div class="prologue__footer">
          <div class="prologue__progress">${segsHTML}</div>
          <span class="prologue__next-hint">Клик / Enter — далее</span>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    slideEls = Array.from(root.querySelectorAll('.prologue__slide'));
    segEls = Array.from(root.querySelectorAll('.prologue__seg'));
    segFillEls = Array.from(root.querySelectorAll('.prologue__seg-fill'));
    chapterEl = root.querySelector('#prologue-chapter');
    subtitleEl = root.querySelector('#prologue-subtitle');

    root.querySelector('#prologue-skip').addEventListener('click', (e) => {
      e.stopPropagation();
      finishPrologue();
    });

    root.addEventListener('click', () => {
      if (!isRunning) return;
      nextScene();
    });

    // Экран-заглушка «ГАРАЖ»
    stubRoot = document.createElement('section');
    stubRoot.className = 'garage-stub';
    stubRoot.id = 'garage-stub';
    stubRoot.hidden = true;
    stubRoot.setAttribute('aria-label', 'Гараж в разработке');

    stubRoot.innerHTML = `
      <div class="garage-stub__bg"></div>
      <div class="garage-stub__overlay"></div>
      <div class="garage-stub__card">
        <p class="garage-stub__kicker">СЛЕДУЮЩИЙ ЭТАП</p>
        <h2 class="garage-stub__title">ГАРАЖ</h2>
        <p class="garage-stub__text">
          В разработке — скоро здесь начнётся сборка нового автомобиля с нуля:
          двигатель, турбина, подвеска и возврат на ночной проспект.
        </p>
        <div class="garage-stub__actions">
          <button class="btn-primary" id="garage-stub-menu" type="button">В ГЛАВНОЕ МЕНЮ</button>
          <button class="btn-secondary" id="garage-stub-replay" type="button">ПОВТОРИТЬ ПРОЛОГ</button>
        </div>
      </div>
    `;

    document.body.appendChild(stubRoot);

    stubRoot.querySelector('#garage-stub-menu').addEventListener('click', () => {
      closeGarageStub();
    });

    stubRoot.querySelector('#garage-stub-replay').addEventListener('click', () => {
      closeGarageStub();
      startPrologue();
    });
  }

  function updateProgress() {
    if (!isRunning || activeIndex < 0) return;
    const scene = SCENES[activeIndex];
    const elapsed = performance.now() - slideStartTime;
    const ratio = Math.min(1, elapsed / scene.duration);
    segFillEls[activeIndex].style.width = `${ratio * 100}%`;
    if (ratio < 1) {
      progressRaf = requestAnimationFrame(updateProgress);
    }
  }

  function showScene(index) {
    clearTimeout(slideTimer);
    cancelAnimationFrame(progressRaf);

    activeIndex = index;
    const scene = SCENES[index];

    slideEls.forEach((el, i) => {
      el.classList.remove('is-active');
      if (i === index) {
        // Перезапуск CSS-анимации Ken Burns
        void el.offsetWidth;
        el.classList.add('is-active');
      }
    });

    segEls.forEach((seg, i) => {
      seg.classList.toggle('is-done', i < index);
      segFillEls[i].style.width = i < index ? '100%' : '0%';
    });

    chapterEl.textContent = scene.chapter;
    subtitleEl.textContent = scene.text;

    root.classList.remove('is-impact');
    if (scene.impact) {
      void root.offsetWidth;
      root.classList.add('is-impact');
    }

    slideStartTime = performance.now();
    progressRaf = requestAnimationFrame(updateProgress);

    slideTimer = setTimeout(() => {
      nextScene();
    }, scene.duration);
  }

  function nextScene() {
    if (activeIndex + 1 < SCENES.length) {
      showScene(activeIndex + 1);
    } else {
      finishPrologue();
    }
  }

  function startPrologue() {
    buildDOM();
    if (isRunning) return;
    isRunning = true;

    stubRoot.hidden = true;
    stubRoot.classList.remove('is-active');

    root.hidden = false;
    void root.offsetWidth;
    root.classList.add('is-active');

    showScene(0);
  }

  function finishPrologue() {
    if (!isRunning) return;
    isRunning = false;
    clearTimeout(slideTimer);
    cancelAnimationFrame(progressRaf);

    root.classList.remove('is-active');
    setTimeout(() => {
      root.hidden = true;
    }, 520);

    stubRoot.hidden = false;
    void stubRoot.offsetWidth;
    stubRoot.classList.add('is-active');
  }

  function closeGarageStub() {
    if (!stubRoot) return;
    stubRoot.classList.remove('is-active');
    setTimeout(() => {
      stubRoot.hidden = true;
    }, 420);
  }

  // Клавиатура во время пролога
  window.addEventListener('keydown', (e) => {
    if (!isRunning) return;
    if (e.code === 'Space') {
      e.preventDefault();
      finishPrologue();
    } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
      e.preventDefault();
      nextScene();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finishPrologue();
    }
  });

  window.GaragePrologue = {
    start: startPrologue,
    finish: finishPrologue,
  };
})();
