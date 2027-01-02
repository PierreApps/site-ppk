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
    const dejaIci = document.getElementById('page-' + page)?.classList.contains('active');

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
      // Nouvelle page : on arrive en haut tout de suite. Un défilement animé donnait
      // l'impression que le clic n'avait rien fait, et bloquait le clic suivant.
      window.scrollTo({ top: 0, behavior: dejaIci ? 'smooth' : 'instant' });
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

  // Liseré au toucher : sur téléphone, le reflet traverse le bouton dès que le doigt se pose (à la souris, c'est le survol)
  const LISERE_MIN = 250; // le temps que le reflet traverse le bouton avant de changer de page, en millisecondes
  let debutAppui = -Infinity;
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest('a, button');
    if (!el) return;
    debutAppui = performance.now();
    el.classList.add('appui');
    const eteindre = () => setTimeout(() => el.classList.remove('appui'), LISERE_MIN);
    window.addEventListener('pointerup', eteindre, { once: true });
    window.addEventListener('pointercancel', eteindre, { once: true }); // le doigt fait défiler la page
  }, { passive: true });

  // Attacher événements nav
  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      const attente = this.classList.contains('appui') ? LISERE_MIN - (performance.now() - debutAppui) : 0;
      if (attente > 0) setTimeout(() => navigateTo(this.dataset.nav), attente);
      else navigateTo(this.dataset.nav);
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
          const el = entry.target;
          observer.unobserve(el);
          el.classList.add('visible');
          setTimeout(() => el.classList.add('pose'), 1200); // arrivée terminée : place aux survols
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
  // Effets de survol : souris seulement. Au doigt, ils pouvaient absorber le premier appui.
  const effetsSouris = !reduceMotion && window.matchMedia('(hover: hover)').matches;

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
        const el = entry.target;
        el.textContent = '0'; // dès l'entrée à l'écran, sinon on voyait « 80 » retomber à 0
        if (entry.intersectionRatio < 0.6) return;
        obsCount.unobserve(el);
        const cible = parseInt(el.dataset.count, 10); const debut = performance.now(); const duree = 1400;
        const pas = (t) => {
          const k = Math.min((t - debut) / duree, 1); const e = 1 - Math.pow(1 - k, 3);
          const dec = parseInt(el.dataset.decimales || '0', 10);
          el.textContent = k < 1 ? (cible * e).toFixed(dec).replace('.', ',') : String(cible);
          if (k < 1) requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      });
    }, { threshold: [0, 0.6] });
    compteurs.forEach(el => obsCount.observe(el));
  }

  // Halo lumineux qui suit la souris sur les cartes
  if (effetsSouris) {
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

  if (effetsSouris) {
    // Projecteur qui suit la souris (pas de parallaxe au défilement : l'image tremblait sur iPhone)
    const hero = document.querySelector('.hero');
    if (hero) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--sx', (e.clientX - r.left) + 'px');
        hero.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
    }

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

  // ===========================
  // DÉFILÉ DE PHOTOS D'INTERVENTIONS
  // ===========================
  const DUREE_PHOTO = 5000; // temps d'affichage de chaque photo, en millisecondes
  document.querySelectorAll('.defile').forEach(defile => {
    const piste = defile.querySelector('.defile-piste');
    const points = defile.querySelector('.defile-points');
    const btnPause = defile.querySelector('.defile-pause');
    const vues = [...piste.children];
    if (vues.length < 2) { defile.querySelector('.defile-commandes').hidden = true; return; }

    // Copie de la première photo placée à la fin : la boucle continue dans le même sens
    const copie = vues[0].cloneNode(true);
    copie.setAttribute('aria-hidden', 'true');
    piste.appendChild(copie);

    let finGeste;
    let enPause = reduceMotion, visible = false, survol = false, minuteur;
    const actuelle = () => Math.round(piste.scrollLeft / (piste.clientWidth || 1));
    const allerA = (i) => piste.scrollTo({ left: i * piste.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    const relancer = () => {
      clearTimeout(minuteur);
      if (!enPause && visible && !survol) minuteur = setTimeout(() => { allerA(actuelle() + 1); relancer(); }, DUREE_PHOTO);
    };

    vues.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Photo ' + (i + 1) + ' sur ' + vues.length);
      b.addEventListener('click', () => { allerA(i); relancer(); });
      points.appendChild(b);
    });
    const majPoints = () => [...points.children].forEach((b, i) => b.setAttribute('aria-current', String(i === actuelle() % vues.length)));
    const majPause = () => {
      btnPause.setAttribute('aria-label', enPause ? 'Relancer le défilé' : 'Mettre le défilé en pause');
      btnPause.firstElementChild.className = 'fas ' + (enPause ? 'fa-play' : 'fa-pause');
    };

    // Un balayage au doigt fait repartir le décompte de zéro
    piste.addEventListener('scroll', () => {
      majPoints(); relancer();
      clearTimeout(finGeste);
      finGeste = setTimeout(() => {
        if (piste.scrollLeft >= vues.length * piste.clientWidth - 2) piste.scrollTo({ left: 0, behavior: 'instant' });
      }, 150);
    }, { passive: true });
    piste.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      allerA(actuelle() + (e.key === 'ArrowRight' ? 1 : -1));
    });
    btnPause.addEventListener('click', () => { enPause = !enPause; majPause(); relancer(); });
    // À la souris seulement : pause tant que le pointeur est sur la photo
    piste.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { survol = true; relancer(); } });
    piste.addEventListener('pointerleave', () => { survol = false; relancer(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }, { threshold: 0.4 }).observe(defile);
    majPoints(); majPause();
  });
});
