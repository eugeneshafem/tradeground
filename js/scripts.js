(() => {
  'use strict';

  /* Settings */
  const CONFIG = {
    breakpointLg: 1000, // = lg in tailwind.config.js
    scrollDuration: 0.9, // s, scroll to anchor and to top
    letters: { duration: 1.6, stagger: 0.025, x: 30, ease: 'M0,0 C0.425,0.005 0,1 1,1' },
    reveal: { y: 60, duration: 1, stagger: 0.1, ease: 'power3.out' },
    // Fly-out as on lumalabs.ai/api (measured): a card travels from the center past the screen edge in `life` s,
    // the path is even, scale 0→1 with ease-out (1 − (1 − p)²), opacity and blur (px) fade in over the first `fade` of the path.
    // Launch every `gap` s: visible at once = life / gap — desktop 6 (CLIENT: more than in the reference), mobile 5
    fly: { life: 10, gap: { pc: 1.67, mob: 2 }, fade: 0.25, blur: { pc: 30, mob: 18 }, step: 5 },
    // Background icons: same path, their own queue; step — coprime with their count (29).
    // Blur is baked into the image, no CSS filter: 26+ filtered layers flickered on phones
    // CLIENT: on phones the icons fly faster: slow small icons looked jerky; as many on screen at once
    flyIcons: { life: { pc: 10, mob: 6.5 }, gap: { pc: 0.7, mob: 0.6 }, fade: 0.25, blur: { pc: 0, mob: 0 }, step: 11 },
    // Scroll speeds up the fly-out as on Luma: +1 speed per 60 px/s, max ×13 on desktop; smooth — scroll speed
    // averaging, fade — easing back (s). Phone: finger and momentum scroll come in uneven bursts (iOS), so the speed
    // is averaged longer, eases more slowly and tops out at ×4 — otherwise icons jerked and jumped off
    flyBoost: { per: 60, max: { pc: 12, mob: 3 }, smooth: { pc: 0.12, mob: 0.3 }, fade: { pc: 0.2, mob: 0.4 } },
    cityStagger: 0.07, // s, cities appear one by one
    match: { shift: 420, duration: 1.1, ease: 'power3.out' }, // pairs: fly in from the sides by 420px of the design (frame 1659-2)
    // Gooey fill blobs (same as Vimari): x, y, width, height (%), in and out delay, duration (s)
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
    formError: { title: 'Проверьте поля формы', text: 'Заполните обязательные поля, отмеченные красным.' },
    formErrorMob: { title: 'Проверьте поля формы', text: 'Заполните поля, отмеченные красным.' },
    ads: (n) => `${n} ${plural(n, 'активное объявление', 'активных объявления', 'активных объявлений')}`,
    fresh: (n) => `+${n} ${plural(n, 'новое', 'новых', 'новых')} за неделю`,
  };

  /* Utilities */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  // Icon from the sprite: the path with ?v= is taken from an icon already on the page
  const spriteHref = (name) => `${$('use[href*="sprite.svg"]')?.getAttribute('href').split('#')[0] || ''}#i-${name}`;
  const root = document.documentElement;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktop = () => window.innerWidth >= CONFIG.breakpointLg;

  // On-load animations wait for the preloader: otherwise the first screen played out under it.
  // initIntro calls flushIntro when the preloader starts to fade (same moment the home hero opens)
  const introQueue = [];
  let introDone = false;
  // CLIENT: About — appearance effects faster (letters and reveal; the drawings — --draw-speed in CSS)
  if (document.querySelector('main.about')) {
    const k = 0.9;
    Object.assign(CONFIG.letters, { duration: CONFIG.letters.duration * k, stagger: CONFIG.letters.stagger * k });
    Object.assign(CONFIG.reveal, { duration: CONFIG.reveal.duration * k, stagger: CONFIG.reveal.stagger * k });
  }

  // CLIENT: data-reveal-early — a block partly visible on the first screen animates right after the preloader:
  // its parts start as soon as they enter the screen, not at 88–92% (About, block 02)
  const isEarly = (el) => Boolean(el.closest('[data-reveal-early]'));

  const afterIntro = (fn) => (introDone || !root.classList.contains('is-loading') ? fn() : introQueue.push(fn));
  const flushIntro = () => {
    introDone = true;
    introQueue.splice(0).forEach((fn) => fn());
    if (hasGsap) ScrollTrigger.refresh();
  };

  function plural(n, one, few, many) {
    const d = n % 10;
    const h = n % 100;
    if (d === 1 && h !== 11) return one;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
  }

  // Mobile browsers fire resize when the address bar hides — react to width only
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
      scrollTo: { y: target, autoKill: false }, // autoKill stopped the scroll instantly on iPhone (down button)
    });
  }

  /* Gooey button fill */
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

  /* Mobile menu */
  function initMenu() {
    const menu = $('[data-menu]');
    const open = $('[data-menu-open]');
    if (!menu || !open) return;
    const page = $('.global-wrapper');
    // Background video: loads on first open, plays only while the menu is open.
    // Reduced motion and data saver — poster only
    const video = $('video[data-menu-video]', menu);
    const canPlay = video && !isCalm && !navigator.connection?.saveData;
    let pauseTimer;
    const playVideo = (isOpen) => {
      if (!canPlay) return;
      clearTimeout(pauseTimer);
      if (!isOpen) {
        pauseTimer = setTimeout(() => video.pause(), 600); // after the menu has slid away
        return;
      }
      if (!video.src) {
        video.muted = true; // without the property Safari may block autoplay
        video.src = video.dataset.src;
      }
      video.play().catch(() => {}); // autoplay refused (iPhone low power mode) — poster stays
    };
    // Closed menu is display:none after its slide-out: Chrome on Android lost the items on reopen
    let goneTimer;
    menu.classList.add('is-gone');
    const toggle = (isOpen) => {
      playVideo(isOpen);
      clearTimeout(goneTimer);
      if (isOpen) {
        menu.classList.remove('is-gone');
        menu.scrollTop = 0;
        void menu.offsetHeight; // apply display before the open class, so the slide-in still animates
      } else {
        goneTimer = setTimeout(() => menu.classList.add('is-gone'), 650);
      }
      menu.classList.toggle('is-open', isOpen);
      menu.inert = !isOpen;
      open.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('is-locked', isOpen);
      // Keep focus inside the menu; header and menu live inside the page, so siblings are made inert
      [...page.children].forEach((el) => el !== menu && (el.inert = isOpen));
      if (isOpen) $('[data-menu-close]', menu).focus({ preventScroll: true });
      else open.focus({ preventScroll: true });
    };
    open.addEventListener('click', () => toggle(true));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a[href="#"]')) return; // STUB: future pages, the menu stays open
      if (e.target.closest('[data-menu-close], .drawer-menu a, .lang-menu a')) toggle(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) toggle(false);
    });
    onWidthChange(() => {
      if (isDesktop() && menu.classList.contains('is-open')) toggle(false);
    });
  }

  /* Languages */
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

  /* Smooth scroll: anchors on this page, back to top */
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
    // STUB: href="#" links go nowhere, the page must not jump to the top
    document.addEventListener('click', (e) => {
      if (e.target.closest('a[href="#"]')) e.preventDefault();
    });
  }

  /* Headings: letter-by-letter reveal */
  function splitHeading(heading) {
    // Not innerText: it is empty while the heading is hidden before the animation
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
      // A non-breaking space keeps words together, a regular one is a line-break point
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
    // Screen readers read the whole heading, not letter by letter
    heading.setAttribute('aria-label', label);
    [...heading.children].forEach((el) => el.setAttribute('aria-hidden', 'true'));
    heading.classList.add('is-split');
    return width;
  }

  // One gradient across the heading width: each letter gets its offset from the left edge
  function syncGradient(heading) {
    if (!heading.classList.contains('heading-gradient')) return;
    const left = heading.getBoundingClientRect().left;
    const size = parseFloat(getComputedStyle(heading).fontSize);
    heading.style.setProperty('--gw', `${(size * 2.3).toFixed(1)}px`); // 26% of 922 at 106.8 font size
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
      if (heading.closest('.hero')) return; // the hero is revealed by initIntro
      gsap.set($$('.letter', heading), { autoAlpha: 0 });
      afterIntro(() =>
        lettersTimeline(heading, {
          // CLIENT: reveal once
          scrollTrigger: { trigger: heading, start: isEarly(heading) ? 'top bottom' : 'top 88%', once: true },
        }),
      );
    });
    const sync = () => headings.forEach(syncGradient);
    document.fonts.ready.then(sync);
    onWidthChange(sync);
  }

  /* Reveal from below */
  function initReveal() {
    if (!hasGsap || isCalm) return;
    const { y, duration, stagger, ease } = CONFIG.reveal;
    // CLIENT: mobile sliders show at once — slides flying in under a finger jumped and slid sideways.
    // From 1000 the track is a grid and the cards still fly in one by one
    if (!isDesktop()) $$('[data-snap-track] > [data-reveal]').forEach((el) => el.removeAttribute('data-reveal'));
    gsap.set('[data-reveal]', { y });
    // data-reveal="now" — reveals right after load, without waiting for scroll
    const now = $$('[data-reveal="now"]');
    afterIntro(() => {
      if (now.length) gsap.to(now, { y: 0, opacity: 1, duration, stagger, ease, delay: 0.15 });
      const items = $$('[data-reveal]:not([data-reveal="now"])');
      const batch = (list, start) =>
        list.length &&
        ScrollTrigger.batch(list, {
          start,
          once: true,
          onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration, stagger, ease, overwrite: true }),
        });
      batch(
        items.filter((el) => !isEarly(el)),
        'top 92%',
      );
      batch(items.filter(isEarly), 'top bottom');
    });
  }

  /* Drawing left to right: lines, underlines, sketches (data-draw). The effect itself is CSS, here — the start on scroll */
  function initDraw() {
    const items = $$('[data-draw]');
    if (!items.length) return;
    if (!hasGsap || isCalm) {
      items.forEach((el) => el.classList.add('is-drawn'));
      return;
    }
    // Drawn — drop the mask (see .is-done in CSS)
    document.addEventListener('animationend', (e) => {
      if (e.animationName === 'draw') e.target.closest('[data-draw]')?.classList.add('is-done');
    });
    // Inside data-draw-scope the drawings start together with their block (scope top at 60%), each with its own CSS delay
    const scoped = items.filter((el) => el.closest('[data-draw-scope]'));
    const plain = items.filter((el) => !scoped.includes(el));
    const batch = (list, start) =>
      list.length &&
      ScrollTrigger.batch(list, {
        start,
        once: true,
        onEnter: (els) => els.forEach((el) => el.classList.add('is-drawn')),
      });
    const scopes = (list, start) =>
      new Set(list.map((el) => el.closest('[data-draw-scope]'))).forEach((scope) =>
        ScrollTrigger.create({
          trigger: scope,
          start,
          once: true,
          onEnter: () => $$('[data-draw]', scope).forEach((el) => el.classList.add('is-drawn')),
        }),
      );
    afterIntro(() => {
      batch(
        plain.filter((el) => !isEarly(el)),
        'top 88%',
      );
      batch(plain.filter(isEarly), 'top bottom');
      scopes(
        scoped.filter((el) => !isEarly(el)),
        'top 60%',
      );
      scopes(scoped.filter(isEarly), 'top bottom');
    });
  }

  /* Mobile slider on scroll-snap (data-snap): swipe is native, here — dots and a tap on a dot. From 1000 the track is a grid */
  function initSnap() {
    $$('[data-snap]').forEach((box) => {
      const track = $('[data-snap-track]', box);
      const dotsBox = $('[data-snap-dots]', box);
      if (!track || !dotsBox) return;
      const slides = [...track.children];
      const dots = slides.map((slide) => {
        const dot = document.createElement('span');
        dot.addEventListener('click', () =>
          track.scrollTo({ left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2, behavior: 'smooth' }),
        );
        dotsBox.append(dot);
        return dot;
      });
      let frame = 0;
      const sync = () => {
        frame = 0;
        const center = track.scrollLeft + track.clientWidth / 2;
        let current = 0;
        slides.forEach((slide, i) => {
          const d = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
          const best = Math.abs(slides[current].offsetLeft + slides[current].offsetWidth / 2 - center);
          if (d < best) current = i;
        });
        dots.forEach((dot, i) => dot.classList.toggle('is-active', i === current));
      };
      track.addEventListener('scroll', () => frame || (frame = requestAnimationFrame(sync)), { passive: true });
      sync();
    });
    preloadSliders();
  }

  // Lazy pictures in a horizontal track load only when swiped into view and pop in on phones:
  // load and decode all of them one screen before the slider
  function preloadSliders() {
    const tracks = $$('[data-snap-track], .swiper').filter((track) => $('img[loading="lazy"]', track));
    if (!tracks.length) return;
    const load = (track) =>
      $$('img[loading="lazy"]', track).forEach((img) => {
        img.loading = 'eager';
        img.decode?.().catch(() => {});
      });
    if (!('IntersectionObserver' in window)) return tracks.forEach(load);
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          load(entry.target);
        }),
      { rootMargin: '100% 0px' },
    );
    tracks.forEach((track) => observer.observe(track));
  }

  /* Business profile (data-profile): the pieces fly together on scroll.
     PC — a tab dissolves the current panel and flies in the new one; «Объявления» replays the fly of its pieces.
     Mobile — panels are a swipe slider, a tab scrolls to its panel */
  function initProfile() {
    const box = $('[data-profile]');
    if (!box) return;
    const track = $('[data-snap-track]', box);
    const panels = $$('.bz-panel', box);
    const tabs = $$('[data-tab]', box).filter((el) => el.tagName === 'BUTTON');
    const desktop = window.matchMedia('(min-width: 1000px)');

    const select = (n) => tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === n)));

    if (!hasGsap || isCalm) box.classList.add('is-assembled');
    else
      afterIntro(() =>
        ScrollTrigger.create({
          trigger: box,
          start: 'top 70%',
          once: true,
          onEnter: () => box.classList.add('is-assembled'),
        }),
      );

    // Dots under the profile (made by initSnap): on phones they follow the swipe, on PC they switch tabs too
    const dots = $$('[data-snap-dots] > span', box.parentElement);
    const show = (n) => {
      select(n);
      if (!desktop.matches) {
        const panel = panels[Number(n) - 1];
        track.scrollTo({ left: panel.offsetLeft, behavior: 'smooth' });
        return;
      }
      // CLIENT: the pieces fly together only once, on scroll; then each tab panel flies in, the first one too
      if (box.dataset.tab === n) return;
      box.classList.add('is-switched');
      box.dataset.tab = n;
      panels.forEach((panel, i) => panel.classList.toggle('is-active', String(i + 1) === n));
      dots.forEach((dot, i) => dot.classList.toggle('is-active', String(i + 1) === n));
    };
    tabs.forEach((tab) => tab.addEventListener('click', () => show(tab.dataset.tab)));
    dots.forEach((dot, i) => dot.addEventListener('click', () => desktop.matches && show(String(i + 1))));

    // CLIENT: mobile — a swipe over the static top part (cover, info, buttons) changes the panels below too
    let touch = null;
    const stage = $('.bz-profile__stage', box);
    stage.addEventListener(
      'touchstart',
      (e) => {
        touch = desktop.matches || e.target.closest('[data-snap-track]') ? null : e.touches[0];
        if (touch) touch = { x: touch.clientX, y: touch.clientY };
      },
      { passive: true },
    );
    stage.addEventListener(
      'touchend',
      (e) => {
        if (!touch) return;
        const dx = e.changedTouches[0].clientX - touch.x;
        const dy = e.changedTouches[0].clientY - touch.y;
        touch = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        const current = Math.round(track.scrollLeft / track.clientWidth);
        const next = Math.min(panels.length - 1, Math.max(0, current + (dx < 0 ? 1 : -1)));
        if (next !== current) show(String(next + 1));
      },
      { passive: true },
    );

    // Mobile: the swiped panel marks its tab
    let frame = 0;
    track.addEventListener(
      'scroll',
      () => {
        if (desktop.matches || frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          select(String(Math.round(track.scrollLeft / track.clientWidth) + 1));
        });
      },
      { passive: true },
    );
  }

  /* Picture popup (data-zoom inside data-zoom-group): mobile only, as the product photos in AquaStream —
     a tap opens the picture over a dark backdrop; swipe or arrows for the neighbours, close: cross, backdrop, swipe down, Esc */
  function initZoom() {
    $$('[data-zoom-group]').forEach((group) => {
      const images = $$('[data-zoom]', group);
      if (!images.length) return;
      const box = document.createElement('div');
      box.className = 'zoom';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'Просмотр изображения');
      box.hidden = true;
      box.innerHTML = `
        <div class="zoom__top"><span class="zoom__count"></span>
          <button type="button" class="zoom__close" aria-label="Закрыть"><svg class="icon" aria-hidden="true" focusable="false"><use href="${spriteHref('close')}" /></svg></button></div>
        <figure class="zoom__stage"><img class="zoom__image" alt="" /><figcaption class="zoom__caption"></figcaption></figure>
        <div class="zoom__nav">
          <button type="button" class="zoom__arrow zoom__arrow--prev" aria-label="Предыдущее изображение"><svg class="icon" aria-hidden="true" focusable="false"><use href="${spriteHref('arrow-line')}" /></svg></button>
          <button type="button" class="zoom__arrow" aria-label="Следующее изображение"><svg class="icon" aria-hidden="true" focusable="false"><use href="${spriteHref('arrow-line')}" /></svg></button>
        </div>`;
      document.body.append(box);
      const image = $('.zoom__image', box);
      const caption = $('.zoom__caption', box);
      const count = $('.zoom__count', box);
      const [prev, next] = $$('.zoom__arrow', box);
      let index = 0;
      let lastFocus = null;

      const render = () => {
        const src = images[index];
        image.src = src.currentSrc || src.src;
        // Caption: the card title, the picture alt is often empty (decorative in the card)
        const text = src.closest('li')?.querySelector('h3')?.textContent.trim() || src.alt;
        image.alt = src.alt || text;
        caption.textContent = text;
        count.textContent = `${index + 1} / ${images.length}`;
        prev.disabled = index === 0;
        next.disabled = index === images.length - 1;
      };
      const go = (step) => {
        const n = index + step;
        if (n < 0 || n >= images.length) return;
        index = n;
        box.classList.remove('is-moving');
        box.style.setProperty('--from', `${step * 24}px`);
        void box.offsetWidth; // restart the slide-in
        render();
        box.classList.add('is-moving');
      };
      const open = (i) => {
        index = i;
        lastFocus = document.activeElement;
        render();
        box.hidden = false;
        document.body.classList.add('is-locked');
        requestAnimationFrame(() => box.classList.add('is-open'));
        $('.zoom__close', box).focus({ preventScroll: true });
      };
      const close = () => {
        box.classList.remove('is-open', 'is-moving');
        document.body.classList.remove('is-locked');
        setTimeout(() => (box.hidden = true), 300);
        lastFocus?.focus?.({ preventScroll: true });
      };

      images.forEach((img, i) =>
        img.addEventListener('click', () => {
          if (!isDesktop()) open(i);
        }),
      );
      $('.zoom__close', box).addEventListener('click', close);
      prev.addEventListener('click', () => go(-1));
      next.addEventListener('click', () => go(1));
      box.addEventListener('click', (e) => {
        if (e.target === box || e.target.classList.contains('zoom__stage')) close();
      });
      document.addEventListener('keydown', (e) => {
        if (box.hidden) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      });
      onWidthChange(() => !box.hidden && isDesktop() && close());

      // Swipe: sideways — neighbour, down — close
      let start = null;
      box.addEventListener('touchstart', (e) => (start = { x: e.touches[0].clientX, y: e.touches[0].clientY }), {
        passive: true,
      });
      box.addEventListener(
        'touchend',
        (e) => {
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          start = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
          else if (dy > 80 && dy > Math.abs(dx)) close();
        },
        { passive: true },
      );
    });
  }

  /* FAQ (data-faq): the answer opens smoothly, the others stay as they are */
  function initFaq() {
    $$('[data-faq-toggle]').forEach((button) =>
      button.addEventListener('click', () => {
        const item = button.parentElement;
        const isOpen = item.classList.toggle('is-open');
        button.setAttribute('aria-expanded', String(isOpen));
      }),
    );
  }

  /* Category cards: born at the center, grow and fly out past the edges */
  // CLIENT: instead of static cards from the design — fly-out as in the reference video.
  // Path is a ray from the center through the card position in the design: distance 0 — center, 1 — position from CSS
  function initFly() {
    $$('[data-fly-group]').forEach((group) =>
      flyGroup(group, group.dataset.flyGroup === 'icons' ? CONFIG.flyIcons : CONFIG.fly),
    );
  }

  function flyGroup(group, options) {
    if (!hasGsap || isCalm) return;
    const { life, gap, fade, blur, step } = options;
    const scene = group.closest('.one-place__scene');
    const content = $('.one-place__content', scene);
    group.classList.add('is-flying'); // on mobile shows all cards, not four
    const cards = $$('[data-fly]', group).map((el) => ({ el }));
    // Background icons are drawn on one canvas: 26 separate moving layers flickered on iPhone during a scroll
    // (Safari dropped them all for a few frames). The spans stay for layout, no-JS and reduced motion
    let ctx = null;
    let sprite = null;
    let dpr = 1;
    if (group.dataset.flyGroup === 'icons' && cards.length) {
      const canvas = document.createElement('canvas');
      canvas.className = 'fly-canvas';
      group.prepend(canvas);
      ctx = canvas.getContext('2d');
      sprite = new Image();
      sprite.src = getComputedStyle(cards[0].el).backgroundImage.match(/url\(["']?(.*?)["']?\)/)[1];
    }
    let time = 0;
    let boost = 0;
    let velocity = 0;
    let lastY = window.scrollY;

    // Each icon is pre-scaled to its screen size and then halved several times (like mipmaps).
    // Drawing a small icon straight from the big sprite shimmered on phones: the browser skips pixels
    // when shrinking an image many times, and the skipped ones change from frame to frame
    const halve = (src) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(src.width / 2));
      c.height = Math.max(1, Math.round(src.height / 2));
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      return c;
    };
    const bake = () => {
      if (!sprite || !sprite.naturalWidth) return;
      cards.forEach((card) => {
        const k = sprite.naturalWidth / card.bgW;
        const sw = card.w * k;
        const sh = card.h * k;
        // From the sprite down to the screen size by halves, then the exact size
        let src = document.createElement('canvas');
        src.width = Math.round(sw);
        src.height = Math.round(sh);
        src.getContext('2d').drawImage(sprite, card.posX * k, 0, sw, sh, 0, 0, src.width, src.height);
        const goalW = Math.max(1, Math.round(card.w * dpr));
        while (src.width / 2 >= goalW) src = halve(src);
        const top = document.createElement('canvas');
        top.width = goalW;
        top.height = Math.max(1, Math.round(card.h * dpr));
        const g = top.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(src, 0, 0, top.width, top.height);
        card.mips = [top];
        while (card.mips.length < 6 && card.mips[card.mips.length - 1].width > 4)
          card.mips.push(halve(card.mips[card.mips.length - 1]));
      });
    };

    const measure = () => {
      const centerX = scene.offsetWidth / 2;
      const centerY = content.offsetTop + content.offsetHeight / 2;
      // The path ends past the frame edge
      const halfW = scene.offsetWidth / 2;
      const top = centerY;
      const bottom = scene.offsetHeight - centerY;
      cards.forEach((card) => {
        const { el } = card;
        const angle = parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
        const rad = (angle * Math.PI) / 180;
        const w = el.offsetWidth / 2;
        const h = el.offsetHeight / 2;
        // Rotation is around the top-left corner (transform-origin in CSS): hence the offset to the card center
        card.angle = angle;
        card.midX = w * Math.cos(rad) - h * Math.sin(rad);
        card.midY = w * Math.sin(rad) + h * Math.cos(rad);
        card.left = el.offsetLeft - centerX;
        card.top = el.offsetTop - centerY;
        card.boxX = el.offsetLeft;
        card.boxY = el.offsetTop;
        card.w = el.offsetWidth;
        card.h = el.offsetHeight;
        if (ctx) {
          // Part of the sprite the span shows: background position and size are in CSS px
          const css = getComputedStyle(el);
          card.posX = -parseFloat(css.backgroundPositionX) || 0;
          card.bgW = parseFloat(css.backgroundSize) || 1;
        }
        // Direction — from the design position; end — where the whole card has left the frame
        const dx = card.left + card.midX;
        const dy = card.top + card.midY;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const reach = Math.hypot(w, h);
        const toX = ux ? (halfW + reach) / Math.abs(ux) : Infinity;
        const toY = uy ? ((uy < 0 ? top : bottom) + reach) / Math.abs(uy) : Infinity;
        const end = Math.min(toX, toY);
        card.endX = ux * end;
        card.endY = uy * end;
      });
      if (ctx) {
        // Full screen resolution (3x on iPhone): at 2x the browser stretched the canvas 1.5 times,
        // and a slow icon moved in uneven steps (1, then 2 screen pixels)
        dpr = Math.min(window.devicePixelRatio || 1, 3);
        ctx.canvas.width = Math.round(group.offsetWidth * dpr);
        ctx.canvas.height = Math.round(group.offsetHeight * dpr);
        bake();
      }
      // Neighboring cards do not launch in a row, so they do not overlap
      const turn = (c) => Math.atan2(c.top + c.midY, c.left + c.midX);
      [...cards]
        .sort((a, b) => turn(a) - turn(b))
        .forEach((card, i) => {
          card.order = (i * step) % cards.length;
        });
    };

    const render = () => {
      const every = isDesktop() ? gap.pc : gap.mob;
      const span = typeof life === 'object' ? (isDesktop() ? life.pc : life.mob) : life;
      const cycle = Math.max(every * cards.length, span);
      const soft = isDesktop() ? blur.pc : blur.mob;
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.imageSmoothingQuality = 'high';
      }
      cards.forEach((card) => {
        const { el, angle, midX, midY, left, top, endX, endY, order } = card;
        const p = ((time + order * every) % cycle) / span;
        if (!ctx) el.style.visibility = p < 1 ? 'visible' : 'hidden';
        if (p >= 1) return;
        const size = Math.max(1 - (1 - p) ** 2, 0.001);
        const x = p * endX - size * midX - left;
        const y = p * endY - size * midY - top;
        const fadeIn = Math.min(p / fade, 1);
        if (ctx) {
          // Same transform as the cards: rotation and scale around the top-left corner
          if (!card.mips) return;
          // The copy closest to the drawn size, never shrunk more than twice
          const level = Math.min(Math.max(Math.floor(-Math.log2(size)), 0), card.mips.length - 1);
          ctx.globalAlpha = Math.min(fadeIn, (1 - p) / 0.08);
          ctx.setTransform(dpr, 0, 0, dpr, (card.boxX + x) * dpr, (card.boxY + y) * dpr);
          ctx.rotate((angle * Math.PI) / 180);
          ctx.scale(size, size);
          ctx.drawImage(card.mips[level], 0, 0, card.w, card.h);
          return;
        }
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angle}deg) scale(${size.toFixed(4)})`;
        // Last 8% of the path: fade out, so a card leaving early (a scroll burst) does not vanish abruptly
        el.style.opacity = Math.min(fadeIn, (1 - p) / 0.08).toFixed(3);
        if (soft) el.style.filter = fadeIn < 0.99 ? `blur(${(soft * (1 - fadeIn)).toFixed(1)}px)` : 'none';
      });
    };

    const tick = (now, delta) => {
      const dt = Math.min(delta, 100) / 1000; // no jump after returning to the tab
      // Scrolling either way speeds up launches; after it stops the speed eases back.
      // The wheel scrolls in jumps (120 px, then nothing), so the scroll speed is averaged first
      const speed = dt ? Math.abs(window.scrollY - lastY) / dt : 0;
      lastY = window.scrollY;
      const { per, max, smooth, fade } = CONFIG.flyBoost;
      const pc = isDesktop();
      velocity += (speed - velocity) * (1 - Math.exp(-dt / (pc ? smooth.pc : smooth.mob)));
      boost +=
        (Math.min(velocity / per, pc ? max.pc : max.mob) - boost) * (1 - Math.exp(-dt / (pc ? fade.pc : fade.mob)));
      // Normal pace follows real time; the scroll boost counts at most one 30 fps frame,
      // so a dropped frame during a scroll does not throw cards forward
      time += dt + Math.min(dt, 1 / 30) * boost;
      render();
    };
    const refresh = () => {
      measure();
      render();
    };
    refresh();
    document.fonts.ready.then(refresh);
    if (sprite)
      sprite.decode().then(
        () => {
          bake();
          render();
        },
        () => {},
      );
    onWidthChange(refresh);
    // Own frame loop on the screen refresh timestamp, not gsap.ticker: the ticker reads the clock when it runs,
    // and on iPhone that time wanders by a few ms from frame to frame — the steps came out uneven (judder)
    let frame = 0;
    let last = 0;
    const loop = (stamp) => {
      tick(stamp, last ? stamp - last : 1000 / 60);
      last = stamp;
      frame = requestAnimationFrame(loop);
    };
    // Skip when off-screen
    ScrollTrigger.create({
      trigger: scene,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: ({ isActive }) => {
        lastY = window.scrollY;
        if (isActive && !frame) {
          last = 0;
          frame = requestAnimationFrame(loop);
        } else if (!isActive && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
    });
  }

  /* Hero video: file by width, paused off-screen */
  function initHeroVideo() {
    const video = $('video[data-hero-bg]');
    // Reduced motion and data saver — poster only
    if (!video || isCalm || navigator.connection?.saveData) return;
    video.muted = true; // without the property (the attribute alone is not enough) Safari may block autoplay
    video.src = isDesktop() ? video.dataset.srcPc : video.dataset.srcMob;
    // Autoplay refused (iPhone low power mode) is not an error: the poster stays
    const play = () => video.play().catch(() => {});
    if (!('IntersectionObserver' in window)) {
      play();
      return;
    }
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : video.pause())).observe(video);
  }

  /* Preloader and hero reveal */
  function initIntro() {
    const preloader = $('[data-preloader]');
    const hero = $('.hero');
    if (!hasGsap || isCalm) {
      root.classList.remove('is-loading');
      flushIntro();
      return;
    }
    const title = $('.hero__title');
    if (title) gsap.set($$('.letter', title), { autoAlpha: 0 }); // otherwise the heading shows while the preloader leaves
    const opening = gsap.timeline({ paused: true });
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
      flushIntro();
      return;
    }
    const logo = $('.preloader__logo', preloader);
    const halo = $('.preloader__halo', preloader);
    // As on AFFX: logo appears, the glow slowly lights up, then the whole screen fades over the opening page
    const play = () =>
      gsap
        .timeline()
        .to(logo, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 0)
        // As on AFFX (their video by 0.1 s): glow grows fast and slows down to the peak, holds,
        // eases back a little — and the preloader fades out
        // CLIENT: peak lighter — 0.8 instead of 1, then down to 0.65
        .to(halo, { opacity: 0.8, duration: 1.9, ease: 'power2.out' }, 0.25)
        .to(halo, { opacity: 0.65, duration: 0.45, ease: 'sine.inOut' }, 2.25)
        .to(preloader, { opacity: 0, duration: 0.5, ease: 'power1.inOut' }, 2.5)
        .add(() => {
          window.scrollTo(0, 0); // as on the home page: the page opens from the top, whatever the browser restored
          opening.play();
          flushIntro();
        }, 2.5)
        .add(() => root.classList.remove('is-loading'));
    // Start once the logo and the glow are decoded, otherwise they popped in mid-fade. Wait no longer than 1.2 s
    const ready = [logo, halo].map((img) => (img?.decode ? img.decode().catch(() => {}) : null));
    Promise.race([Promise.all(ready), new Promise((done) => setTimeout(done, 1200))]).then(() =>
      requestAnimationFrame(play),
    );
  }

  /* Steps with phones */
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

  /* Seeking / offering pairs (frames 1659-2 … 1659-1574) */
  // CLIENT: pairs stacked one after another, fly in once from left and right, not tied to scroll
  function initConnects() {
    if (!hasGsap || isCalm) return;
    const { shift, duration, ease } = CONFIG.match;
    $$('[data-match]').forEach((match) => {
      const x = (shift * match.offsetWidth) / 798; // 798 — pair width in the design
      gsap
        .timeline({ scrollTrigger: { trigger: match, start: isDesktop() ? 'top 75%' : 'top 95%', once: true } })
        .fromTo($('.match-card--left', match), { x: -x, opacity: 0 }, { x: 0, opacity: 1, duration, ease }, 0)
        .fromTo($('.match-card--right', match), { x, opacity: 0 }, { x: 0, opacity: 1, duration, ease }, 0)
        .fromTo(
          $('.match__result', match),
          { scale: 0.8, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.6, ease: 'back.out(1.6)' },
          duration * 0.65,
        );
    });
  }

  /* Map: cities and card */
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
    const chips = $('.germany__chips', box);
    // Mobile: the city chips row scrolls to the selected one so the choice is visible
    const showChip = (city) => {
      const chip = chips && $(`.city-chip[data-city="${city}"]`, chips);
      if (!chip || !chips.offsetParent) return;
      const left = chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2;
      chips.scrollTo({ left: Math.max(0, left), behavior: isCalm ? 'auto' : 'smooth' });
    };
    const select = (button) => {
      const { city } = button.dataset;
      if (city === current) return;
      current = city;
      if (!button.classList.contains('city-chip')) showChip(city);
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
        .to(content, { opacity: 0, y: -4, duration: 0.2, ease: 'power2.in' })
        .add(() => fill(button.dataset))
        .fromTo(content, { y: 6 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' });
    };
    cities.forEach((button) => {
      button.addEventListener('click', () => select(button));
      button.addEventListener('focus', () => button.matches(':focus-visible') && select(button));
      button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && select(button));
    });

    // Dots and chips appear one by one, quickly
    if (!hasGsap || isCalm) return;
    const trigger = { trigger: $('.map', box), start: isDesktop() ? 'top 65%' : 'top 90%', once: true };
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

  /* Contacts: a card opens its form (design 2853-2). One card open at a time */
  function initContactForms() {
    const cards = $$('[data-contact-card]');
    if (!cards.length) return;
    const setOpen = (card, isOpen) => {
      const body = $('[data-contact-body]', card);
      clearTimeout(card.shownTimer);
      card.classList.toggle('is-open', isOpen);
      card.classList.remove('is-shown');
      body.inert = !isOpen;
      $('[data-contact-toggle]', card).setAttribute('aria-expanded', String(isOpen));
      // after the height animation the dropdown may hang over the card edge
      if (isOpen) card.shownTimer = setTimeout(() => card.classList.add('is-shown'), 560);
    };
    cards.forEach((card) => {
      $('[data-contact-toggle]', card).addEventListener('click', () => {
        const isOpen = !card.classList.contains('is-open');
        cards.forEach((other) => other !== card && other.classList.contains('is-open') && setOpen(other, false));
        setOpen(card, isOpen);
        if (isOpen && isDesktop()) setTimeout(() => $('.field__input', card)?.focus({ preventScroll: true }), 450);
      });
      initForm($('[data-contact-form]', card));
    });
  }

  // Checks: required fields and «email or @username». Errors under the field + red notification, success — thank-you popup
  function initForm(form) {
    if (!form) return;
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const TELEGRAM = /^@?[a-zA-Z][a-zA-Z0-9_]{4,31}$/;
    const fields = $$('[data-field]', form).filter((field) => $('[data-error]', field));
    let tried = false;
    const check = (field) => {
      const input = $('[data-error]', field);
      const value = input.value.trim();
      let ok = input.type === 'checkbox' ? input.checked : !input.required || value.length >= 2;
      if (ok && value && input.dataset.check === 'contact') ok = EMAIL.test(value) || TELEGRAM.test(value);
      field.classList.toggle('is-invalid', !ok);
      input.setAttribute('aria-invalid', String(!ok));
      $('.field__error', field).textContent = ok ? '' : isDesktop() ? input.dataset.error : input.dataset.errorMob;
      return ok;
    };
    fields.forEach((field) => {
      const input = $('[data-error]', field);
      input.addEventListener(
        input.type === 'checkbox' ? 'change' : 'input',
        () => (tried || field.classList.contains('is-invalid')) && check(field),
      );
      if (input.type !== 'checkbox')
        input.addEventListener('blur', () => (tried || input.value.trim()) && check(field));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      tried = true;
      const bad = fields.filter((field) => !check(field));
      if (bad.length) {
        toast(isDesktop() ? TEXT.formError : TEXT.formErrorMob);
        $('[data-error]', bad[0]).focus();
        return;
      }
      $('[data-toasts]')?.replaceChildren(); // the error notification is no longer true
      // BACKEND: sending and the thank-you popup — see the comment at #thanks.
      // After a successful send: form.reset() and window.TradeGround.openModal('thanks')
      form.dispatchEvent(new CustomEvent('contactform:valid', { bubbles: true, detail: { data: new FormData(form) } }));
    });
    // form.reset() also clears the errors and the own dropdown
    form.addEventListener('reset', () => {
      tried = false;
      fields.forEach((field) => {
        field.classList.toggle('is-invalid', false);
        $('[data-error]', field).setAttribute('aria-invalid', 'false');
        $('.field__error', field).textContent = '';
      });
      $$('[data-select]', form).forEach((box) => box.dispatchEvent(new Event('reset')));
    });
  }

  /* Own dropdown over the native select: click outside and Esc close it, arrows and Enter choose */
  function initSelects() {
    $$('[data-select]').forEach((box) => {
      const native = $('select', box);
      const button = $('.select__current', box);
      const options = $$('.select__option', box);
      let active = 0;
      const highlight = (i) => {
        active = (i + options.length) % options.length;
        options.forEach((o, n) => o.classList.toggle('is-active', n === active));
      };
      const toggle = (isOpen) => {
        box.classList.toggle('is-open', isOpen);
        button.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) highlight(native.selectedIndex);
        else options.forEach((o) => o.classList.remove('is-active'));
      };
      const choose = (i, focus = true) => {
        native.selectedIndex = i;
        $('[data-select-value]', box).textContent = options[i].textContent;
        options.forEach((o, n) => {
          o.classList.toggle('is-selected', n === i);
          o.setAttribute('aria-selected', String(n === i));
        });
        toggle(false);
        if (focus) button.focus();
      };
      button.addEventListener('click', () => toggle(!box.classList.contains('is-open')));
      options.forEach((o, i) => o.addEventListener('click', () => choose(i)));
      box.addEventListener('reset', () => choose(0, false));
      document.addEventListener('click', (e) => !box.contains(e.target) && toggle(false));
      box.addEventListener('keydown', (e) => {
        const isOpen = box.classList.contains('is-open');
        if (e.key === 'Escape' && isOpen) {
          e.stopPropagation();
          toggle(false);
          button.focus();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!isOpen) toggle(true);
          else highlight(active + (e.key === 'ArrowDown' ? 1 : -1));
        } else if ((e.key === 'Enter' || e.key === ' ') && isOpen) {
          e.preventDefault();
          choose(active);
        }
      });
    });
  }

  /* Red notification top right (design 2854-31), leaves after 4 s */
  function toast({ title, text }) {
    const box = $('[data-toasts]');
    if (!box) return;
    const icon = `<svg class="icon" aria-hidden="true" focusable="false"><use href="${spriteHref('close')}" /></svg>`;
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'alert');
    el.innerHTML =
      `<span class="toast__icon">${icon}</span><div><p class="toast__title"></p><p class="toast__text"></p></div>` +
      `<button type="button" class="toast__close" aria-label="Закрыть уведомление">${icon}</button>`;
    $('.toast__title', el).textContent = title;
    $('.toast__text', el).textContent = text;
    box.replaceChildren(el); // one at a time: a repeated click replaces it
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-shown')));
    const close = () => {
      el.classList.remove('is-shown');
      setTimeout(() => el.isConnected && el.replaceWith(), 400);
    };
    $('.toast__close', el).addEventListener('click', close);
    setTimeout(close, 4000);
  }

  /* Popup: Esc, overlay and buttons with data-modal-close close it, focus returns to where it was */
  let lastFocus;
  function openModal(modal) {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('is-locked');
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('is-open')));
    $('.modal__button', modal)?.focus({ preventScroll: true });
  }
  function closeModal(modal) {
    modal.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    setTimeout(() => (modal.hidden = true), 350);
    lastFocus?.focus?.({ preventScroll: true });
  }
  function initModals() {
    $$('[data-modal]').forEach((modal) => {
      modal.addEventListener('click', (e) => e.target.closest('[data-modal-close]') && closeModal(modal));
      document.addEventListener(
        'keydown',
        (e) => e.key === 'Escape' && modal.classList.contains('is-open') && closeModal(modal),
      );
      // Direct link for viewing, e.g. contacts.html#thanks: the hash is removed before opening
      if (location.hash === `#${modal.id}`) {
        history.replaceState(null, '', location.pathname + location.search);
        setTimeout(() => openModal(modal), root.classList.contains('is-loading') ? 3200 : 300);
      }
    });
  }

  // BACKEND: popup calls — window.TradeGround.openModal('thanks'), .closeModal('thanks')
  window.TradeGround = {
    openModal: (id) => openModal(document.getElementById(id)),
    closeModal: (id) => closeModal(document.getElementById(id)),
  };

  /* Init */
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof ScrollToPlugin !== 'undefined') gsap.registerPlugin(ScrollToPlugin);
    if (typeof CustomEase !== 'undefined') {
      gsap.registerPlugin(CustomEase);
      CustomEase.create('letters', CONFIG.letters.ease);
      CustomEase.create('glide', '0.8, 0, 0.2, 1');
    }
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  if (!hasGsap || isCalm) root.classList.remove('js', 'is-loading');

  [
    initGoo,
    initMenu,
    initLang,
    initScroll,
    initHeadings,
    initReveal,
    initDraw,
    initSnap,
    initProfile,
    initZoom,
    initFaq,
    initFly,
    initHeroVideo,
    initIntro,
    initSteps,
    initConnects,
    initMap,
    initSelects,
    initContactForms,
    initModals,
  ].forEach((init) => {
    try {
      init();
    } catch (e) {
      console.error(`[${init.name}]`, e);
    }
  });
})();
