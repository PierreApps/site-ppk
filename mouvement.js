/* ===========================
   PPK – Le personnage en mouvement
   Un seul personnage articulé, dessiné par le code (aucune image à charger),
   utilisé partout sur le site. Inspiré de la chronophotographie :
   le geste est décomposé en poses successives.

   Repère : 1 = taille du personnage, x vers la droite, y vers le haut, sol à 0.
   Angles en degrés : bras et jambes, 0 = vers le bas, + = vers l'avant.
   =========================== */
(function () {
  'use strict';

  const CALME = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RAD = Math.PI / 180;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const melange = (a, b, u) => a + (b - a) * u;
  const doux = (u) => { u = borne(u); return u * u * (3 - 2 * u); };

  const COULEURS = {
    clair: { peau: '#ffffff', haut: '#3f9fcb', hautLoin: '#2a7ea8', bas: '#194359', basLoin: '#0f3042', cheveux: '#194359', trait: '#0c5374', caisse: '#ffffff', caisseBord: '#9cc9de', meuble: '#194359' },
    fonce: { peau: '#ffffff', haut: '#7dd3f0', hautLoin: '#4ba6c8', bas: '#d4e7f1', basLoin: '#93bcd1', cheveux: '#0b2a3a', trait: '#7dd3f0', caisse: '#ffffff', caisseBord: '#7dd3f0', meuble: '#d4e7f1' }
  };

  // ---------- Squelette ----------
  const L = { bassin: 0.16, dos: 0.15, cou: 0.085, tete: 0.056, bras: 0.165, avant: 0.155, cuisse: 0.235, jambe: 0.225, pied: 0.085, talon: 0.028 };

  // t : bassin, s : haut du dos, n : tête, a/e : épaule/coude, h/k : hanche/genou,
  // …n : côté proche, …f : côté éloigné, w : 0 de profil, 1 de face, y : saut
  const DEBOUT = { t: 2, s: 2, n: 2, an: 4, en: 12, af: -4, ef: 12, hn: 2, kn: 4, hf: -2, kf: 3, w: 0, y: 0, mx: 0, my: 0, mw: 0 };
  const FACE = { t: 0, s: 0, n: 0, an: 9, en: 4, af: -9, ef: -4, hn: 5, kn: 0, hf: -5, kf: 0, w: 1 };
  const pose = (...p) => Object.assign({}, DEBOUT, ...p);

  function melangePoses(a, b, u) {
    const r = {};
    for (const c in DEBOUT) r[c] = melange(a[c], b[c], u);
    // La cible des mains n'a de sens que pour la pose qui tient un objet
    if (a.mw && !b.mw) { r.mx = a.mx; r.my = a.my; }
    if (b.mw && !a.mw) { r.mx = b.mx; r.my = b.my; }
    return r;
  }

  function marche(phase, amp, course = 0) {
    const jambe = (p) => {
      const h = Math.sin(p) * (25 + course * 22) + course * 10;
      const k = 5 + Math.pow(Math.max(0, Math.cos(p)), 1.2) * (50 + course * 48) + course * 14;
      return [h * amp, 3 + (k - 3) * amp];
    };
    const [hn, kn] = jambe(phase), [hf, kf] = jambe(phase + Math.PI);
    const b = Math.sin(phase) * (24 + course * 30) * amp;
    return pose({ t: 2 + (3 + course * 9) * amp, s: 2 + course * 5, hn, kn, hf, kf, an: 4 - b, af: 4 + b, en: 14 + (10 + course * 62) * amp, ef: 14 + (10 + course * 62) * amp, y: course * 0.05 * Math.abs(Math.cos(phase)) });
  }

  const pointe = (o, angle, long) => ({ x: o.x + Math.sin(angle * RAD) * long, y: o.y - Math.cos(angle * RAD) * long });
  const monte = (o, angle, long) => ({ x: o.x + Math.sin(angle * RAD) * long, y: o.y + Math.cos(angle * RAD) * long });

  // Bras qui va chercher un point précis (cinématique inverse à deux segments)
  function attrape(ep, cible) {
    const dx = cible.x - ep.x, dy = cible.y - ep.y;
    const d = borne(Math.hypot(dx, dy), 0.06, L.bras + L.avant - 0.002);
    const dir = Math.atan2(dx, -dy) / RAD;
    const a = Math.acos(borne((L.bras ** 2 + d * d - L.avant ** 2) / (2 * L.bras * d), -1, 1)) / RAD;
    const c = Math.acos(borne((L.bras ** 2 + L.avant ** 2 - d * d) / (2 * L.bras * L.avant), -1, 1)) / RAD;
    return [dir - a, 180 - c];
  }

  function squelette(p, x = 0) {
    const o = { x: 0, y: 0 };
    const patte = (h, k, dec) => {
      const hanche = { x: o.x + dec, y: o.y };
      const genou = pointe(hanche, h, L.cuisse), cheville = pointe(genou, h - k, L.jambe);
      // Pied à plat à l'appui, talon qui se lève quand le tibia part vers l'arrière
      const tangage = p.w > 0.5 ? 0 : borne(-(h - k) - 14, 0, 75) * 0.85;
      const orteil = { x: cheville.x + Math.cos(tangage * RAD) * L.pied * (1 - p.w * 0.45) * (dec < 0 ? 1 - 2 * p.w : 1), y: cheville.y - Math.sin(tangage * RAD) * L.pied };
      return { hanche, genou, cheville, orteil };
    };
    const jn = patte(p.hn, p.kn, 0.036 * p.w), jf = patte(p.hf, p.kf, -0.036 * p.w);
    const bas = Math.min(jn.cheville.y, jf.cheville.y, jn.orteil.y, jf.orteil.y) - L.talon;
    const dx = x, dy = -bas + p.y;
    const place = (q) => { q.x += dx; q.y += dy; };
    [jn, jf].forEach(j => Object.values(j).forEach(place));
    const bassin = { x: dx, y: dy };
    const taille = monte(bassin, p.t, L.bassin), buste = monte(taille, p.t + p.s, L.dos);
    const tete = monte(buste, p.t + p.s + p.n, L.cou + L.tete * 0.55);
    const c = Math.cos((p.t + p.s) * RAD), s = Math.sin((p.t + p.s) * RAD);
    const bras = (a, e, cote) => {
      const ep = { x: buste.x + c * 0.082 * p.w * cote - s * 0.012, y: buste.y - s * 0.082 * p.w * cote - 0.012 };
      if (p.mw > 0) {
        const [ia, ie] = attrape(ep, { x: p.mx + dx, y: p.my });
        a = melange(a, ia, p.mw); e = melange(e, ie, p.mw);
      }
      const coude = pointe(ep, a, L.bras), main = pointe(coude, a + e, L.avant);
      return { ep, coude, main };
    };
    return { bassin, taille, buste, tete, jn, jf, bn: bras(p.an, p.en, 1), bf: bras(p.af, p.ef, -1), w: p.w, incl: p.t + p.s + p.n };
  }

  // ---------- Dessin ----------
  // Enveloppe convexe de plusieurs cercles : donne des membres pleins et lisses
  function volume(ctx, cercles, couleur) {
    const pts = [];
    for (const [q, r] of cercles) for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2; pts.push([q.x + Math.cos(a) * r, q.y + Math.sin(a) * r]);
    }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const croix = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const demi = (liste) => { const h = []; for (const q of liste) { while (h.length > 1 && croix(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const env = demi(pts).concat(demi(pts.reverse()));
    ctx.beginPath(); env.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]));
    ctx.closePath(); ctx.fillStyle = couleur; ctx.fill();
  }

  function corps(ctx, k, c, coiffure = 0) {
    const jambe = (j, coul) => {
      volume(ctx, [[j.cheville, 0.024], [j.orteil, 0.016], [{ x: j.cheville.x - 0.008, y: j.cheville.y - 0.008 }, 0.02]], c.peau);
      volume(ctx, [[j.hanche, 0.058 - 0.01 * k.w], [j.genou, 0.038]], coul);
      volume(ctx, [[j.genou, 0.038], [j.cheville, 0.026]], coul);
    };
    const bras = (b, coul) => {
      volume(ctx, [[b.coude, 0.024], [b.main, 0.018]], c.peau);
      volume(ctx, [[b.main, 0.023]], c.peau);
      volume(ctx, [[b.ep, 0.038], [b.coude, 0.028]], coul);
    };
    if (k.w < 0.5) bras(k.bf, c.hautLoin);
    jambe(k.jf, k.w < 0.5 ? c.basLoin : c.bas); jambe(k.jn, c.bas);
    volume(ctx, [[k.buste, 0.028], [k.tete, 0.026]], c.peau);
    volume(ctx, [[{ x: k.bassin.x - 0.03 * k.w, y: k.bassin.y + 0.012 }, 0.06 - 0.008 * k.w], [{ x: k.bassin.x + 0.03 * k.w, y: k.bassin.y + 0.012 }, 0.06 - 0.008 * k.w], [k.taille, 0.056 + 0.006 * k.w]], c.haut);
    volume(ctx, [[k.taille, 0.056 + 0.006 * k.w], [k.bn.ep, 0.042], [k.bf.ep, 0.042], [monte(k.buste, k.incl, -0.03), 0.06]], c.haut);
    // Tête : visage, puis coiffure ou casque
    ctx.save(); ctx.translate(k.tete.x, k.tete.y); ctx.rotate(-k.incl * RAD);
    ctx.fillStyle = c.peau; ctx.beginPath(); ctx.ellipse(0.004 * (1 - k.w), 0, L.tete * 0.92, L.tete * 1.06, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c.cheveux;
    if (coiffure === 2) {
      ctx.fillStyle = c.haut; ctx.beginPath(); ctx.arc(0, 0.008, L.tete * 1.14, 0, Math.PI); ctx.fill();
      ctx.fillRect(-L.tete * (1.14 + 0.2 * k.w), 0.002, L.tete * (2.65 - 0.17 * k.w), 0.013);
    } else {
      const r = L.tete * 1.1, dec = (1 - k.w) * 0.55;
      ctx.beginPath(); ctx.arc(-0.004 * (1 - k.w), 0.004, r, 0.25, Math.PI + dec); ctx.quadraticCurveTo(-r * 0.2, r * 0.55, r * 0.97, 0.018); ctx.fill();
      if (coiffure === 1) { ctx.beginPath(); ctx.arc(-r * 0.95 * (1 - k.w), r * (0.55 + 0.75 * k.w), 0.026, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    if (k.w >= 0.5) bras(k.bf, c.haut);
    bras(k.bn, c.haut);
  }

  // Trace « chronophotographique » : un trait par segment, un point par articulation
  function trace(ctx, k, couleur, alpha) {
    const lignes = [[k.tete, k.buste, k.taille, k.bassin], [k.jn.hanche, k.jn.genou, k.jn.cheville, k.jn.orteil], [k.jf.hanche, k.jf.genou, k.jf.cheville, k.jf.orteil], [k.bn.ep, k.bn.coude, k.bn.main], [k.bf.ep, k.bf.coude, k.bf.main]];
    ctx.globalAlpha = alpha; ctx.strokeStyle = ctx.fillStyle = couleur; ctx.lineWidth = 0.0085; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); lignes.forEach(l => l.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
    ctx.beginPath(); lignes.forEach(l => l.forEach((q, i) => { if (q !== k.tete) { ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, 0.0125, 0, 7); } }));
    ctx.moveTo(k.tete.x, k.tete.y); ctx.arc(k.tete.x, k.tete.y, 0.03, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  const CAISSE = 0.17;
  function caisse(ctx, x, y, c) {
    ctx.fillStyle = c.caisse; ctx.strokeStyle = c.caisseBord; ctx.lineWidth = 0.008; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(x - CAISSE * 0.55, y - CAISSE / 2, CAISSE * 1.1, CAISSE); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.caisseBord; ctx.fillRect(x - 0.016, y + CAISSE / 2 - 0.055, 0.032, 0.055);
  }
  function table(ctx, x, h, larg, c) {
    ctx.fillStyle = c.meuble;
    ctx.fillRect(x - larg / 2, h - 0.026, larg, 0.026);
    ctx.fillRect(x - larg / 2 + 0.03, 0, 0.018, h - 0.02); ctx.fillRect(x + larg / 2 - 0.048, 0, 0.018, h - 0.02);
  }
  function sol(ctx, x1, x2, coul, alpha = 0.35) {
    ctx.globalAlpha = alpha; ctx.fillStyle = coul; ctx.fillRect(x1, -0.007, x2 - x1, 0.007); ctx.globalAlpha = 1;
  }
  // Passe en repère « personnage » (sol à 0, y vers le haut)
  function repere(ctx, x, solY, U, f, miroir = 1) {
    ctx.save(); ctx.translate(x, solY); ctx.scale(U * miroir, -U); f(); ctx.restore();
  }

  // ---------- Moteur : une scène ne tourne que lorsqu'elle est visible ----------
  const scenes = [];
  function scene(canvas, dessine, figeA = 0) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const s = { t: figeA, visible: false, W: 0, H: 0, elan: 0 };
    s.rendu = () => {
      if (!s.W) return;
      const d = canvas.width / s.W;
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, s.W, s.H);
      dessine(ctx, s.W, s.H, s.t);
    };
    new ResizeObserver(() => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      s.W = canvas.clientWidth; s.H = canvas.clientHeight;
      canvas.width = Math.round(s.W * d); canvas.height = Math.round(s.H * d); s.rendu();
    }).observe(canvas);
    new IntersectionObserver((e) => { s.visible = e[e.length - 1].isIntersecting; reveille(); }, { rootMargin: '60px' }).observe(canvas);
    scenes.push(s);
    return s;
  }
  let enCours = false, avant = 0;
  function reveille() { if (!CALME && !enCours && scenes.some(s => s.visible)) { enCours = true; avant = performance.now(); requestAnimationFrame(boucle); } }
  function boucle(maintenant) {
    const dt = Math.min(0.05, Math.max(0, (maintenant - avant) / 1000)); avant = maintenant;
    let actif = false;
    for (const s of scenes) if (s.visible) { actif = true; s.t += dt * (1 + s.elan); s.elan *= Math.pow(0.02, dt); s.rendu(); }
    enCours = actif; if (actif) requestAnimationFrame(boucle);
  }

  // ===========================
  // 1. ACCUEIL : le geste décomposé
  // ===========================
  const TABLE = 0.4;
  function histoire(R) {
    const xCaisse = R * 0.36, xTable = R - 0.34, V = 0.58;
    const a = -0.2, b = xCaisse - 0.29, c = xTable - 0.29, fin = R + 0.25;
    const plan = []; let T = 0;
    const etape = (duree, f) => { plan.push({ d: T, f, duree }); T += duree; };
    const va = (de, vers, porte) => etape(Math.abs(vers - de) / V, (u) => {
      const n = Math.max(1, Math.round(Math.abs(vers - de) / 0.4)), v = melange(u, doux(u), 0.35);
      const x = melange(de, vers, v), amp = doux(Math.min(u, 1 - u) * 7), p = marche(v * n * Math.PI, amp);
      if (porte) { const bob = 0.008 * amp * Math.cos(v * n * Math.PI * 2); Object.assign(p, { t: -1, s: 1, mx: 0.2, my: 0.56 + bob, mw: 1 }); return { x, p, cx: x + 0.25, cy: 0.56 + bob }; }
      return { x, p, cx: vers === fin ? xTable : xCaisse, cy: vers === fin ? TABLE + CAISSE / 2 : CAISSE / 2 };
    });
    const ACCROUPI = pose({ t: 44, s: 14, n: -34, hn: 98, kn: 118, hf: 74, kf: 108, an: 20, af: 20 });
    va(a, b, false);
    etape(0.95, (u) => ({ x: b, p: Object.assign(melangePoses(DEBOUT, ACCROUPI, doux(u)), { mx: 0.23, my: 0.1, mw: doux(u * 1.4 - 0.2) }), cx: xCaisse, cy: CAISSE / 2 }));
    etape(1.15, (u) => {
      const v = doux(u), cx = melange(0.29, 0.25, doux(u * 1.8)), cy = melange(CAISSE / 2, 0.56, v);
      return { x: b, p: Object.assign(melangePoses(ACCROUPI, pose({ t: -1, s: 1 }), v), { mx: cx - 0.055, my: cy + 0.01, mw: 1 }), cx: b + cx, cy };
    });
    va(b, c, true);
    etape(0.9, (u) => {
      const v = doux(u), cx = melange(0.25, 0.29, v), cy = 0.56 + Math.sin(v * Math.PI) * 0.03 + (TABLE + CAISSE / 2 - 0.56) * v;
      return { x: c, p: Object.assign(melangePoses(pose({ t: -1, s: 1 }), pose({ t: 14, s: 8, n: -8, hn: 12, kn: 14, hf: -6, kf: 10 }), v), { mx: cx - 0.05, my: cy, mw: 1 }), cx: c + cx, cy };
    });
    const ETIRE = pose(FACE, { an: 172, en: 6, af: -172, ef: -6, y: 0 });
    const penche = (s) => pose(FACE, { t: 7 * s, s: 17 * s, n: 5 * s, an: 172 + 8 * s, en: 8, af: -172 + 8 * s, ef: -8 });
    const POSE = pose({ t: 14, s: 8, n: -8, hn: 12, kn: 14, hf: -6, kf: 10, mx: 0.24, my: TABLE + CAISSE / 2, mw: 1 });
    const suite = [[0.45, DEBOUT], [0.4, pose(FACE)], [0.8, ETIRE], [0.7, penche(1)], [0.95, penche(-1)], [0.6, ETIRE], [0.7, pose(FACE)], [0.35, DEBOUT]];
    let prec = POSE;
    suite.forEach(([d, p]) => { const q = prec; etape(d, (u) => ({ x: c, p: melangePoses(q, p, doux(u)), cx: xTable, cy: TABLE + CAISSE / 2 })); prec = p; });
    va(c, fin, false);
    etape(0.25, () => ({ x: fin, p: DEBOUT, cx: xTable, cy: TABLE + CAISSE / 2 }));
    return { T, xTable, a: (t) => { let e = plan[0]; for (const q of plan) if (t >= q.d) e = q; return e.f(borne((t - e.d) / e.duree)); } };
  }

  const heros = document.getElementById('scene-hero');
  let memoire = null, memoireR = 0;
  const sHeros = scene(heros, (ctx, W, H, t) => {
    const U = Math.min(H * 0.74, W * 0.56), R = W / U, solY = H - Math.max(34, H * 0.12);
    if (memoireR !== R) { memoire = histoire(R); memoireR = R; }
    const h = memoire, u = ((t % h.T) + h.T) % h.T;
    const fondu = Math.min(1, u / 0.6, (h.T - u) / 0.6);
    repere(ctx, 0, solY, U, () => {
      sol(ctx, 0, R, COULEURS.clair.trait, 0.25);
      const PAS = 0.2, N = 22, base = Math.floor(u / PAS) * PAS;
      for (let i = N; i >= 0; i--) {
        const tt = base - i * PAS; // les poses de la boucle précédente finissent de s'effacer
        if (tt < 0 && t < h.T) continue;
        const e = h.a(tt < 0 ? tt + h.T : tt), age = (u - tt) / (N * PAS);
        trace(ctx, squelette(e.p, e.x), COULEURS.clair.trait, 0.5 * Math.pow(borne(1 - age), 1.3) * borne((u - tt) / 0.12));
      }
      const e = h.a(u), k = squelette(e.p, e.x);
      if (e.p.w > 0.3) table(ctx, h.xTable, TABLE, 0.42, COULEURS.clair);
      ctx.globalAlpha = fondu; caisse(ctx, e.cx, e.cy, COULEURS.clair); ctx.globalAlpha = 1;
      corps(ctx, k, COULEURS.clair);
      if (e.p.mw > 0.6) { // main proche devant la caisse
        volume(ctx, [[k.bn.coude, 0.024], [k.bn.main, 0.018]], COULEURS.clair.peau); volume(ctx, [[k.bn.ep, 0.038], [k.bn.coude, 0.028]], COULEURS.clair.haut);
      }
      if (e.p.w <= 0.3) table(ctx, h.xTable, TABLE, 0.42, COULEURS.clair);
    });
  }, CALME ? 6.4 : 1.6);

  // ===========================
  // 2. CHIFFRE : 100 vertèbres, plus de 80 allumées
  // ===========================
  const colonne = document.getElementById('scene-colonne');
  const doigt = { x: -999, f: 0 };
  if (colonne) {
    const zone = colonne.closest('.choc');
    zone.addEventListener('pointermove', (e) => { doigt.x = e.clientX - colonne.getBoundingClientRect().left; doigt.f = 1; });
    zone.addEventListener('pointerleave', () => { doigt.f = 0; });
  }
  let force = 0, debut = null;
  scene(colonne, (ctx, W, H, t) => {
    if (debut === null) debut = t;
    force += (doigt.f - force) * 0.08;
    const allume = CALME ? 80 : doux((t - debut) / 1.8) * 80, pas = W / 100, larg = Math.max(2, pas * 0.56);
    const onde = (i) => {
      const x = (i + 0.5) * pas, env = 0.35 + 0.65 * Math.sin(i / 99 * Math.PI);
      const d = (x - doigt.x) / 70;
      return H / 2 + (Math.sin(i * 0.085 - t * 1.1) * 0.7 + Math.sin(i * 0.17 + t * 0.7) * 0.3) * H * 0.2 * env - Math.exp(-d * d) * H * 0.2 * force;
    };
    for (let i = 0; i < 100; i++) {
      const y = onde(i), pente = Math.atan2(onde(i + 1) - onde(i - 1), pas * 2), h = H * (0.2 + 0.16 * Math.sin(i / 99 * Math.PI));
      ctx.save(); ctx.translate((i + 0.5) * pas, y); ctx.rotate(pente * 0.8);
      const a = i < 80 ? borne(allume - i) : (i === 80 ? 0.5 + 0.5 * Math.sin(t * 3) : 0);
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.2; ctx.beginPath(); ctx.roundRect(-larg / 2, -h / 2, larg, h, larg / 2); ctx.fill();
      ctx.fillStyle = '#7dd3f0'; ctx.globalAlpha = a; ctx.beginPath(); ctx.roundRect(-larg / 2, -h / 2, larg, h, larg / 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  });

  // ===========================
  // 3. BANDEAUX FINAUX : l'équipe bouge ensemble
  // ===========================
  function gymnastique(t, d) {
    const s = Math.sin(t * 1.5 - d), haut = doux(Math.sin(t * 0.75 - d * 0.5) * 1.1 + 0.6);
    return pose(FACE, { t: 5 * s * haut, s: 13 * s * haut, n: 4 * s, an: melange(14, 168 + 8 * s, haut), af: melange(-14, -168 + 8 * s, haut), en: melange(8, 10, haut), ef: melange(-8, -10, haut), hn: 9 + 5 * s, hf: -9 + 5 * s, kn: Math.max(0, s) * 10, kf: Math.min(0, s) * 10 });
  }
  document.querySelectorAll('.scene-equipe').forEach(cv => scene(cv, (ctx, W, H, t) => {
    const U = H * 0.8, n = Math.max(3, Math.min(9, Math.floor(W / (U * 0.72)))), ecart = W / n;
    for (let i = 0; i < n; i++) repere(ctx, ecart * (i + 0.5), H - 1, U * (0.93 + 0.07 * Math.cos(i * 2.4)), () => {
      for (let g = 3; g > 0; g--) trace(ctx, squelette(gymnastique(t - g * 0.16, i * 0.55)), COULEURS.fonce.trait, 0.3 - g * 0.07);
      corps(ctx, squelette(gymnastique(t, i * 0.55)), COULEURS.fonce, i % 3);
    });
  }, 2.2));

  // ===========================
  // 4. PRÉVENTION : une scène par prestation, pilotée par le défilement
  // ===========================
  const recit = document.querySelector('.recit');
  if (recit) {
    const etapes = [...recit.querySelectorAll('.recit-etape')];
    const cv = recit.querySelector('canvas');
    let position = 0, cible = 0;
    const C = COULEURS.clair;
    const va = (t, periode, pause = 0.18) => { const u = (t / periode) % 1, v = u < 0.5 ? u * 2 : 2 - u * 2; return doux((v - pause) / (1 - 2 * pause)); };

    const demo = (t) => melangePoses(
      melangePoses(pose({ an: 20, en: 20 }), pose({ an: 165, en: 8, af: 158, ef: 8, t: -3, s: -5 }), va(t, 5.2)),
      pose({ t: 38, s: 14, n: -14, hn: 26, kn: 30, hf: 20, kf: 30, an: 62, en: 6, af: 56, ef: 6 }), va(t + 3.4, 7.8, 0.3) * (1 - va(t, 5.2)));
    const porter = (t) => {
      const v = va(t, 6, 0.12), bas = pose({ t: 44, s: 14, n: -34, hn: 98, kn: 118, hf: 74, kf: 108 }), haut = pose({ t: 13, s: 8, n: -8, hn: 12, kn: 14, hf: -6, kf: 10 });
      const cx = melange(0.29, 0.43, v) - Math.sin(v * Math.PI) * 0.09, cy = melange(CAISSE / 2, 0.52 + CAISSE / 2, v);
      return { p: Object.assign(melangePoses(bas, haut, doux(v * 1.15)), { mx: cx - 0.055, my: cy + 0.01, mw: 1 }), cx, cy };
    };
    const bilan = (t) => pose({ t: -1, s: -2 * va(t, 6), n: 0, an: melange(6, 172, va(t, 6)), en: 3, af: 0, ef: 8 });

    const angle = (ctx, o, a, b, texte) => {
      const v1 = Math.atan2(a.y - o.y, a.x - o.x), v2 = Math.atan2(b.y - o.y, b.x - o.x);
      let d = v2 - v1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      ctx.fillStyle = '#7dd3f0'; ctx.globalAlpha *= 0.55; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, 0.105, v1, v1 + d, d < 0); ctx.fill(); ctx.globalAlpha /= 0.55;
      ctx.strokeStyle = C.trait; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.arc(o.x, o.y, 0.105, v1, v1 + d, d < 0); ctx.stroke();
      if (texte) { ctx.save(); ctx.translate(o.x - 0.19, o.y + 0.02); ctx.scale(1, -1); ctx.fillStyle = C.trait; ctx.font = '700 0.07px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.round(Math.abs(d) / RAD) + '°', 0, 0); ctx.restore(); }
    };

    const sc = scene(cv, (ctx, W, H, t) => {
      position = CALME ? cible : position + (cible - position) * 0.12;
      const U = Math.min(H * 0.74, W * 0.5), solY = H * 0.88, R = W / U;
      const i = Math.min(2, Math.floor(position)), u = doux((position - i - 0.25) / 0.5);
      const poids = [0, 1, 2, 3].map(n => n === i ? 1 - u : n === i + 1 ? u : 0);
      const xs = [R * 0.27, R * 0.36, R * 0.62, R * 0.5];
      const x = melange(xs[i], xs[i + 1], u), pt = porter(t);
      const poses = [demo(t), pt.p, bilan(t), gymnastique(t, 0)];
      let p = melangePoses(poses[i], poses[i + 1], u);
      const pas = Math.sin(u * Math.PI); // il marche d'une scène à l'autre
      if (pas > 0.01) p = melangePoses(p, marche((x / 0.4) * Math.PI, 1), pas * 0.9);

      repere(ctx, 0, solY, U, () => {
        sol(ctx, R * 0.04, R * 0.96, C.trait, 0.25);
        // Sensibilisation : le groupe reprend le geste avec un léger retard
        if (poids[0] > 0.01) for (let g = 2; g >= 0; g--) {
          ctx.save(); ctx.globalAlpha = poids[0]; ctx.translate(R * (0.58 + g * 0.155), -0.4 * (1 - poids[0])); ctx.scale(-0.8, 0.8);
          const k = squelette(demo(t - 0.3 - g * 0.22)); corps(ctx, k, C, [1, 2, 0][g]); ctx.restore();
        }
        // Analyse de poste : table, caisse, trajectoire
        if (poids[1] > 0.01) {
          ctx.globalAlpha = 1;
          for (let g = 7; g > 0; g--) trace(ctx, squelette(porter(t - g * 0.17).p, x), C.trait, 0.3 * poids[1] * (1 - g / 8));
          ctx.globalAlpha = poids[1]; table(ctx, x + 0.6, 0.52, 0.5, C); caisse(ctx, x + pt.cx, pt.cy, C); ctx.globalAlpha = 1;
        }
        // Bilan : le kiné observe, l'amplitude se mesure
        if (poids[2] > 0.01) {
          ctx.save(); ctx.globalAlpha = poids[2]; ctx.translate(R * 0.24, -0.4 * (1 - poids[2]));
          corps(ctx, squelette(pose({ t: 4, s: 4, n: -4, an: 34, en: 84, af: 26, ef: 78, hn: 5, hf: -6 })), C, 1);
          ctx.fillStyle = C.caisse; ctx.strokeStyle = C.trait; ctx.lineWidth = 0.007; ctx.translate(0.235, 0.62); ctx.rotate(-0.45); ctx.beginPath(); ctx.rect(-0.06, -0.075, 0.12, 0.15); ctx.fill(); ctx.stroke();
          ctx.beginPath(); for (const l of [0.035, 0.005, -0.025]) { ctx.moveTo(-0.035, l); ctx.lineTo(0.035, l); } ctx.stroke(); ctx.restore();
          const k = squelette(p, x), o = k.bn.ep;
          ctx.globalAlpha = poids[2]; ctx.strokeStyle = C.trait; ctx.lineWidth = 0.007; ctx.beginPath();
          for (let a = 0; a <= 180; a += 15) { const q1 = pointe(o, a, 0.37), q2 = pointe(o, a, a % 45 ? 0.395 : 0.415); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); } ctx.stroke();
          ctx.globalAlpha = 0.4 * poids[2]; ctx.fillStyle = '#7dd3f0'; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.arc(o.x, o.y, 0.36, -Math.PI / 2, -Math.PI / 2 + p.an * RAD); ctx.fill(); ctx.globalAlpha = 1;
        }
        // Gymnastique : les collègues autour
        if (poids[3] > 0.01) [-2, 2, -1, 1].forEach((d) => {
          ctx.save(); ctx.globalAlpha = poids[3]; const e = 1 - Math.abs(d) * 0.1; ctx.translate(x + d * R * 0.185, -0.4 * (1 - poids[3])); ctx.scale(e, e);
          corps(ctx, squelette(gymnastique(t, d * 0.4)), C, (d + 4) % 3); ctx.restore();
        });
        const k = squelette(p, x);
        ctx.globalAlpha = 1; corps(ctx, k, C);
        if (poids[1] > 0.6) { ctx.globalAlpha = (poids[1] - 0.6) / 0.4; angle(ctx, k.jn.genou, k.jn.hanche, k.jn.cheville, false); angle(ctx, k.bassin, k.buste, k.jn.genou, true); ctx.globalAlpha = 1; }
      });
    }, 1.4);

    const suit = () => {
      if (!recit.offsetParent) return;
      const r = cv.getBoundingClientRect(), mobile = window.innerWidth <= 900;
      const ligne = mobile ? r.bottom + (window.innerHeight - r.bottom) * 0.45 : window.innerHeight * 0.52;
      const c = etapes.map(e => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; });
      let p = 0; for (let i = 0; i < 3; i++) p += borne((ligne - c[i]) / (c[i + 1] - c[i]));
      cible = p;
      etapes.forEach((e, i) => e.classList.toggle('active', i === Math.round(p)));
      recit.style.setProperty('--avance', p / 3);
      if (CALME && sc) sc.rendu();
    };
    window.addEventListener('scroll', suit, { passive: true }); window.addEventListener('resize', suit);
    document.addEventListener('ppk:page', suit); suit();
  }

  // ===========================
  // 5. CONTACT : il vous salue
  // ===========================
  scene(document.getElementById('scene-salut'), (ctx, W, H, t) => repere(ctx, W / 2, H - 1, H * 0.86, () => {
    const s = Math.sin(t * 5), v = doux(Math.sin(t * 0.8) * 2 + 1.2);
    corps(ctx, squelette(pose(FACE, { n: 5 * v, s: -2 * v, af: melange(-9, -128, v), ef: melange(-4, -42 + 20 * s, v), hf: -6 })), COULEURS.fonce);
  }), 1);

  // Défiler accélère le geste de l'accueil
  window.addEventListener('scroll', () => { if (sHeros) sHeros.elan = Math.min(1.6, sHeros.elan + 0.12); }, { passive: true });

  // ===========================
  // 6. TRANSITION ENTRE LES PAGES : il traverse l'écran en courant
  // ===========================
  const rideau = document.querySelector('.rideau');
  let bouge = false;
  window.PPKTransition = function (nom, change) {
    if (CALME || !rideau || !rideau.animate || document.hidden) { change(); return; }
    if (bouge) return;
    bouge = true;
    rideau.querySelector('.rideau-nom').textContent = nom;
    const cvR = rideau.querySelector('canvas'), ctx = cvR.getContext('2d'), d = Math.min(window.devicePixelRatio || 1, 2);
    rideau.classList.add('ouvert');
    const W = cvR.clientWidth, H = cvR.clientHeight; cvR.width = W * d; cvR.height = H * d;
    const DUREE = 1050, t0 = performance.now(), U = H * 0.8; let fait = false;
    const fond = rideau.querySelector('.rideau-fond');
    const image = (now) => {
      const u = borne((now - t0) / DUREE);
      const entre = doux(u / 0.4), sort = doux((u - 0.58) / 0.42), creux = 14;
      // Bord courbe : le rideau monte par le bas puis s'efface par le haut
      const y1 = 100 - entre * (100 + creux), y2 = 100 + creux - sort * (100 + creux * 2);
      fond.setAttribute('d', `M0,${y1 + creux} Q50,${y1 - creux} 100,${y1 + creux} L100,${y2} Q50,${y2 + (sort > 0 ? -creux : creux)} 0,${y2} Z`);
      rideau.style.setProperty('--nom', doux((u - 0.18) / 0.2) * (1 - doux((u - 0.6) / 0.15)));
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
      const xCour = (v) => melange(-U * 0.4, W + U * 0.5, (v - 0.12) / 0.72);
      repere(ctx, 0, H - 2, U, () => {
        const cour = (v) => squelette(marche(v * DUREE / 1000 * 11, 1, 1), xCour(v) / U);
        for (let g = 6; g > 0; g--) if (u - g * 0.03 > 0.1) trace(ctx, cour(u - g * 0.03), COULEURS.fonce.trait, 0.5 * (1 - g / 7));
        if (u > 0.1) corps(ctx, cour(u), COULEURS.fonce);
      });
      if (!fait && u >= 0.45) { fait = true; change(); }
      if (u < 1) requestAnimationFrame(image); else { rideau.classList.remove('ouvert'); bouge = false; }
    };
    requestAnimationFrame(image);
  };
})();
