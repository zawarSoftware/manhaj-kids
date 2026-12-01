/* Section 4 : démo jouable « Ma journée » de Maryam (rien n'est enregistré).
   - Chaque mission se coche (clic, toucher, Entrée ou Espace) et se décoche ; 18 étoiles au départ.
   - À la coche, une étoile part vers le compteur de la carte (520 ms, 400 ms sur téléphone) ; le compteur la prend à l'arrivée et rebondit ;
     l'anneau avance d'un quart.
   - À la 4e mission : « Ta journée est complète ! » et une pluie d'étoiles douce (12 étoiles, 8 sur téléphone), à chaque fois que la journée se complète.
   - « Recommencer » remet tout à zéro : coches, compteur (18), anneau, message, étoiles en vol, pluie.
   - Mouvement réduit ou pause : pas d'envol ni de pluie, le compteur change tout de suite, coches et compteur en fondu (CSS).
   - Chaque gain est annoncé dans une zone « polite ». */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var racine = document.querySelector('[data-demo]');
  if (!racine) return;

  var BASE = 18;
  var lignes = Array.prototype.slice.call(racine.querySelectorAll('[data-mission]'));
  var compteur = racine.querySelector('[data-demo-compteur]');
  var nombre = racine.querySelector('[data-demo-nombre]');
  var anneau = racine.querySelector('[data-demo-anneau]');
  var progression = racine.querySelector('[data-demo-progression]');
  var reste = racine.querySelector('[data-demo-reste]');
  var resteTexte = racine.querySelector('[data-demo-reste-texte]');
  var bravo = racine.querySelector('[data-demo-bravo]');
  var pluie = racine.querySelector('[data-demo-pluie]');
  var annonce = racine.querySelector('[data-demo-annonce]');
  var recommencer = document.querySelector('[data-demo-recommencer]');
  var ligneEtoile = compteur ? compteur.querySelector('svg') : null;

  var missions = lignes.map(function (li) {
    return {
      li: li,
      bouton: li.querySelector('.coche'),
      etoiles: parseInt(li.getAttribute('data-etoiles'), 10) || 1,
      titre: li.getAttribute('data-titre') || '',
      fait: false
    };
  });
  var affiche = BASE;       // ce que montre le compteur
  var vols = [];            // { anim, el, minuteur } : étoiles en vol
  var minuteursPluie = [];

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function etroit() { return window.matchMedia ? !window.matchMedia('(min-width: 900px)').matches : false; }
  function nbFaits() { return missions.filter(function (m) { return m.fait; }).length; }
  function total() {
    var t = BASE;
    missions.forEach(function (m) { if (m.fait) t += m.etoiles; });
    return t;
  }
  function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }

  function dire(texte) {
    if (!annonce) return;
    annonce.textContent = '';
    window.setTimeout(function () { annonce.textContent = texte; }, 30);   // relance la lecture même si le texte se répète
  }

  function rebond() {
    if (!compteur || !compteur.animate) return;
    var mouvement = enBoucle();
    compteur.animate(mouvement
      ? [{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: 0.45 }, { transform: 'scale(1)' }]
      : [{ opacity: .2 }, { opacity: 1 }],
      { duration: mouvement ? 250 : 150, easing: mouvement ? 'cubic-bezier(.34, 1.56, .64, 1)' : 'linear' });
  }

  function montrerCompteur(valeur, avecRebond) {
    affiche = valeur;
    if (nombre) nombre.textContent = String(valeur);
    if (avecRebond) rebond();
  }

  function majEtat() {
    var n = nbFaits(), m = missions.length;
    if (anneau) anneau.setAttribute('class', 'demo__plein anneau r' + n);
    if (progression) progression.textContent = n + '/' + m;
    racine.setAttribute('aria-label', 'Démonstration : la journée de Maryam, ' + n + (n > 1 ? ' missions' : ' mission') + ' sur ' + m + (n > 1 ? ' cochées' : ' cochée'));
    var complet = n === m;
    if (reste) reste.hidden = complet;
    if (bravo) bravo.hidden = !complet;
    if (resteTexte) {
      var r = m - n;
      resteTexte.textContent = 'Encore ' + pluriel(r, 'mission', 'missions') + ' avant la journée complète';
    }
  }

  function vider(liste) {
    liste.forEach(function (v) {
      if (v.minuteur) window.clearTimeout(v.minuteur);
      if (v.anim) { try { v.anim.cancel(); } catch (e) { /* déjà fini */ } }
      if (v.el && v.el.parentNode) v.el.parentNode.removeChild(v.el);
    });
    liste.length = 0;
  }

  function effacerPluie() {
    minuteursPluie.forEach(function (t) { window.clearTimeout(t); });
    minuteursPluie = [];
    if (pluie) while (pluie.firstChild) pluie.removeChild(pluie.firstChild);
  }

  // Pluie douce : 12 étoiles (8 sur téléphone), une fois
  var GOUTTES = [
    [6, 18, 'ambre', 450], [15, 12, 'creme', 700], [24, 16, 'ambre', 520], [33, 10, 'creme', 820],
    [42, 20, 'ambre', 600], [51, 12, 'orange', 900], [60, 16, 'ambre', 480], [68, 10, 'creme', 760],
    [76, 18, 'ambre', 560], [84, 12, 'orange', 860], [91, 14, 'ambre', 640], [38, 10, 'creme', 1000]
  ];
  var COULEURS = { ambre: 'var(--ambre)', creme: 'var(--creme)', orange: 'var(--orange)' };
  function lancerPluie() {
    if (!pluie || !enBoucle()) return;
    effacerPluie();
    var nb = etroit() ? 8 : 12;
    var duree = etroit() ? 1200 : 1600;
    for (var i = 0; i < nb; i++) {
      var g = GOUTTES[i];
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'goutte');
      svg.setAttribute('width', g[1]); svg.setAttribute('height', g[1]);
      svg.style.left = g[0] + '%';
      svg.style.animationDelay = g[3] + 'ms';
      svg.style.animationDuration = duree + 'ms';
      svg.style.color = COULEURS[g[2]];
      var use = document.createElementNS(ns, 'use');
      use.setAttribute('href', '#i-etoile');
      svg.appendChild(use);
      pluie.appendChild(svg);
    }
    minuteursPluie.push(window.setTimeout(effacerPluie, 1000 + duree + 300));
  }

  // L'étoile part du rond de la mission et rejoint l'étoile du compteur en arc
  function envoler(m, apres) {
    var cible = ligneEtoile || compteur;
    if (!m.bouton || !cible || !racine.animate) { apres(); return; }
    var rc = racine.getBoundingClientRect();
    var r0 = m.bouton.getBoundingClientRect();
    var r1 = cible.getBoundingClientRect();
    var x0 = r0.left + r0.width / 2 - rc.left, y0 = r0.top + r0.height / 2 - rc.top;
    var dx = r1.left + r1.width / 2 - rc.left - x0, dy = r1.top + r1.height / 2 - rc.top - y0;
    var cx = dx * 0.35, cy = Math.min(0, dy) - 90;   // point de contrôle : l'étoile monte d'abord, puis glisse vers le compteur

    var el = document.createElement('span');
    el.className = 'demo__vol';
    el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
    el.innerHTML = '<svg aria-hidden="true" focusable="false"><use href="#i-etoile"/></svg>';
    racine.appendChild(el);

    var images = [], pas = 10;
    for (var i = 0; i <= pas; i++) {
      var t = i / pas, u = 1 - t;
      var x = 2 * u * t * cx + t * t * dx, y = 2 * u * t * cy + t * t * dy;
      var s = t < 0.4 ? 1 + 0.35 * (t / 0.4) : 1.35 - 0.65 * ((t - 0.4) / 0.6);
      images.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')', opacity: t < 0.9 ? 1 : (1 - (t - 0.9) * 10) });
    }
    var vol = { el: el, anim: null, minuteur: 0 };
    vol.anim = el.animate(images, { duration: etroit() ? 400 : 520, easing: 'cubic-bezier(.3, .6, .4, 1)', fill: 'forwards' });
    vols.push(vol);
    vol.anim.onfinish = function () {
      var i = vols.indexOf(vol);
      if (i === -1) return;
      vols.splice(i, 1);
      if (el.parentNode) el.parentNode.removeChild(el);
      apres();
    };
  }

  function basculer(i) {
    var m = missions[i];
    var avantComplet = nbFaits() === missions.length;
    m.fait = !m.fait;
    m.li.classList.toggle('fait', m.fait);
    m.li.classList.toggle('afaire', !m.fait);
    m.bouton.classList.toggle('fait', m.fait);
    m.bouton.classList.toggle('afaire', !m.fait);
    m.bouton.setAttribute('aria-pressed', m.fait ? 'true' : 'false');
    majEtat();

    var n = nbFaits(), t = total();
    var complet = n === missions.length;
    var texte;
    if (m.fait) {
      texte = m.titre + ' : ' + pluriel(m.etoiles, 'étoile gagnée', 'étoiles gagnées') + '. ' + (complet ? 'Ta journée est complète ! ' : '') + 'Compteur : ' + t + ' étoiles.';
    } else {
      texte = m.titre + ' décochée. Compteur : ' + t + ' étoiles.';
    }
    dire(texte);

    if (!complet) effacerPluie();
    if (complet && !avantComplet) lancerPluie();

    if (!m.fait || !enBoucle()) {
      // Décocher, ou mouvement réduit : le compteur change tout de suite
      montrerCompteur(t, true);
      return;
    }
    // Le compteur prend les étoiles à l'arrivée de l'étoile
    envoler(m, function () { montrerCompteur(total(), true); });
  }

  function remettreAZero() {
    vider(vols);
    effacerPluie();
    missions.forEach(function (m) {
      m.fait = false;
      m.li.classList.remove('fait'); m.li.classList.add('afaire');
      m.bouton.classList.remove('fait'); m.bouton.classList.add('afaire');
      m.bouton.setAttribute('aria-pressed', 'false');
    });
    if (compteur) compteur.getAnimations && compteur.getAnimations().forEach(function (a) { a.cancel(); });
    montrerCompteur(BASE, false);
    majEtat();
    dire('La démonstration recommence. Compteur : ' + BASE + ' étoiles.');
  }

  // Branchements : les boutons sont désactivés dans le HTML, sans JS la démo ne s'anime pas
  missions.forEach(function (m, i) {
    m.bouton.disabled = false;
    m.bouton.addEventListener('click', function () { basculer(i); });
  });
  if (recommencer) recommencer.addEventListener('click', remettreAZero);
  // Pause ou mouvement réduit en cours de route : les étoiles en vol et la pluie s'arrêtent, le compteur est juste
  if (MK.mouvement) {
    MK.mouvement.surChangement(function (d) {
      if (d.enBoucle) return;
      vider(vols);
      effacerPluie();
      montrerCompteur(total(), false);
    });
  }
  majEtat();
})();
