/* ============================================================
   Ewerton Vasconcelos Lopes — Portfolio Interactions
   ============================================================ */

(() => {
  /* ----- Keyboard-only focus rings ----- */
  const handleFirstTab = (e) => {
    if (e.key === 'Tab') {
      document.body.classList.add('user-is-tabbing');
      window.removeEventListener('keydown', handleFirstTab);
      window.addEventListener('mousedown', handleMouseDownOnce);
    }
  };

  const handleMouseDownOnce = () => {
    document.body.classList.remove('user-is-tabbing');
    window.removeEventListener('mousedown', handleMouseDownOnce);
    window.addEventListener('keydown', handleFirstTab);
  };

  window.addEventListener('keydown', handleFirstTab);

  /* ----- Dynamic Year ----- */
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* ----- Theme Toggle (Dark / Light) ----- */
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('portfolio-theme');

  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }

  const syncThemeLabel = () => {
    if (!themeToggle) return;
    const isDark = root.getAttribute('data-theme') !== 'light';
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Switch to light theme' : 'Switch to dark theme'
    );
  };

  syncThemeLabel();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      localStorage.setItem('portfolio-theme', next);
      syncThemeLabel();
    });
  }

  /* ----- Mobile Navigation Drawer ----- */
  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    const setMenuOpen = (open) => {
      navToggle.setAttribute('aria-expanded', String(open));
      primaryNav.classList.toggle('is-open', open);
    };

    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    });
  }

  /* ----- Back to Top Button ----- */
  const backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    const onScroll = () => {
      backToTop.classList.toggle('is-visible', window.scrollY > 520);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ----- Scroll Reveal (progressive enhancement + hash-jump safe) ----- */
  const revealItems = document.querySelectorAll('.reveal');
  const revealVisibleNow = () => {
    const vh = window.innerHeight || 900;
    revealItems.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh + 120 && r.bottom > -120) {
        el.classList.add('is-revealed');
      }
    });
  };

  if ('IntersectionObserver' in window && revealItems.length) {
    document.documentElement.classList.add('js-reveal');
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
    revealVisibleNow();
    window.addEventListener('hashchange', () => setTimeout(revealVisibleNow, 50));
    window.addEventListener('scroll', revealVisibleNow, { passive: true });
    setTimeout(revealVisibleNow, 300);
  } else {
    revealItems.forEach((el) => el.classList.add('is-revealed'));
  }

  /* ----- Active Nav Link Highlight ----- */
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav__link');

  if ('IntersectionObserver' in window && sections.length && navLinks.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ----- Project Category Filter ----- */
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.filter;

      filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));

      projectCards.forEach((card) => {
        const categories = (card.dataset.categories || '').split(/\s+/);
        const match = selected === 'all' || categories.includes(selected);
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  /* ----- Copy Email to Clipboard ----- */
  const copyBtn = document.getElementById('copy-email');
  const copyLabel = document.getElementById('copy-email-label');
  const copyStatus = document.getElementById('copy-status');

  if (copyBtn && copyLabel) {
    let resetTimer = null;

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || '';
      try {
        await navigator.clipboard.writeText(email);
        copyLabel.textContent = 'Copied!';
        if (copyStatus) copyStatus.textContent = 'Email address copied to clipboard.';
      } catch {
        const temp = document.createElement('textarea');
        temp.value = email;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        copyLabel.textContent = 'Copied!';
        if (copyStatus) copyStatus.textContent = 'Email address copied to clipboard.';
      }

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        copyLabel.textContent = 'Copy Email';
      }, 2200);
    });
  }

  /* ----- Image Lightbox Modal ----- */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  /* ----- Lab: simple view by default, full dashboard on demand ----- */
  document.querySelectorAll('[data-lab-full]').forEach((btn) => {
    const panel = btn.closest('.lab-panel');
    if (!panel) return;
    btn.addEventListener('click', () => {
      const full = panel.classList.toggle('is-full');
      btn.setAttribute('aria-pressed', String(full));
      btn.textContent = full ? 'Show simple view' : 'Show full dashboard';
      // Canvas-based demos measure their size on resize.
      window.dispatchEvent(new Event('resize'));
    });
  });

  /* ----- 3D render: swap the still image for the assembly animation on demand ----- */
  document.querySelectorAll('[data-render-play]').forEach((btn) => {
    const img = btn.closest('.render-stage')?.querySelector('img[data-anim]');
    const label = btn.querySelector('[data-render-label]');
    const icon = btn.querySelector('[aria-hidden="true"]');
    if (!img) return;
    btn.addEventListener('click', () => {
      const playing = btn.getAttribute('aria-pressed') === 'true';
      img.src = playing ? img.dataset.still : img.dataset.anim;
      btn.setAttribute('aria-pressed', String(!playing));
      if (label) label.textContent = playing ? 'Play assembly animation' : 'Show still image';
      if (icon) icon.textContent = playing ? '\u25B6' : '\u25A0';
    });
  });

  if (lightbox && lightboxImg && lightboxCaption) {
    let lastFocused = null;

    const openLightbox = (src, caption, alt) => {
      lastFocused = document.activeElement;
      lightboxImg.src = src;
      lightboxImg.alt = alt || caption || '';
      lightboxCaption.textContent = caption || '';
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      const closeBtn = lightbox.querySelector('.lightbox__close');
      if (closeBtn) closeBtn.focus();
    };

    const closeLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.style.overflow = '';
      lightboxImg.removeAttribute('src');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    };

    document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const img = trigger.querySelector('img');
        openLightbox(
          trigger.dataset.lightbox,
          trigger.dataset.caption,
          img ? img.alt : ''
        );
      });
    });

    lightbox.querySelectorAll('[data-close-lightbox]').forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  /* ----- Interactive Engineering Lab Tabs & Demo Mounting ----- */
  const labTabs = document.querySelectorAll('[data-lab-tab]');
  const labPanels = document.querySelectorAll('[data-lab-panel]');
  const labShell = document.querySelector('.lab-shell');
  const mountedDemos = new Set();

  const DEMO_MOUNTS = {
    reflow: { targetId: 'demo-reflow', fnName: 'mountReflowSim' },
    iot: { targetId: 'demo-iot', fnName: 'mountIotTelemetry' },
    github: { targetId: 'demo-github', fnName: 'mountGithubViz' },
    tgw1: { targetId: 'demo-tgw1', fnName: 'mountRustTgw1' },
    ota: { targetId: 'demo-ota', fnName: 'mountTgwControlOta' },
    chardev: { targetId: 'demo-chardev', fnName: 'mountTgwChardev' },
    rtengine: { targetId: 'demo-rtengine', fnName: 'mountTgwRtEngine' },
    pysdk: { targetId: 'demo-pysdk', fnName: 'mountTgwPySdk' }
  };

  const renderDemoError = (target, key, message) => {
    if (!target) return;
    target.innerHTML = '';
    const box = document.createElement('div');
    box.style.cssText = 'padding:16px;border-radius:10px;border:1px solid rgba(248,113,113,0.45);background:rgba(248,113,113,0.08);font-family:var(--font-mono,monospace);font-size:0.82rem;color:var(--text-primary,#f1f5f9);';
    box.textContent = `Unable to initialize "${key}" lab demo: ${message}. Try hard-refreshing the page.`;
    target.appendChild(box);
  };

  const mountDemo = (key) => {
    if (mountedDemos.has(key)) return;
    const spec = DEMO_MOUNTS[key];
    if (!spec) return;
    const target = document.getElementById(spec.targetId);
    if (!target) return;

    const demos = window.PortfolioDemos;
    const mountFn = demos && demos[spec.fnName];
    if (typeof mountFn !== 'function') {
      const msg = `window.PortfolioDemos.${spec.fnName} is unavailable`;
      console.error('[Lab]', msg);
      renderDemoError(target, key, msg);
      return;
    }

    try {
      mountFn(target);
      mountedDemos.add(key);
    } catch (err) {
      console.error(`[Lab] Failed mounting "${key}":`, err);
      renderDemoError(target, key, err && err.message ? err.message : String(err));
    }
  };

  const activateLabTab = (key) => {
    if (labShell) {
      labShell.classList.add('is-revealed');
    }

    labTabs.forEach((tab) => {
      const active = tab.dataset.labTab === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    labPanels.forEach((panel) => {
      const active = panel.dataset.labPanel === key;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });

    mountDemo(key);
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  };

  if (labTabs.length) {
    labTabs.forEach((tab) => {
      tab.addEventListener('click', () => activateLabTab(tab.dataset.labTab));
    });

    // Mount the default active tab (or URL ?lab=reflow|iot|github|tgw1|ota|chardev|rtengine|pysdk)
    const params = new URLSearchParams(window.location.search);
    const initialLab = params.get('lab');
    const validLabs = Object.keys(DEMO_MOUNTS);
    activateLabTab(validLabs.includes(initialLab) ? initialLab : 'reflow');

    // Deep-link buttons on project cards that jump straight to a specific lab demo
    document.querySelectorAll('[data-launch-lab]').forEach((link) => {
      link.addEventListener('click', () => {
        const key = link.dataset.launchLab;
        if (key) activateLabTab(key);
      });
    });
  }
})();
