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
  const NOMS = { accueil: 'Accueil', prevention: 'Prévention en entreprise', actualites: 'Actualités', contact: 'Échanger sur votre situation', mentions: 'Mentions légales', confidentialite: 'Confidentialité', cookies: 'Cookies' };
  let pageCourante = 'accueil';

  // Passe par la transition animée (mouvement.js) et note la page dans l'adresse,
  // pour que le bouton « retour » du téléphone fonctionne
  function allerA(page, depuisHistorique) {
    if (!NOMS[page]) page = 'accueil';
    if (!depuisHistorique && page !== pageCourante) history.pushState(null, '', '#' + page);
    if (page === pageCourante) { window.scrollTo({ top: 0, behavior: 'smooth' }); fermeMenu(); return; }
    const change = () => navigateTo(page);
    if (window.PPKTransition) window.PPKTransition(NOMS[page], change); else change();
  }
  window.addEventListener('popstate', () => allerA(location.hash.slice(1) || 'accueil', true));

  function fermeMenu() {
    mobileNav.classList.remove('open');
    hamburger.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
  }

  function navigateTo(page) {
    pageCourante = page;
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
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Mise à jour nav active
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === page);
    });

    // Fermer mobile nav
    fermeMenu();
    document.dispatchEvent(new Event('ppk:page'));

    // Re-trigger animations
    setTimeout(triggerFadeIns, 100);
  }

  // Attacher événements nav
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      allerA(this.dataset.nav);
    });
  });

  // Page initiale
  document.querySelectorAll('.page-section').forEach(p => {
    if (!p.classList.contains('active')) p.style.display = 'none';
  });
  document.getElementById('page-accueil').style.display = 'block';
  if (NOMS[location.hash.slice(1)] && location.hash !== '#accueil') navigateTo(location.hash.slice(1));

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
          const dec = parseInt(el.dataset.decimales || '0', 10);
          el.textContent = k < 1 ? (cible * e).toFixed(dec).replace('.', ',') : String(cible);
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

  // ===========================
  // MOTION POUSSÉ
  // ===========================
  // Titres révélés mot à mot
  const titres = document.querySelectorAll('.anime-mots, .section-title, .pierre-name, .constat-action h3, .prevention-hero h1, .contact-hero h1, .actu-hero h1, .cta-inner h2');
  titres.forEach(t => {
    let i = 0;
    [...t.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const sp = document.createElement('span'); sp.className = 'mot'; sp.style.setProperty('--i', i++); sp.textContent = part; frag.appendChild(sp);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        n.classList.add('mot'); n.style.setProperty('--i', i++);
      }
    });
    t.classList.remove('fade-in');
  });
  // « mouvement » : chaque lettre ondule (le mot reste lu normalement par les lecteurs d'écran)
  document.querySelectorAll('.hero .accent').forEach(m => {
    const mot = m.textContent;
    m.setAttribute('role', 'text'); m.setAttribute('aria-label', mot);
    m.innerHTML = [...mot].map((l, i) => `<span class="lettre" aria-hidden="true" style="--l:${i}">${l}</span>`).join('');
  });
  const obsRevele = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add(en.target.classList.contains('section-label') ? 'label-actif' : 'revele'); obsRevele.unobserve(en.target); } });
  }, { threshold: 0.3 });
  titres.forEach(t => reduceMotion ? t.classList.add('revele') : obsRevele.observe(t));
  document.querySelectorAll('.section-label').forEach(l => reduceMotion ? l.classList.add('label-actif') : obsRevele.observe(l));

  // Cascade pour les blocs qui contiennent des éléments animés
  document.querySelectorAll('.public-cible, .approche-band').forEach(b => {
    if (!b.classList.contains('fade-in')) b.classList.add('fade-in');
  });
  triggerFadeIns();

  if (!reduceMotion) {
    // Image inclinée en 3D au survol
    document.querySelectorAll('.impact-image').forEach(box => {
      box.addEventListener('pointermove', (e) => {
        const r = box.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        box.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        box.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      });
      box.addEventListener('pointerleave', () => { box.style.setProperty('--ry', '0deg'); box.style.setProperty('--rx', '0deg'); });
    });

    // Boutons magnétiques : désactivés à la demande de Pierre (19/12)
    if (false) {
      document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('pointermove', (e) => {
          const r = btn.getBoundingClientRect();
          btn.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1) + 'px');
          btn.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
        });
        btn.addEventListener('pointerleave', () => { btn.style.setProperty('--bx', '0px'); btn.style.setProperty('--by', '0px'); });
      });
    }
  }
});
