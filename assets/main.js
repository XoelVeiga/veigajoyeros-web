(() => {
  const doc = document;
  const body = doc.body;

  doc.documentElement.classList.add('js');

  /* Header state */
  const header = doc.querySelector('[data-header]');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Mobile menu */
  const menuToggle = doc.querySelector('[data-menu-toggle]');
  const mobileMenu = doc.querySelector('[data-mobile-menu]');
  const menuClose = doc.querySelector('[data-menu-close]');

  if (menuToggle && mobileMenu) {
    const lastFocused = { el: null };

    const openMenu = () => {
      lastFocused.el = doc.activeElement;
      mobileMenu.classList.add('is-open');
      mobileMenu.setAttribute('aria-hidden', 'false');
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Cerrar menú');
      body.classList.add('menu-open');
      const firstLink = mobileMenu.querySelector('a, button');
      if (firstLink) firstLink.focus({ preventScroll: true });
    };

    const closeMenu = ({ restoreFocus = true } = {}) => {
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('aria-hidden', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Abrir menú');
      body.classList.remove('menu-open');
      if (restoreFocus && lastFocused.el) lastFocused.el.focus({ preventScroll: true });
    };

    menuToggle.addEventListener('click', () => {
      if (mobileMenu.classList.contains('is-open')) closeMenu();
      else openMenu();
    });

    if (menuClose) menuClose.addEventListener('click', () => closeMenu());

    mobileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeMenu({ restoreFocus: false });
    });

    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu();
      }

      if (event.key === 'Tab' && mobileMenu.classList.contains('is-open')) {
        const focusables = mobileMenu.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && doc.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && mobileMenu.classList.contains('is-open')) {
        closeMenu({ restoreFocus: false });
      }
    });
  }

  /* Catalog filters */
  const filterButtons = Array.from(doc.querySelectorAll('[data-filter]'));
  const productGrid = doc.querySelector('[data-product-grid]');
  const catalogCount = doc.querySelector('[data-catalog-count]');
  const emptyState = doc.querySelector('[data-catalog-empty]');

  if (filterButtons.length && productGrid) {
    const cards = Array.from(productGrid.querySelectorAll('[data-category]'));

    const setCount = (visible) => {
      if (!catalogCount) return;
      catalogCount.textContent = `${visible} ${visible === 1 ? 'pieza' : 'piezas'}`;
    };

    const applyFilter = (value, { scroll = false, updateUrl = true } = {}) => {
      filterButtons.forEach((button) => {
        const active = button.dataset.filter === value;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });

      let visible = 0;
      cards.forEach((card) => {
        const show = value === 'todos' || card.dataset.category === value;
        card.hidden = !show;
        if (show) {
          visible += 1;
          card.style.animation = 'none';
          // Force reflow so the entry animation replays after filtering.
          void card.offsetWidth;
          card.style.animation = '';
        }
      });

      if (emptyState) emptyState.hidden = visible > 0;
      setCount(visible);

      if (updateUrl) {
        const url = new URL(window.location.href);
        if (value === 'todos') url.searchParams.delete('categoria');
        else url.searchParams.set('categoria', value);
        history.replaceState({}, '', url);
      }

      if (scroll) {
        const offset = productGrid.getBoundingClientRect().top + window.scrollY - 110;
        window.scrollTo({ top: offset, behavior: 'smooth' });
      }
    };

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => {
        applyFilter(button.dataset.filter, { scroll: true });
      });
    });

    const initial = new URL(window.location.href).searchParams.get('categoria');
    const valid = filterButtons.some((button) => button.dataset.filter === initial);
    applyFilter(valid ? initial : 'todos', { updateUrl: false });
  }

  /* Lightbox */
  const lightbox = doc.querySelector('[data-lightbox]');
  if (lightbox) {
    const image = lightbox.querySelector('[data-lightbox-image]');
    const title = lightbox.querySelector('[data-lightbox-title]');
    const category = lightbox.querySelector('[data-lightbox-category]');
    const closeButton = lightbox.querySelector('[data-lightbox-close]');
    const triggers = Array.from(doc.querySelectorAll('[data-lightbox-trigger]'));
    let opener = null;

    const openLightbox = (trigger) => {
      opener = trigger;
      image.src = trigger.dataset.image;
      image.alt = trigger.dataset.title || '';
      title.textContent = trigger.dataset.title || '';
      category.textContent = trigger.dataset.category || '';
      lightbox.showModal();
      body.classList.add('lightbox-open');
      if (closeButton) closeButton.focus({ preventScroll: true });
    };

    const closeLightbox = () => {
      if (lightbox.open) lightbox.close();
    };

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', () => openLightbox(trigger));
    });

    if (closeButton) closeButton.addEventListener('click', closeLightbox);

    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) closeLightbox();
    });

    lightbox.addEventListener('close', () => {
      body.classList.remove('lightbox-open');
      image.removeAttribute('src');
      if (opener) opener.focus({ preventScroll: true });
    });
  }

  /* Contextual note for visits coming from the catalogue or a service */
  const contactContext = doc.querySelector('[data-contact-context]');
  if (contactContext) {
    const params = new URLSearchParams(window.location.search);
    const piece = params.get('pieza');
    const motivo = params.get('motivo');
    const reasons = {
      diseno: 'un diseño a medida',
      reparacion: 'una reparación o ajuste',
      relojeria: 'relojería',
    };

    let message = '';
    if (piece) {
      message = `Has consultado por «${piece}». Pregunta por esta pieza en la tienda o llámanos y te contamos disponibilidad, materiales y precio.`;
    } else if (motivo && reasons[motivo]) {
      message = `Quieres hablar de ${reasons[motivo]}. Te esperamos en la tienda o podemos atenderte por teléfono.`;
    }

    if (message) {
      contactContext.textContent = message;
      contactContext.hidden = false;
    }
  }

  /* Reveal on scroll */
  const reveals = Array.from(doc.querySelectorAll('.reveal'));
  if (reveals.length) {
    if (!('IntersectionObserver' in window)) {
      reveals.forEach((element) => element.classList.add('is-visible'));
    } else {
      const observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -12% 0px', threshold: 0.1 },
      );

      reveals.forEach((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          element.classList.add('is-visible');
        } else {
          observer.observe(element);
        }
      });
    }
  }
})();
