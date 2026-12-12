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
      lightboxImg.src = '';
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
  const mountedDemos = new Set();

  const mountDemo = (key) => {
    if (mountedDemos.has(key) || !window.PortfolioDemos) return;
    if (key === 'reflow' && typeof window.PortfolioDemos.mountReflowSim === 'function') {
      const target = document.getElementById('demo-reflow');
      if (target) {
        window.PortfolioDemos.mountReflowSim(target);
        mountedDemos.add(key);
      }
    } else if (key === 'iot' && typeof window.PortfolioDemos.mountIotTelemetry === 'function') {
      const target = document.getElementById('demo-iot');
      if (target) {
        window.PortfolioDemos.mountIotTelemetry(target);
        mountedDemos.add(key);
      }
    } else if (key === 'github' && typeof window.PortfolioDemos.mountGithubViz === 'function') {
      const target = document.getElementById('demo-github');
      if (target) {
        window.PortfolioDemos.mountGithubViz(target);
        mountedDemos.add(key);
      }
    } else if (key === 'tgw1' && typeof window.PortfolioDemos.mountRustTgw1 === 'function') {
      const target = document.getElementById('demo-tgw1');
      if (target) {
        window.PortfolioDemos.mountRustTgw1(target);
        mountedDemos.add(key);
      }
    } else if (key === 'ota' && typeof window.PortfolioDemos.mountTgwControlOta === 'function') {
      const target = document.getElementById('demo-ota');
      if (target) {
        window.PortfolioDemos.mountTgwControlOta(target);
        mountedDemos.add(key);
      }
    } else if (key === 'chardev' && typeof window.PortfolioDemos.mountTgwChardev === 'function') {
      const target = document.getElementById('demo-chardev');
      if (target) {
        window.PortfolioDemos.mountTgwChardev(target);
        mountedDemos.add(key);
      }
    } else if (key === 'rtengine' && typeof window.PortfolioDemos.mountTgwRtEngine === 'function') {
      const target = document.getElementById('demo-rtengine');
      if (target) {
        window.PortfolioDemos.mountTgwRtEngine(target);
        mountedDemos.add(key);
      }
    } else if (key === 'pysdk' && typeof window.PortfolioDemos.mountTgwPySdk === 'function') {
      const target = document.getElementById('demo-pysdk');
      if (target) {
        window.PortfolioDemos.mountTgwPySdk(target);
        mountedDemos.add(key);
      }
    }
  };

  const activateLabTab = (key) => {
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
    activateLabTab(['reflow', 'iot', 'github', 'tgw1', 'ota', 'chardev', 'rtengine', 'pysdk'].includes(initialLab) ? initialLab : 'reflow');

    // Deep-link buttons on project cards that jump straight to a specific lab demo
    document.querySelectorAll('[data-launch-lab]').forEach((link) => {
      link.addEventListener('click', () => {
        const key = link.dataset.launchLab;
        if (key) activateLabTab(key);
      });
    });
  }
})();
