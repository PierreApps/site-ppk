/* ===========================
   PPK – Script Principal
   =========================== */

document.addEventListener('DOMContentLoaded', function () {

  // ===========================
  // NAVIGATION MOBILE
  // ===========================
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobile-nav');

  hamburger.addEventListener('click', function () {
    mobileNav.classList.toggle('open');
    const spans = hamburger.querySelectorAll('span');
    if (mobileNav.classList.contains('open')) {
      spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
      spans[1].style.opacity = '0';
      spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
      spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    }
  });

  // ===========================
  // HEADER SCROLL
  // ===========================
  const header = document.getElementById('header');
  window.addEventListener('scroll', function () {
    header.classList.toggle('scrolled', window.scrollY > 20);
  });

  // ===========================
  // NAVIGATION ENTRE PAGES
  // ===========================
  function navigateTo(page) {
    // Masquer toutes les pages
    document.querySelectorAll('.page-section').forEach(p => {
      p.classList.remove('active');
      p.style.display = 'none';
    });

    // Afficher la page cible
    const target = document.getElementById('page-' + page);
    if (target) {
      target.classList.add('active');
      target.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Mise à jour nav active
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === page);
    });

    // Fermer mobile nav
    mobileNav.classList.remove('open');
    const spans = hamburger.querySelectorAll('span');
    spans.forEach(s => { s.style.transform = ''; s.style.opacity = ''; });

    // Re-trigger animations
    setTimeout(triggerFadeIns, 100);
  }

  // Attacher événements nav
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      navigateTo(this.dataset.nav);
    });
  });

  // Page initiale
  document.querySelectorAll('.page-section').forEach(p => {
    if (!p.classList.contains('active')) p.style.display = 'none';
  });
  document.getElementById('page-accueil').style.display = 'block';

  // ===========================
  // SCROLL INTERNE (boutons discover)
  // ===========================
  document.querySelectorAll('[data-scroll]').forEach(el => {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.getElementById(this.dataset.scroll);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  // ===========================
  // ANIMATIONS FADE-IN
  // ===========================
  function triggerFadeIns() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, { threshold: 0.12 });

    document.querySelectorAll('.fade-in:not(.visible)').forEach(el => {
      observer.observe(el);
    });
  }
  triggerFadeIns();

  // ===========================
  // FORMULAIRE CONTACT (Formspree)
  // ===========================
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = this.querySelector('[type="submit"]');
      const originalText = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Envoi en cours…';
      btn.disabled = true;

      try {
        const response = await fetch(this.action, {
          method: 'POST',
          body: new FormData(this),
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          // Succès : afficher le message de confirmation
          this.style.display = 'none';
          document.getElementById('form-success').style.display = 'block';
        } else {
          // Erreur serveur
          btn.innerHTML = originalText;
          btn.disabled = false;
          alert('Une erreur est survenue. Veuillez réessayer ou contacter Pierre.kine@proton.me directement.');
        }
      } catch (err) {
        // Erreur réseau
        btn.innerHTML = originalText;
        btn.disabled = false;
        alert('Problème de connexion. Veuillez réessayer ou contacter Pierre.kine@proton.me directement.');
      }
    });
  }


  // ===========================
  // MOTION LÉGER (désactivé si « réduire les animations »)
  // ===========================
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Barre de progression de lecture
  const progress = document.querySelector('.scroll-progress');
  if (progress) {
    const majProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(3) : 0);
    };
    window.addEventListener('scroll', majProgress, { passive: true });
    majProgress();
  }

  // Compteurs animés (80 %, 22 millions)
  const compteurs = document.querySelectorAll('.count[data-count]');
  if (!reduceMotion && compteurs.length) {
    const obsCount = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target; obsCount.unobserve(el);
        const cible = parseInt(el.dataset.count, 10); const debut = performance.now(); const duree = 1400;
        const pas = (t) => {
          const k = Math.min((t - debut) / duree, 1); const e = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(cible * e);
          if (k < 1) requestAnimationFrame(pas);
        };
        el.textContent = '0'; requestAnimationFrame(pas);
      });
    }, { threshold: 0.6 });
    compteurs.forEach(el => obsCount.observe(el));
  }

  // Halo lumineux qui suit la souris sur les cartes
  if (!reduceMotion) {
    document.querySelectorAll('.offre-card').forEach(card => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }
});
