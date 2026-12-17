(() => {
  'use strict';

  /* ── Настройки ── */
  const CONFIG = {
    breakpointLg: 1000, // = lg в tailwind.config.js
    scrollDuration: 0.9, // с, прокрутка к якорю и наверх
    headerHideFrom: 300, // px: выше этого шапка всегда видна
    headerDelta: 6, // px: меньший сдвиг не считаем сменой направления
    letters: { duration: 1.6, stagger: 0.025, x: 30, ease: 'M0,0 C0.425,0.005 0,1 1,1' },
    reveal: { y: 60, duration: 1, stagger: 0.1, ease: 'power3.out' },
    // Разлёт карточек, цифры сняты с видео-примера: жизнь одной (с), пауза между вылетами (с), путь от и до,
    // масштаб у центра, размытие (px), шаг очереди по кругу. Видно сразу = life / gap: ПК 6 (ЗАКАЗЧИК: больше, чем в примере), мобильный 5
    fly: {
      life: { pc: 5.6, mob: 8 },
      gap: { pc: 0.93, mob: 1.5 },
      from: 0.15,
      to: 1.75,
      scale: 0.25,
      blur: 12,
      step: 5,
    },
    // Ускорение разлёта при скролле: +1 скорость на каждые 60 px/с, не больше +14, затухание (с)
    flyBoost: { per: 60, max: 14, fade: 0.25 },
    cityStagger: 0.07, // с, появление городов по очереди
    matchShift: 420, // px макета: пары выезжают из-за края на 420 (кадр 1659-2)
    // Капли жидкой заливки — те же, что в Vimari: x, y, ширина, высота (%), задержка входа и выхода, длительность (с)
    blobs: [
      [50, 78, 24, 42, 0, 0.3, 0.6],
      [80, 62, 14, 30, 0.03, 0.27, 0.6],
      [36, 30, 13, 24, 0.07, 0.24, 0.6],
      [63, 26, 12, 22, 0.1, 0.2, 0.6],
      [30, 70, 32, 62, 0.12, 0.14, 0.7],
      [70, 44, 42, 82, 0.15, 0.07, 0.75],
      [50, 50, 105, 120, 0.2, 0, 0.85],
    ],
  };

  const TEXT = {
    ads: (n) => `${n} ${plural(n, 'активное объявление', 'активных объявления', 'активных объявлений')}`,
    fresh: (n) => `+${n} ${plural(n, 'новое', 'новых', 'новых')} за неделю`,
  };

  /* ── Утилиты ── */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = () => window.innerWidth >= CONFIG.breakpointLg;

  function plural(n, one, few, many) {
    const d = n % 10;
    const h = n % 100;
    if (d === 1 && h !== 11) return one;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
  }

  // Мобильные браузеры шлют resize при скрытии адресной строки — реагируем только на ширину
  function onWidthChange(fn) {
    let width = window.innerWidth;
    let timer;
    window.addEventListener('resize', () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(fn, 150);
    });
  }

  function scrollToY(target) {
    if (!hasGsap || typeof ScrollToPlugin === 'undefined' || isCalm) {
      const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, y);
      return;
    }
    gsap.to(window, {
      duration: CONFIG.scrollDuration,
      ease: 'power3.inOut',
      scrollTo: { y: target, autoKill: true },
    });
  }

  /* ── Жидкая заливка кнопок ── */
  function initGoo() {
    $$('.button-goo').forEach((button) => {
      const goo = document.createElement('span');
      goo.className = 'goo';
      goo.setAttribute('aria-hidden', 'true');
      CONFIG.blobs.forEach(([x, y, w, h, enter, leave, dur]) => {
        const blob = document.createElement('span');
        blob.className = 'goo__blob';
        blob.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%;--in:${enter}s;--out:${leave}s;--dur:${dur}s`;
        goo.append(blob);
      });
      button.append(goo);
    });
  }

  /* ── Шапка: подложка, цвет над светлыми секциями, скрытие при прокрутке вниз ── */
  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    const sections = $$('[data-theme]');
    let last = window.scrollY;
    let isTicking = false;

    const update = () => {
      isTicking = false;
      const y = window.scrollY;
      header.classList.toggle('header__fixed', y > 3);
      const line = header.offsetHeight / 2;
      // Секции заходят друг на друга — берём последнюю, которая под шапкой
      const current = sections.filter((s) => {
        const box = s.getBoundingClientRect();
        return box.top <= line && box.bottom > line;
      });
      header.classList.toggle('header--light', current[current.length - 1]?.dataset.theme === 'light');
      if (Math.abs(y - last) < CONFIG.headerDelta) return;
      const isBusy = header.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
      header.classList.toggle('header--hidden', y > last && y > CONFIG.headerHideFrom && !isBusy);
      last = y;
    };
    window.addEventListener(
      'scroll',
      () => {
        if (isTicking) return;
        isTicking = true;
        requestAnimationFrame(update);
      },
      { passive: true },
    );
    header.addEventListener('focusin', () => header.classList.remove('header--hidden'));
    update();
  }

  /* ── Мобильное меню ── */
  function initMenu() {
    const menu = $('[data-menu]');
    const open = $('[data-menu-open]');
    if (!menu || !open) return;
    const page = $('.global-wrapper');
    const toggle = (isOpen) => {
      menu.classList.toggle('is-open', isOpen);
      menu.inert = !isOpen;
      open.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('is-locked', isOpen);
      // Фокус не уходит на страницу под меню; сама шапка и меню лежат внутри страницы, поэтому закрываем соседей
      [...page.children].forEach((el) => el !== menu && (el.inert = isOpen));
      if (isOpen) $('[data-menu-close]', menu).focus({ preventScroll: true });
      else open.focus({ preventScroll: true });
    };
    open.addEventListener('click', () => toggle(true));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu-close], .drawer-menu a, .lang-menu a')) toggle(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) toggle(false);
    });
    onWidthChange(() => {
      if (isDesktop() && menu.classList.contains('is-open')) toggle(false);
    });
  }

  /* ── Языки ── */
  function initLang() {
    $$('[data-lang]').forEach((box) => {
      const button = $('.sub-menu-toggle', box);
      const toggle = (isOpen) => {
        box.classList.toggle('is-open', isOpen);
        button.setAttribute('aria-expanded', String(isOpen));
      };
      button.addEventListener('click', () => toggle(!box.classList.contains('is-open')));
      document.addEventListener('click', (e) => !box.contains(e.target) && toggle(false));
      box.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !box.classList.contains('is-open')) return;
        e.stopPropagation();
        toggle(false);
        button.focus();
      });
    });
  }

  /* ── Плавная прокрутка: якоря этой страницы, «наверх» ── */
  function initScroll() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-scroll-top]')) {
        scrollToY(0);
        return;
      }
      const link = e.target.closest('a[href*="#"]');
      if (!link || link.hash.length < 2 || link.pathname !== location.pathname) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      e.preventDefault();
      history.pushState(null, '', link.hash);
      scrollToY(target);
    });
    // ЗАГЛУШКА: ссылки href="#" никуда не ведут, страница не должна прыгать вверх
    document.addEventListener('click', (e) => {
      if (e.target.closest('a[href="#"]')) e.preventDefault();
    });
  }

  /* ── Заголовки: появление по буквам ── */
  function splitHeading(heading) {
    // Не innerText: у скрытого до анимации заголовка он пустой
    const copy = heading.cloneNode(true);
    $$('br', copy).forEach((br) => br.replaceWith(' '));
    const label = copy.textContent.replace(/\s+/g, ' ').trim();
    const width = heading.offsetWidth;
    const walk = (node) => {
      if (node.nodeType !== Node.TEXT_NODE) {
        [...node.childNodes].forEach(walk);
        return;
      }
      const parts = document.createDocumentFragment();
      // Неразрывный пробел держит слова вместе, обычный — место переноса
      node.textContent.split(/([ \n\t]+)/).forEach((word) => {
        if (!word.trim()) {
          if (word) parts.append(' ');
          return;
        }
        const wordEl = document.createElement('span');
        wordEl.className = 'word';
        [...word].forEach((char) => {
          if (char === ' ') {
            wordEl.append(char);
            return;
          }
          wordEl.insertAdjacentHTML(
            'beforeend',
            '<span class="perspective"><span class="letter"><span class="letter__in"></span></span></span>',
          );
          wordEl.lastElementChild.firstElementChild.firstElementChild.textContent = char;
        });
        parts.append(wordEl);
      });
      node.replaceWith(parts);
    };
    walk(heading);
    // Скринридер читает заголовок целиком, а не по буквам
    heading.setAttribute('aria-label', label);
    [...heading.children].forEach((el) => el.setAttribute('aria-hidden', 'true'));
    heading.classList.add('is-split');
    return width;
  }

  // Градиент заголовка общий на всю ширину: каждой букве — её сдвиг от левого края
  function syncGradient(heading) {
    if (!heading.classList.contains('heading-gradient')) return;
    const left = heading.getBoundingClientRect().left;
    const size = parseFloat(getComputedStyle(heading).fontSize);
    heading.style.setProperty('--gw', `${(size * 2.3).toFixed(1)}px`); // 26% от 922 при кегле 106.8
    $$('.perspective', heading).forEach((el) => {
      el.style.setProperty('--lx', `${(el.getBoundingClientRect().left - left).toFixed(1)}px`);
    });
  }

  function lettersTimeline(heading, vars = {}) {
    const { duration, stagger, x } = CONFIG.letters;
    return gsap
      .timeline(vars)
      .fromTo(
        $$('.letter', heading),
        { transformOrigin: 'center', rotationY: 90, x, autoAlpha: 0 },
        { rotationY: 0, x: 0, autoAlpha: 1, duration, stagger, ease: 'letters' },
      );
  }

  function initHeadings() {
    const headings = $$('[data-split]');
    if (!hasGsap || isCalm) return;
    headings.forEach((heading) => {
      splitHeading(heading);
      syncGradient(heading);
      if (heading.closest('.hero')) return; // первый экран открывает initIntro
      lettersTimeline(heading, {
        scrollTrigger: { trigger: heading, start: 'top 88%', toggleActions: 'restart none none reset' },
      });
    });
    const sync = () => headings.forEach(syncGradient);
    document.fonts.ready.then(sync);
    onWidthChange(sync);
  }

  /* ── Появление снизу ── */
  function initReveal() {
    if (!hasGsap || isCalm) return;
    const { y, duration, stagger, ease } = CONFIG.reveal;
    gsap.set('[data-reveal]', { y });
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 92%',
      once: true,
      onEnter: (items) => gsap.to(items, { y: 0, opacity: 1, duration, stagger, ease, overwrite: true }),
    });
  }

  /* ── Карточки категорий: рождаются у центра, растут и разлетаются за края ── */
  // ЗАКАЗЧИК: вместо неподвижных карточек из макета — разлёт, как в видео-примере (17.12).
  // Путь — луч от центра через место карточки в макете: distance 0 — центр, 1 — место из CSS
  function initFly() {
    const group = $('[data-fly-group]');
    if (!group || !hasGsap || isCalm) return;
    const { life, gap, from, to, scale, blur, step } = CONFIG.fly;
    const scene = group.parentElement;
    const content = $('.one-place__content', scene);
    const ramp = (a, b, value) => gsap.utils.clamp(0, 1, (value - a) / (b - a));
    group.classList.add('is-flying'); // на мобильном показывает все карточки, а не четыре
    const cards = $$('[data-fly]', group).map((el) => ({ el }));
    let time = 0;
    let boost = 0;
    let lastY = window.scrollY;

    const measure = () => {
      const centerX = scene.offsetWidth / 2;
      const centerY = content.offsetTop + content.offsetHeight / 2;
      cards.forEach((card) => {
        const { el } = card;
        const angle = parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
        const rad = (angle * Math.PI) / 180;
        const w = el.offsetWidth / 2;
        const h = el.offsetHeight / 2;
        // Поворот — вокруг левого верхнего угла (transform-origin в CSS): отсюда сдвиг до середины карточки
        card.angle = angle;
        card.midX = w * Math.cos(rad) - h * Math.sin(rad);
        card.midY = w * Math.sin(rad) + h * Math.cos(rad);
        card.left = el.offsetLeft - centerX;
        card.top = el.offsetTop - centerY;
      });
      // Соседние по кругу карточки вылетают не подряд, чтобы не накладывались
      const turn = (c) => Math.atan2(c.top + c.midY, c.left + c.midX);
      [...cards]
        .sort((a, b) => turn(a) - turn(b))
        .forEach((card, i) => {
          card.order = (i * step) % cards.length;
        });
    };

    const render = () => {
      const every = isDesktop() ? gap.pc : gap.mob;
      const cycle = every * cards.length;
      const span = isDesktop() ? life.pc : life.mob;
      cards.forEach(({ el, angle, midX, midY, left, top, order }) => {
        const p = ((time + order * every) % cycle) / span;
        el.style.visibility = p < 1 ? 'visible' : 'hidden';
        if (p >= 1) return;
        const distance = from + (to - from) * p;
        const size = scale + (1 - scale) * distance;
        const x = distance * (left + midX) - size * midX - left;
        const y = distance * (top + midY) - size * midY - top;
        const soft = Math.max(1 - ramp(0.04, 0.26, p), ramp(0.78, 1, p)) * blur;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle}deg) scale(${size.toFixed(4)})`;
        el.style.opacity = Math.min(ramp(0, 0.2, p), 1 - ramp(0.8, 1, p)).toFixed(3);
        el.style.filter = soft > 0.1 ? `blur(${soft.toFixed(1)}px)` : 'none';
      });
    };

    const tick = (now, delta) => {
      const dt = Math.min(delta, 100) / 1000; // после возврата на вкладку — без скачка
      // Скролл в любую сторону разгоняет вылеты, после остановки скорость плавно возвращается
      const speed = dt ? Math.abs(window.scrollY - lastY) / dt : 0;
      lastY = window.scrollY;
      boost +=
        (Math.min(speed / CONFIG.flyBoost.per, CONFIG.flyBoost.max) - boost) *
        (1 - Math.exp(-dt / CONFIG.flyBoost.fade));
      time += dt * (1 + boost);
      render();
    };
    const refresh = () => {
      measure();
      render();
    };
    refresh();
    document.fonts.ready.then(refresh);
    onWidthChange(refresh);
    // Вне экрана не считаем
    ScrollTrigger.create({
      trigger: scene,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: ({ isActive }) => {
        lastY = window.scrollY;
        if (isActive) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      },
    });
  }

  /* ── Видео первого экрана: файл по ширине, пауза вне экрана ── */
  function initHeroVideo() {
    const video = $('video[data-hero-bg]');
    // «Меньше движения» и экономия трафика — остаётся постер
    if (!video || isCalm || navigator.connection?.saveData) return;
    video.muted = true; // без свойства (одного атрибута мало) Safari может не разрешить автозапуск
    video.src = isDesktop() ? video.dataset.srcPc : video.dataset.srcMob;
    // Отказ в автозапуске (режим энергосбережения iPhone) — не ошибка: виден постер
    const play = () => video.play().catch(() => {});
    if (!('IntersectionObserver' in window)) {
      play();
      return;
    }
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : video.pause())).observe(video);
  }

  /* ── Заставка и открытие первого экрана ── */
  function initIntro() {
    const preloader = $('[data-preloader]');
    const hero = $('.hero');
    if (!hasGsap || isCalm) {
      root.classList.remove('is-loading');
      return;
    }
    const title = $('.hero__title');
    if (title) gsap.set($$('.letter', title), { autoAlpha: 0 }); // иначе заголовок виден, пока уходит заставка
    const opening = gsap.timeline({ paused: true });
    opening.fromTo(
      '[data-header]',
      { yPercent: -100 },
      { yPercent: 0, duration: 1, ease: 'power3.out', clearProps: 'transform' },
      0.2,
    );
    if (hero) {
      opening
        .fromTo('[data-hero-bg]', { scale: 1.2 }, { scale: 1, duration: 1.5, ease: 'glide' }, 0)
        .fromTo(
          '[data-hero-devices]',
          { y: 140, opacity: 0 },
          { y: 0, opacity: 1, duration: 1.4, ease: 'power3.out' },
          0.25,
        )
        .add(lettersTimeline(title), 0.2)
        .fromTo(
          '[data-hero-line]',
          { y: CONFIG.reveal.y, opacity: 0 },
          { y: 0, opacity: 1, duration: 1, stagger: 0.1, ease: 'power3.out' },
          0.5,
        );
    }
    if (!preloader || !root.classList.contains('is-loading')) {
      opening.play();
      return;
    }
    const logo = $('.preloader__logo', preloader);
    const glow = $('.preloader__glow', preloader);
    gsap
      .timeline()
      .to(glow, { opacity: 1, duration: 0.9, ease: 'power2.out' }, 0)
      .fromTo(logo, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out' }, 0)
      .to(logo, { opacity: 0, duration: 0.5, ease: 'power2.in' }, 1.5)
      .to(glow, { opacity: 0, duration: 0.6, ease: 'power2.in' }, 1.5)
      .to(preloader, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)', duration: 1, ease: 'hop' }, 1.9)
      .add(() => opening.play(), 2.2)
      .add(() => root.classList.remove('is-loading'));
  }

  /* ── Шаги с телефонами ── */
  function initSteps() {
    $$('[data-steps]').forEach((box) => {
      const el = $('[data-steps-swiper]', box);
      const items = $$('.steps__item', box);
      const counter = $('[data-steps-current]', box);
      if (typeof Swiper === 'undefined') return;
      const swiper = new Swiper(el, {
        effect: 'fade',
        fadeEffect: { crossFade: true },
        rewind: true,
        speed: 700,
      });
      const sync = () => {
        items.forEach((item, i) => {
          const isActive = i === swiper.activeIndex;
          item.classList.toggle('is-active', isActive);
          const dot = $('.steps__dot', item);
          if (isActive) dot.setAttribute('aria-current', 'step');
          else dot.removeAttribute('aria-current');
        });
        if (counter) counter.textContent = swiper.activeIndex + 1;
      };
      swiper.on('slideChange', sync);
      items.forEach((item, i) => item.addEventListener('click', () => swiper.slideTo(i)));
      $('[data-steps-prev]', box)?.addEventListener('click', () => swiper.slidePrev());
      $('[data-steps-next]', box)?.addEventListener('click', () => swiper.slideNext());
    });
  }

  /* ── Пары «ищет — предлагает»: соединяются при прокрутке (кадры 1659-2 … 1659-1574) ── */
  function initConnects() {
    const section = $('[data-connects]');
    if (!section || !hasGsap) return;
    // Условие то же, что в CSS: на низком экране и при «меньше движения» пары стоят друг под другом
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference) and (min-height: 540px)', () => {
      const matches = $$('[data-match]', section);
      const unit = () => matches[0].offsetWidth / 798; // ширина пары в макете
      const shift = (k) => () => k * unit();
      const tl = gsap.timeline({
        defaults: { ease: 'power2.out', duration: 1 },
        scrollTrigger: {
          trigger: section,
          start: 'top 45%',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
      matches.forEach((match, i) => {
        const at = i * 2.6;
        const left = $('.match-card--left', match);
        const right = $('.match-card--right', match);
        const result = $('.match__result', match);
        tl.fromTo(left, { x: shift(-CONFIG.matchShift), opacity: 0 }, { x: 0, opacity: 1 }, at)
          .fromTo(right, { x: shift(CONFIG.matchShift), opacity: 0 }, { x: 0, opacity: 1 }, at)
          .fromTo(
            result,
            { y: shift(24), scale: 0.9, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.6 },
            at + 0.8,
          );
        if (i < matches.length - 1) {
          tl.fromTo(
            match,
            { y: 0, opacity: 1 },
            { y: shift(-160), opacity: 0, ease: 'power2.in', duration: 0.7 },
            at + 2.1,
          );
        }
      });
      tl.to({}, { duration: 0.8 }); // последняя пара стоит, пока секция не уйдёт
    });
  }

  /* ── Карта: города и карточка ── */
  function initMap() {
    const box = $('[data-map]');
    if (!box) return;
    const cities = $$('[data-city]', box);
    const content = $('[data-city-content]', box);
    let current = 'hamburg';

    const fill = ({ name, ads, new: fresh }) => {
      $('[data-city-name]', box).textContent = name;
      $('[data-city-ads]', box).textContent = TEXT.ads(Number(ads));
      $('[data-city-new]', box).textContent = TEXT.fresh(Number(fresh));
    };
    const select = (button) => {
      const { city } = button.dataset;
      if (city === current) return;
      current = city;
      cities.forEach((el) => {
        const isActive = el.dataset.city === city;
        el.classList.toggle('is-active', isActive);
        el.setAttribute('aria-pressed', String(isActive));
      });
      if (!hasGsap || isCalm) {
        fill(button.dataset);
        return;
      }
      gsap.killTweensOf(content);
      gsap
        .timeline()
        .to(content, { opacity: 0, y: -8, duration: 0.15, ease: 'power1.in' })
        .add(() => fill(button.dataset))
        .fromTo(content, { y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
    };
    cities.forEach((button) => {
      button.addEventListener('click', () => select(button));
      button.addEventListener('focus', () => button.matches(':focus-visible') && select(button));
      button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && select(button));
    });

    // Точки и кнопки появляются по очереди, быстро
    if (!hasGsap || isCalm) return;
    const trigger = { trigger: $('.map', box), start: 'top 65%', once: true };
    const pins = $$('.map-city', box);
    gsap.from($$('.map__dots circle', box), {
      opacity: 0,
      duration: 0.3,
      stagger: CONFIG.cityStagger / 2,
      scrollTrigger: trigger,
    });
    gsap.from(pins, {
      scale: 0,
      opacity: 0,
      duration: 0.6,
      stagger: CONFIG.cityStagger,
      ease: 'back.out(1.8)',
      clearProps: 'transform,opacity',
      scrollTrigger: trigger,
    });
  }

  /* ── Запуск ── */
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof ScrollToPlugin !== 'undefined') gsap.registerPlugin(ScrollToPlugin);
    if (typeof CustomEase !== 'undefined') {
      gsap.registerPlugin(CustomEase);
      CustomEase.create('letters', CONFIG.letters.ease);
      CustomEase.create('hop', '0.9, 0, 0.1, 1');
      CustomEase.create('glide', '0.8, 0, 0.2, 1');
    }
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  if (!hasGsap || isCalm) root.classList.remove('js', 'is-loading');

  [
    initGoo,
    initHeader,
    initMenu,
    initLang,
    initScroll,
    initHeadings,
    initReveal,
    initFly,
    initHeroVideo,
    initIntro,
    initSteps,
    initConnects,
    initMap,
  ].forEach((init) => {
    try {
      init();
    } catch (e) {
      console.error(`[${init.name}]`, e);
    }
  });
})();
