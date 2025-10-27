
(() => {
  'use strict';

  const $ = (s, ctx = document) => (ctx || document).querySelector(s);
  const $$ = (s, ctx = document) => Array.from((ctx || document).querySelectorAll(s));
  const safe = (fn) => { try { fn(); } catch (e) { console.warn(e); } };

  /* -------------------- Basic utilities -------------------- */
  const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);
  const create = (tag, props = {}, children = []) => {
    const el = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => { if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v; else el.setAttribute(k, v); });
    (Array.isArray(children) ? children : [children]).forEach(c => { if (typeof c === 'string') el.appendChild(document.createTextNode(c)); else if (c) el.appendChild(c); });
    return el;
  };

  /* -------------------- Smooth scroll for anchors -------------------- */
  safe(() => {
    $$('a[href^="#"]').forEach(a => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        if (!href || href === '#' || href === '#!') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const mainNav = $('#mainNav');
          if (mainNav && mainNav.classList.contains('open')) { mainNav.classList.remove('open'); const t = $('#navToggle'); if (t) t.setAttribute('aria-expanded', 'false'); }
        }
      });
    });
  });

  /* -------------------- Header glass on scroll -------------------- */
  safe(() => {
    const header = document.querySelector('.site-header');
    if (!header) return;
    const onScroll = () => {
      if (window.scrollY > 24) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    onScroll();
    window.addEventListener('scroll', throttle(onScroll, 120));
  });

  /* -------------------- Mobile nav toggle -------------------- */
  safe(() => {
    const toggle = $('#navToggle');
    const mainNav = $('#mainNav');
    if (!toggle || !mainNav) return;
    toggle.addEventListener('click', () => {
      const open = mainNav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      if (!mainNav.contains(e.target) && !toggle.contains(e.target) && mainNav.classList.contains('open')) {
        mainNav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* -------------------- Reveal on scroll -------------------- */
  safe(() => {
    const reveals = $$('.reveal');
    if (!reveals.length) return;
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries, o) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('show'); o.unobserve(en.target); } });
      }, { threshold: 0.12 });
      reveals.forEach(r => obs.observe(r));
    } else {
      reveals.forEach(r => r.classList.add('show'));
    }
  });

  /* -------------------- Active nav link -------------------- */
  safe(() => {
    const navLinks = $$('.main-nav .nav-link');
    const sections = $$('section[id], header[id]');
    if (!navLinks.length || !sections.length) return;
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id;
        navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
      }, { threshold: [0.45, 0.6, 0.75] });
      sections.forEach(s => obs.observe(s));
    } else {
      window.addEventListener('scroll', throttle(() => {
        let top = window.scrollY + 120;
        for (let sec of sections) {
          if (sec.offsetTop <= top && sec.offsetTop + sec.offsetHeight > top) {
            const id = sec.id;
            navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${id}`));
            break;
          }
        }
      }, 150));
    }
  });

  /* -------------------- Footer year -------------------- */
  safe(() => {
    const y = $('#year');
    if (y) y.textContent = new Date().getFullYear();
  });

  /* -------------------- Small form UX -------------------- */
  safe(() => {
    const form = $('#contactForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
      setTimeout(() => {
        const msg = create('div', { class: 'form-success reveal show', role: 'status' }, 'Thanks! We received your message. We will contact you soon.');
        form.prepend(msg);
        form.reset();
        if (btn) { btn.disabled = false; btn.removeAttribute('aria-busy'); }
        setTimeout(() => msg.remove(), 4500);
      }, 700);
    });
  });

  /* -------------------- Hero-------------------- */
  safe(() => {
    const hero = $('.hero');
    if (!hero) return;
    let raf = null;
    const onMove = (clientX, clientY) => {
      const r = hero.getBoundingClientRect();
      const x = ((clientX - r.left) / r.width) - 0.5;
      const y = ((clientY - r.top) / r.height) - 0.5;
      const tx = x * 6, ty = y * 4;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          hero.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
          raf = null;
        });
      }
    };
    on(hero, 'mousemove', (e) => onMove(e.clientX, e.clientY), { passive: true });
    on(hero, 'touchmove', (e) => { if (e.touches && e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    on(hero, 'mouseleave', () => hero.style.transform = '');
    on(hero, 'touchend', () => hero.style.transform = '');
  });

  /* -------------------- Menu Filter & Search & Modal-------------------- */
  safe(() => {
    const menuSection = $('#menu');
    if (!menuSection) return;

    // Build filter bar UI
    const actions = create('div', { class: 'menu-actions container-lg' });
    const filtersWrap = create('div', { class: 'menu-filter' });
    const searchWrap = create('div', { class: 'menu-search' });
    const searchInput = create('input', { type: 'search', placeholder: 'Search menu…', 'aria-label': 'Search menu' });
    searchWrap.appendChild(searchInput);
    actions.appendChild(filtersWrap);
    actions.appendChild(searchWrap);

    // insert actions right after section title
    const title = menuSection.querySelector('.section-title');
    if (title && title.parentNode) title.parentNode.insertBefore(actions, title.nextSibling);

    // Gather categories from the DOM
    const categories = [];
    const catNodes = Array.from(menuSection.querySelectorAll('.menu-category'));
    catNodes.forEach(cat => {
      const h3 = cat.querySelector('h3');
      if (h3) {
        const name = h3.textContent.trim();
        categories.push({ name, node: cat });
      }
    });

    // unique normalized name
    const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    //"All" filter
    const allBtn = create('button', { type: 'button', class: 'active' }, 'All');
    filtersWrap.appendChild(allBtn);

    categories.forEach(c => {
      const btn = create('button', { type: 'button', 'data-cat': normalize(c.name) }, c.name);
      filtersWrap.appendChild(btn);
      // mark node with normalized attribute for easier matching
      c.node.dataset.cat = normalize(c.name);
    });

    // Filter handler: show/hide categories
    const filterButtons = Array.from(filtersWrap.querySelectorAll('button'));
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat || 'all';
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        // clear search
        searchInput.value = '';
        // show/hide categories
        catNodes.forEach(node => {
          if (cat === 'all') {
            node.classList.remove('menu-hidden');
          } else {
            node.classList.toggle('menu-hidden', node.dataset.cat !== cat);
          }
        });
        // scroll to menu anchor to keep context
        setTimeout(() => { menuSection.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
      });
    });

    // Live search: filter items by title
    const allItems = Array.from(menuSection.querySelectorAll('.menu-item'));
    searchInput.addEventListener('input', throttle(() => {
      const q = searchInput.value.trim().toLowerCase();
      // clear filter buttons active
      filterButtons.forEach(b => b.classList.remove('active'));
      filterButtons[0].classList.add('active'); // All
      // clear category hides
      catNodes.forEach(n => n.classList.remove('menu-hidden'));
      if (!q) {
        allItems.forEach(it => it.classList.remove('menu-hidden'));
        return;
      }
      allItems.forEach(it => {
        const titleEl = it.querySelector('.info h4');
        const txt = titleEl ? titleEl.textContent.trim().toLowerCase() : '';
        const match = txt.includes(q);
        it.classList.toggle('menu-hidden', !match);
      });
      // Hide categories that have no visible items
      catNodes.forEach(node => {
        const visibleInCat = node.querySelectorAll('.menu-item:not(.menu-hidden)').length;
        node.classList.toggle('menu-hidden', visibleInCat === 0);
      });
    }, 220));

    // Modal: create and attach, lazy show on click
    const modal = create('div', { class: 'menu-modal', role: 'dialog', 'aria-hidden': 'true' });
    const modalClose = create('button', { class: 'modal-close', 'aria-label': 'Close' }, '✕');
    const modalCard = create('div', { class: 'card' });
    const modalImg = create('img', {});
    const modalBody = create('div', { class: 'modal-body' });
    modalCard.appendChild(modalImg);
    modalCard.appendChild(modalBody);
    modal.appendChild(modalCard);
    modal.appendChild(modalClose);
    document.body.appendChild(modal);

    // open modal with item content
    const openModal = (imgSrc, titleText, descText = '') => {
      modalImg.src = imgSrc || '';
      modalImg.alt = titleText || 'Item';
      modalBody.innerHTML = `<h3>${escapeHtml(titleText)}</h3><p style="color:var(--muted);margin-top:8px;">${escapeHtml(descText)}</p>`;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      // trap focus minimally
      modalClose.focus();
    };
    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.addEventListener('keyup', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

    // clicking a menu-item opens modal
    allItems.forEach(it => {
      it.addEventListener('click', () => {
        const img = it.querySelector('img');
        const title = it.querySelector('.info h4') ? it.querySelector('.info h4').textContent.trim() : '';
        const desc = it.querySelector('.info p') ? it.querySelector('.info p').textContent.trim() : '';
        openModal(img ? (img.src || img.getAttribute('data-src') || '') : '', title, desc);
      });
    });
  });

  /* -------------------- Bestseller carousel -------------------- */
  safe(() => {
    const car = document.querySelector('.bestseller-carousel');
    if (!car) return;
    const track = car.querySelector('.carousel-track');
    const viewport = car.querySelector('.carousel-viewport') || null;
    if (!viewport) {
      // wrap track in viewport if not already
      const wrap = document.createElement('div'); wrap.className = 'carousel-viewport';
      track.parentNode.replaceChild(wrap, track);
      wrap.appendChild(track);
    }
    let slides = Array.from(track.querySelectorAll('.b-item'));
    if (!slides.length) return;

    const prevBtn = car.querySelector('.prev') || car.querySelector('.carousel-btn.prev');
    const nextBtn = car.querySelector('.next') || car.querySelector('.carousel-btn.next');

    const GAP = parseFloat(getComputedStyle(track).gap || 14);
    const DURATION = 600;
    const AUTOPLAY_MS = 3800;
    let visible = 3;
    let index = 0;
    let autoplayId = null;
    let isDragging = false, startX = 0, deltaX = 0;

    const setVisible = () => {
      const w = car.clientWidth;
      if (w < 700) visible = 1;
      else if (w < 1000) visible = 2;
      else visible = 3;
    };
    const slideSize = () => {
      const rect = slides[0].getBoundingClientRect();
      return rect.width + GAP;
    };
    const maxStart = () => Math.max(0, slides.length - visible);

    const update = (animate = true) => {
      const s = slideSize();
      const tx = -index * s;
      track.style.transition = animate ? `transform ${DURATION}ms cubic-bezier(.2,.9,.2,1)` : 'none';
      track.style.transform = `translateX(${tx}px)`;
      slides.forEach((sli, i) => {
        const mid = index + Math.floor(visible / 2);
        sli.classList.toggle('is-active', i === mid);
      });
      if (!animate) void track.offsetWidth;
    };

    const clamp = (i) => {
      if (i < 0) return 0;
      const m = maxStart();
      if (i > m) return m;
      return i;
    };
    const next = () => { index = (index >= maxStart()) ? 0 : (index + 1); update(true); resetAuto(); };
    const prev = () => { index = (index <= 0) ? maxStart() : (index - 1); update(true); resetAuto(); };
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);

    // autoplay
    const startAuto = () => { stopAuto(); autoplayId = setInterval(() => next(), AUTOPLAY_MS); };
    const stopAuto = () => { if (autoplayId) { clearInterval(autoplayId); autoplayId = null; } };
    const resetAuto = () => { stopAuto(); startAuto(); };

    // pause on hover/focus
    car.addEventListener('mouseenter', stopAuto);
    car.addEventListener('mouseleave', startAuto);
    car.addEventListener('focusin', stopAuto);
    car.addEventListener('focusout', startAuto);

    // swipe / drag
    const onDown = (x) => { isDragging = true; startX = x; deltaX = 0; track.style.transition = 'none'; };
    const onMove = (x) => { if (!isDragging) return; deltaX = x - startX; track.style.transform = `translateX(${ -index * slideSize() + deltaX }px)`; };
    const onUp = () => {
      if (!isDragging) return; isDragging = false;
      const threshold = Math.min(100, slideSize() * 0.25);
      if (deltaX < -threshold) index = clamp(index + 1);
      else if (deltaX > threshold) index = clamp(index - 1);
      update(true); resetAuto();
    };

    track.addEventListener('touchstart', (e) => onDown(e.touches[0].clientX), { passive: true });
    track.addEventListener('touchmove', (e) => onMove(e.touches[0].clientX), { passive: true });
    track.addEventListener('touchend', onUp);
    track.addEventListener('mousedown', (e) => { e.preventDefault(); onDown(e.clientX); });
    window.addEventListener('mousemove', (e) => onMove(e.clientX));
    window.addEventListener('mouseup', onUp);

    // keyboard
    car.setAttribute('tabindex', '0');
    car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); });

    // resize
    let rT = null;
    window.addEventListener('resize', () => {
      clearTimeout(rT);
      rT = setTimeout(() => { setVisible(); index = clamp(index); update(false); }, 120);
    });

    // init
    slides = Array.from(track.querySelectorAll('.b-item'));
    setVisible();
    update(false);
    setTimeout(startAuto, 800);
  });

  /* -------------------- Helpers -------------------- */
  function throttle(fn, wait = 100) {
    let last = 0, t = null;
    return function (...args) {
      const now = Date.now();
      if (now - last >= wait) { last = now; fn.apply(this, args); }
      else { clearTimeout(t); t = setTimeout(() => { last = Date.now(); fn.apply(this, args); }, wait - (now - last)); }
    };
  }
  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

})();

/* ---------- Small additions: Testimonials fade + FAQ keyboard support ---------- */
(() => {
  'use strict';
  // Simple stagger reveal for testimonial cards
  try {
    const tGrid = document.querySelector('.testimonials-grid');
    if (tGrid) {
      const cards = Array.from(tGrid.children);
      cards.forEach((c, i) => {
        c.style.opacity = '0';
        c.style.transform = 'translateY(8px)';
        setTimeout(() => {
          c.style.transition = 'opacity 520ms cubic-bezier(.2,.9,.2,1), transform 520ms cubic-bezier(.2,.9,.2,1)';
          c.style.opacity = '1';
          c.style.transform = 'translateY(0)';
        }, 160 * i + 200);
      });
    }
  } catch (e) {
    console.warn('Testimonials init error:', e);
  }

  // Improve details/summary keyboard accessibility and smooth toggle
  try {
    const faqs = Array.from(document.querySelectorAll('.faq-item'));
    faqs.forEach((det) => {
      const summary = det.querySelector('summary') || det.querySelector('.faq-question');
      if (!summary) return;
      // Allow open/close via Enter / Space with proper prevention
      summary.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          det.open = !det.open;
        }
      });
      // Smooth open animation (use max-height trick)
      det.addEventListener('toggle', () => {
        if (det.open) {
          // expand
          const ans = det.querySelector('.faq-answer');
          if (ans) {
            ans.style.maxHeight = ans.scrollHeight + 'px';
            ans.style.transition = 'max-height 280ms cubic-bezier(.2,.9,.2,1)';
          }
        } else {
          const ans = det.querySelector('.faq-answer');
          if (ans) {
            ans.style.maxHeight = '0';
          }
        }
      });
      // initialize collapsed answers max-height=0 (except ones opened by default)
      const ans0 = det.querySelector('.faq-answer');
      if (ans0 && !det.open) ans0.style.maxHeight = '0';
    });
  } catch (e) {
    console.warn('FAQ init error:', e);
  }
})();
