/* Terra Core Technical Services — core UI interactions, validation & animations */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const qs = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Sticky header & back-to-top ---------- */
  const header = qs('.site-header');
  const toTop = qs('.to-top');
  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-visible', y > 420);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobile menu drawer & Services accordion ---------- */
  const menuBtn = qs('.menu-toggle');
  const mobileMenu = qs('#mobile-menu');
  const setSubOpen = (btn, open) => {
    const target = qs('#' + btn.getAttribute('aria-controls'));
    if (!target) return;
    btn.setAttribute('aria-expanded', String(open));
    target.classList.toggle('is-open', open);
  };
  const setMenuOpen = (open) => {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.hidden = !open;
    if (!open) {
      qsa('.mm-accordion-btn[aria-expanded="true"]', mobileMenu).forEach((b) => setSubOpen(b, false));
    }
  };
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setMenuOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    qsa('a[href]', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
    document.addEventListener('click', (e) => {
      if (!mobileMenu.hidden && header && !header.contains(e.target)) {
        setMenuOpen(false);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) {
        setMenuOpen(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 980 && !mobileMenu.hidden) setMenuOpen(false);
    });
  }

  qsa('.mm-accordion-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = btn.getAttribute('aria-expanded') !== 'true';
      setSubOpen(btn, open);
    });
  });

  /* ---------- Desktop services dropdown (hover + click + keyboard + viewport clamp) ---------- */
  qsa('.has-dropdown').forEach((item) => {
    const btn = qs('.dropdown-toggle', item);
    const dd = qs('.dropdown', item);
    if (!btn || !dd) return;
    const clampDropdown = () => {
      dd.style.marginLeft = '0px';
      const rect = dd.getBoundingClientRect();
      const pad = 12;
      if (rect.left < pad) dd.style.marginLeft = (pad - rect.left) + 'px';
      else if (rect.right > window.innerWidth - pad) dd.style.marginLeft = (window.innerWidth - pad - rect.right) + 'px';
    };
    const setOpen = (open) => {
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) clampDropdown();
    };
    item.addEventListener('mouseenter', () => {
      if (window.innerWidth > 980) clampDropdown();
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!item.classList.contains('is-open'));
    });
    qsa('a', dd).forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });
    document.addEventListener('click', (e) => {
      if (!item.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && item.classList.contains('is-open')) {
        setOpen(false);
        btn.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 980 && item.classList.contains('is-open')) setOpen(false);
    });
  });

  /* ---------- Scroll reveal ---------- */
  const revealEls = qsa('[data-reveal]');
  if (revealEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const ro = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              ro.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      );
      revealEls.forEach((el) => ro.observe(el));
    }
  }

  /* ---------- Animated counters ---------- */
  const counters = qsa('[data-count]');
  const animateCounter = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target)) return;
    if (reducedMotion) {
      el.textContent = target + suffix;
      return;
    }
    const duration = 1200;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(tick);
  };
  if (counters.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
    } else {
      const co = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              co.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach((el) => co.observe(el));
    }
  }

  /* ---------- Services jump-bar active spy ---------- */
  const jumpLinks = qsa('.jump-list a[href^="#"]');
  if (jumpLinks.length && 'IntersectionObserver' in window) {
    const map = new Map();
    jumpLinks.forEach((a) => {
      const sec = qs(a.getAttribute('href'));
      if (sec) map.set(sec, a);
    });
    const setActive = (activeLink) => {
      jumpLinks.forEach((a) => a.classList.toggle('is-active', a === activeLink));
    };
    const so = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const link = map.get(entry.target);
            if (link) setActive(link);
          }
        });
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    map.forEach((_, sec) => so.observe(sec));
  }

  /* ---------- Accordions ---------- */
  qsa('.acc-btn').forEach((btn) => {
    const item = btn.closest('.acc-item');
    if (!item) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      item.classList.toggle('is-open', open);
    });
  });

  /* ---------- Interactive Lightbox ---------- */
  const lb = qs('#lightbox');
  if (lb) {
    const lbImg = qs('img', lb);
    const lbCap = qs('figcaption', lb);
    const lbClose = qs('.lb-close', lb);
    const lbPrev = qs('.lb-prev', lb);
    const lbNext = qs('.lb-next', lb);
    let items = [];
    let index = 0;
    let lastFocus = null;
    let touchX = 0;

    const show = (i) => {
      if (!items.length) return;
      index = (i + items.length) % items.length;
      const el = items[index];
      const src = el.dataset.lbSrc || qs('img', el)?.src || '';
      const title = el.dataset.lbTitle || '';
      const caption = el.dataset.lbCaption || '';
      lbImg.src = src;
      lbImg.alt = title || qs('img', el)?.alt || '';
      lbCap.innerHTML = '';
      if (title) {
        const strong = document.createElement('strong');
        strong.textContent = title;
        lbCap.appendChild(strong);
      }
      if (caption) {
        const span = document.createElement('span');
        span.textContent = caption;
        lbCap.appendChild(span);
      }
      const multi = items.length > 1;
      lbPrev.hidden = !multi;
      lbNext.hidden = !multi;
    };

    const open = (group, startIdx, trigger) => {
      items = group;
      lastFocus = trigger;
      show(startIdx);
      lb.hidden = false;
      requestAnimationFrame(() => lb.classList.add('is-open'));
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    };

    const close = () => {
      lb.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(() => {
        lb.hidden = true;
        lbImg.removeAttribute('src');
        if (lastFocus) lastFocus.focus();
      }, reducedMotion ? 0 : 240);
    };

    qsa('[data-lightbox-group]').forEach((container) => {
      const triggers = qsa('[data-lb-src]', container);
      triggers.forEach((btn, idx) => {
        btn.addEventListener('click', () => open(triggers, idx, btn));
      });
    });

    lbClose.addEventListener('click', close);
    lbPrev.addEventListener('click', () => show(index - 1));
    lbNext.addEventListener('click', () => show(index + 1));
    lb.addEventListener('click', (e) => {
      if (e.target === lb) close();
    });
    lb.addEventListener('touchstart', (e) => {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 45) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(index - 1);
      else if (e.key === 'ArrowRight') show(index + 1);
    });
  }

  /* ---------- Pre-fill service from URL (?service=...) ---------- */
  const params = new URLSearchParams(window.location.search);
  const presetService = params.get('service');
  if (presetService) {
    qsa('select[name="service"]').forEach((sel) => {
      const match = Array.from(sel.options).find(
        (opt) => opt.text.trim().toLowerCase() === presetService.trim().toLowerCase()
      );
      if (match) sel.value = match.value || match.text;
    });
  }

  /* ---------- Contact form validation & submission ---------- */
  const validateField = (input) => {
    const field = input.closest('.field');
    if (!field) return true;
    const err = qs('.field-error', field);
    const val = input.value.trim();
    let msg = '';

    if (input.name === 'name') {
      if (!val) msg = 'Please enter your full name.';
      else if (val.length < 2) msg = 'Name must be at least 2 characters.';
    } else if (input.name === 'phone') {
      const digits = val.replace(/\D/g, '');
      if (input.required && !val) msg = 'Please enter your phone or WhatsApp number.';
      else if (val && digits.length < 7) msg = 'Please enter a valid phone number.';
    } else if (input.name === 'email') {
      if (val && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) msg = 'Please enter a valid email address.';
    } else if (input.name === 'message') {
      if (!val) msg = 'Please describe your enquiry or project scope.';
      else if (val.length < 10) msg = 'Please include a few more details (at least 10 characters).';
    }

    field.classList.toggle('is-invalid', Boolean(msg));
    field.classList.toggle('is-valid', !msg && val.length > 0);
    if (err) err.textContent = msg;
    return !msg;
  };

  qsa('.enquiry-form').forEach((form) => {
    const inputs = qsa('input:not([type="hidden"]), select, textarea', form).filter(
      (el) => !el.closest('.hp')
    );
    const status = qs('.form-status', form);
    const submitBtn = qs('button[type="submit"]', form);

    inputs.forEach((input) => {
      input.addEventListener('blur', () => validateField(input));
      input.addEventListener('input', () => {
        if (input.closest('.field')?.classList.contains('is-invalid')) validateField(input);
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let firstBad = null;
      inputs.forEach((input) => {
        if (!validateField(input) && !firstBad) firstBad = input;
      });
      if (firstBad) {
        firstBad.focus();
        if (status) {
          status.className = 'form-status is-error';
          status.textContent = 'Please review the highlighted fields before sending.';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
      }
      if (status) {
        status.className = 'form-status';
        status.textContent = '';
      }

      const fd = new FormData(form);
      const body = new URLSearchParams();
      fd.forEach((v, k) => body.append(k, String(v)));

      try {
        const res = await fetch(form.getAttribute('action') || 'contact.php', {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
          },
          body: body.toString()
        });
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) throw new Error('NON_JSON');
        const data = await res.json();
        if (res.ok && data.ok) {
          if (status) {
            status.className = 'form-status is-success';
            status.textContent = 'Thank you — your enquiry has been sent. Redirecting...';
          }
          form.reset();
          inputs.forEach((el) => el.closest('.field')?.classList.remove('is-valid', 'is-invalid'));
          setTimeout(() => {
            window.location.href = data.redirect || 'thank-you.html';
          }, 600);
        } else {
          throw new Error(data.error || data.message || 'Unable to send your enquiry right now.');
        }
      } catch (err) {
        const cfg = window.TC_CONFIG || {};
        const summary = [
          'Hi ' + (cfg.brand || 'Terra Core') + ', new enquiry:',
          'Name: ' + (fd.get('name') || ''),
          'Phone: ' + (fd.get('phone') || ''),
          fd.get('email') ? 'Email: ' + fd.get('email') : '',
          fd.get('service') ? 'Service: ' + fd.get('service') : '',
          fd.get('location') ? 'Location: ' + fd.get('location') : '',
          'Details: ' + (fd.get('message') || '')
        ].filter(Boolean).join('\n');
        const waHref = (cfg.waBase || 'https://wa.me/971508992302') + '?text=' + encodeURIComponent(summary);

        if (status) {
          status.className = 'form-status is-error';
          status.innerHTML = '';
          const p = document.createElement('span');
          p.textContent =
            err.message === 'NON_JSON'
              ? 'Form delivery requires the live PHP server. You can send your filled enquiry directly via '
              : err.message + ' You can also send your enquiry immediately via ';
          const a = document.createElement('a');
          a.href = waHref;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = 'WhatsApp';
          a.style.textDecoration = 'underline';
          a.style.fontWeight = '700';
          status.append(p, a, document.createTextNode('.'));
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
        }
      }
    });
  });

  /* ---------- Subtle page transitions for internal links ---------- */
  if (!reducedMotion) {
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      let url;
      try { url = new URL(href, window.location.href); } catch { return; }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(() => { window.location.href = url.href; }, 160);
    });
    window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
  }
})();
