/**
 * Crônicas do Aventureiro — interações do portfólio.
 * Sem bibliotecas externas. Compatível com páginas estáticas.
 */
(() => {
  'use strict';

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const prefersLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', () => {
    const welcome = $('#welcome');
    const portfolio = $('#portfolio');
    const enterButton = $('#enter-roll');
    const skipButton = $('#skip-intro');
    const entryDie = $('#entry-die');
    const entryResult = $('#entry-result');
    const heroTitle = $('#hero-title');

    if (!welcome || !portfolio || !enterButton || !skipButton) return;

    // O conteúdo permanece legível se o JavaScript estiver desativado.
    document.body.classList.add('intro-locked');
    portfolio.inert = true;
    portfolio.setAttribute('aria-hidden', 'true');

    let entered = false;
    let entryTicker = null;
    let entryTimer = null;
    let emberTimer = null;

    function openPortfolio({ focusHeading = true } = {}) {
      if (entered) return;
      entered = true;
      window.clearInterval(entryTicker);
      window.clearInterval(emberTimer);
      window.clearTimeout(entryTimer);

      welcome.classList.add('done');
      welcome.inert = true;
      welcome.setAttribute('aria-hidden', 'true');
      portfolio.classList.remove('portfolio-locked');
      portfolio.classList.add('portfolio-open');
      portfolio.inert = false;
      portfolio.setAttribute('aria-hidden', 'false');
      document.body.classList.remove('intro-locked');
      document.documentElement.classList.add('entered');

      // Foco lógico para leitores de tela e navegação por teclado.
      if (focusHeading && heroTitle) {
        window.setTimeout(() => heroTitle.focus({ preventScroll: true }), prefersLessMotion ? 0 : 280);
      }
    }

    function rollEntry() {
      if (entered || enterButton.disabled) return;
      enterButton.disabled = true;
      enterButton.classList.add('rolling');
      entryResult.textContent = 'O dado atravessa o destino...';

      const roll = Math.floor(Math.random() * 20) + 1;
      if (prefersLessMotion) {
        showEntryResult(roll);
      } else {
        let current = 1;
        entryTicker = window.setInterval(() => {
          current = (current % 20) + 1;
          entryDie.textContent = String(current);
        }, 65);
        entryTimer = window.setTimeout(() => {
          window.clearInterval(entryTicker);
          showEntryResult(roll);
        }, 950);
      }
    }

    function showEntryResult(value) {
      entryDie.textContent = String(value);
      enterButton.classList.remove('rolling');
      if (value === 20) {
        entryResult.textContent = '20 natural! Uma aventura lendária começa.';
        entryResult.classList.add('critical');
      } else if (value === 1) {
        entryResult.textContent = '1 natural! Até os heróis tropeçam. Sua jornada começa!';
      } else {
        entryResult.textContent = `Você tirou ${value}! O pergaminho foi revelado.`;
      }
      entryTimer = window.setTimeout(() => openPortfolio(), prefersLessMotion ? 350 : 1050);
    }

    enterButton.addEventListener('click', rollEntry);
    skipButton.addEventListener('click', () => openPortfolio());

    // A introdução funciona como um diálogo real no teclado.
    document.addEventListener('keydown', (event) => {
      if (entered) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        openPortfolio();
      } else if (event.key === 'Tab') {
        const first = enterButton.disabled ? skipButton : enterButton;
        const last = skipButton;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    // URLs com #âncora devem abrir diretamente no capítulo solicitado.
    const initialSection = window.location.hash.slice(1);
    if (initialSection && document.getElementById(initialSection)) {
      openPortfolio({ focusHeading: false });
      window.requestAnimationFrame(() => document.getElementById(initialSection)?.scrollIntoView());
    } else {
      enterButton.focus({ preventScroll: true });
    }

    // Menu responsivo: clique, Escape, clique externo e troca de tamanho.
    const menuButton = $('.menu-toggle');
    const navLinks = $('#nav-links');
    function closeMenu({ restoreFocus = false } = {}) {
      if (!menuButton || !navLinks) return;
      navLinks.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Abrir menu');
      $('span', menuButton).textContent = '☰';
      if (restoreFocus) menuButton.focus();
    }
    if (menuButton && navLinks) {
      menuButton.addEventListener('click', () => {
        const isOpen = !navLinks.classList.contains('open');
        navLinks.classList.toggle('open', isOpen);
        menuButton.setAttribute('aria-expanded', String(isOpen));
        menuButton.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
        $('span', menuButton).textContent = isOpen ? '✕' : '☰';
      });
      $$('#nav-links a').forEach((link) => link.addEventListener('click', () => closeMenu()));
      document.addEventListener('pointerdown', (event) => {
        if (!navLinks.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && navLinks.classList.contains('open')) {
          event.preventDefault();
          closeMenu({ restoreFocus: true });
        }
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth > 920) closeMenu();
      });
    }

    // Revelação de cards e barras; sem IO, a página segue utilizável.
    const reveals = $$('.reveal');
    const fillBars = (root) => $$('[data-width]', root).forEach((bar) => bar.classList.add('filled'));
    if (prefersLessMotion || !('IntersectionObserver' in window)) {
      reveals.forEach((element) => { element.classList.add('visible'); fillBars(element); });
    } else {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (!isIntersecting) return;
          target.classList.add('visible');
          fillBars(target);
          observer.unobserve(target);
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -25px 0px' });
      reveals.forEach((element) => revealObserver.observe(element));
    }

    // Indicação discreta do capítulo atual na navegação.
    if ('IntersectionObserver' in window) {
      const chapters = $$('main section[id]');
      const navObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ isIntersecting, target }) => {
          if (!isIntersecting) return;
          $$('#nav-links a').forEach((link) => {
            if (link.getAttribute('href') === `#${target.id}`) {
              link.setAttribute('aria-current', 'location');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      }, { rootMargin: '-28% 0px -60% 0px', threshold: 0 });
      chapters.forEach((chapter) => navObserver.observe(chapter));
    }

    // Teste de percepção da ficha.
    const diceButton = $('#roll-dice');
    const diceResult = $('#dice-result');
    if (diceButton && diceResult) {
      diceButton.addEventListener('click', () => {
        if (diceButton.disabled) return;
        diceButton.disabled = true;
        diceButton.classList.add('rolling');
        diceResult.textContent = 'Os dados estão rolando...';
        const n = Math.floor(Math.random() * 20) + 1;
        window.setTimeout(() => {
          const message = n === 20
            ? 'Acerto crítico! Uma oportunidade lendária foi revelada.'
            : n === 1
              ? 'Falha crítica! Respire, aprenda e tente outra vez.'
              : n >= 15
                ? 'Ótima percepção! Você encontrou um novo caminho.'
                : n >= 8
                  ? 'Teste bem-sucedido. A jornada continua.'
                  : 'O caminho está nebuloso. Ganhe XP e tente novamente.';
          $('.d20', diceButton).textContent = String(n);
          diceResult.textContent = `Resultado: ${n} — ${message}`;
          diceButton.classList.remove('rolling');
          diceButton.disabled = false;
        }, prefersLessMotion ? 0 : 720);
      });
    }

    // Filtro real dos projetos, incluindo descrição atualizada para leitores de tela.
    const filterButtons = $$('.quest-filters button');
    const questCards = $$('.quest-card');
    const questCount = $('#quest-count');
    filterButtons.forEach((button) => button.addEventListener('click', () => {
      filterButtons.forEach((other) => {
        const active = other === button;
        other.classList.toggle('active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      let shown = 0;
      questCards.forEach((card) => {
        const visible = button.dataset.filter === 'all' || card.dataset.category === button.dataset.filter;
        card.hidden = !visible;
        if (visible) shown++;
      });
      if (questCount) questCount.textContent = button.dataset.filter === 'all'
        ? `${shown} missões no registro`
        : `${shown} ${shown === 1 ? 'missão em exibição' : 'missões em exibição'}`;
    }));

    // Links de contato só são ativados quando foram preenchidos com URLs reais.
    const contactData = window.PORTFOLIO_CONTACTS || {};
    let configuredContacts = 0;
    $$('[data-contact]').forEach((placeholder) => {
      const type = placeholder.dataset.contact;
      const value = String(contactData[type] || '').trim();
      if (!value) return;

      let href = null;
      if (type === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        href = `mailto:${value}`;
      } else if (type === 'linkedin' || type === 'github') {
        try {
          const url = new URL(value);
          const host = url.hostname.toLowerCase();
          const parts = url.pathname.split('/').filter(Boolean);
          const correctHost = type === 'linkedin'
            ? ['linkedin.com', 'www.linkedin.com'].includes(host)
            : ['github.com', 'www.github.com'].includes(host);
          if (url.protocol === 'https:' && correctHost && parts.length > 0) href = url.href;
        } catch (_error) {
          // Valor inválido: mantém o texto "Em breve" em vez de um link quebrado.
        }
      }
      if (!href) return;

      const link = document.createElement('a');
      link.className = 'contact-link contact-active';
      link.href = href;
      if (type !== 'email') {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      while (placeholder.firstChild) {
        const node = placeholder.firstChild;
        if (node.nodeType === Node.ELEMENT_NODE && node.nodeName === 'SMALL') {
          placeholder.removeChild(node);
        } else {
          link.appendChild(node);
        }
      }
      placeholder.replaceWith(link);
      configuredContacts++;
    });
    const contactNote = $('#contact-note');
    if (configuredContacts === 3) {
      contactNote?.remove();
    } else if (configuredContacts > 0 && contactNote) {
      contactNote.textContent = 'Complete os contatos restantes em assets/js/config.js antes de publicar.';
    }

    const year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());

    // Partículas leves apenas durante a apresentação, respeitando movimento reduzido.
    const embers = $('.embers');
    if (embers && !prefersLessMotion && !entered) {
      emberTimer = window.setInterval(() => {
        if (document.hidden || entered) return;
        const ember = document.createElement('span');
        ember.className = 'ember';
        ember.style.left = `${Math.random() * 100}%`;
        ember.style.setProperty('--drift', `${Math.random() * 120 - 60}px`);
        ember.style.animationDuration = `${4 + Math.random() * 5}s`;
        embers.appendChild(ember);
        window.setTimeout(() => ember.remove(), 9000);
      }, 550);
    }
  });
})();
