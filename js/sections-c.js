/* Sections 10 et 12 : toute la famille, confiance.
   - Famille (D'après Page-{1440,390}-3) : les micro-animations des tuiles se jouent au survol (CSS, ordinateur) ;
     ici, on pose la classe .joue une fois, quand la tuile entre à l'écran : toujours pour la tablette (la carte se pose),
     et pour les autres tuiles seulement sur un appareil sans survol (téléphone, tablette tactile).
   - Confiance : chaque icône se dessine au trait quand sa carte entre à l'écran (30 % visibles, une seule fois) ;
     le verset (Coran 31:18) apparaît ensuite, d'un bloc, en fondu. Aucune animation de mot.
   Sans JS, en pause ou en mouvement réduit : états finaux, tout est visible (le CSS retire les états « avant »). */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function survol() { return window.matchMedia ? window.matchMedia('(hover: hover)').matches : false; }
  var IO = 'IntersectionObserver' in window;

  /* ----- Section 10 : tuiles ----- */
  var tuiles = Array.prototype.slice.call(document.querySelectorAll('[data-tuile]'));
  if (tuiles.length && IO) {
    var vues = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        vues.unobserve(e.target);
        if (!enBoucle()) return;
        var nom = e.target.getAttribute('data-tuile');
        if (nom === 'tablette' || !survol()) e.target.classList.add('joue');
      });
    }, { threshold: 0.5 });
    tuiles.forEach(function (t) { vues.observe(t); });
  }

  /* ----- Section 12 : icônes au trait, puis verset ----- */
  var confiance = document.querySelector('[data-confiance]');
  if (!confiance) return;
  var cartes = Array.prototype.slice.call(confiance.querySelectorAll('[data-engagement]'));
  var verset = confiance.querySelector('[data-verset]');
  var DESSIN = 600, ECART = 120;         // durée du tracé et écart entre icônes (planche)
  var dessinees = 0, versetVu = false, versetPose = false, minuteries = [];

  function attendre(ms, fn) { minuteries.push(window.setTimeout(fn, ms)); }
  function poserVerset() {
    if (versetPose || !verset) return;
    versetPose = true;
    verset.classList.add('est-vu');
  }
  // Le verset attend la fin du tracé (jamais plus de ~1,6 s une fois à l'écran)
  function essayerVerset() { if (versetVu && dessinees >= cartes.length) attendre(150, poserVerset); }

  function toutMontrer() {
    minuteries.forEach(function (t) { window.clearTimeout(t); });
    minuteries = [];
    confiance.classList.remove('est-prete');
    cartes.forEach(function (c) { c.classList.add('est-dessinee'); });
    if (verset) verset.classList.add('est-vu');
  }

  // Section déjà à l'écran (ou passée) au chargement, ou ancre qui y mène (le saut vers l'ancre
  // n'a pas encore eu lieu quand ce script tourne) : rien ne s'efface puis ne revient
  var cible = null;
  try { cible = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { cible = null; }
  var parAncre = !!cible && (cible === confiance || confiance.contains(cible) ||
    !!(confiance.compareDocumentPosition(cible) & Node.DOCUMENT_POSITION_FOLLOWING));
  var dejaAtteinte = parAncre || confiance.getBoundingClientRect().top <= window.innerHeight;
  if (!IO || !enBoucle() || dejaAtteinte) { toutMontrer(); return; }
  confiance.classList.add('est-prete');

  var obsCartes = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obsCartes.unobserve(e.target);
      var k = parseInt(e.target.getAttribute('style').replace(/\D/g, '') || '0', 10) || 0;
      e.target.classList.add('est-dessinee');
      attendre(DESSIN + (window.innerWidth >= 900 ? k * ECART : 0), function () { dessinees += 1; essayerVerset(); });
    });
  }, { threshold: 0.3 });
  cartes.forEach(function (c) { obsCartes.observe(c); });

  if (verset) {
    var obsVerset = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        obsVerset.unobserve(e.target);
        versetVu = true;
        essayerVerset();
        attendre(1600, poserVerset);     // filet de sécurité : les icônes de la section sont au-dessus, déjà passées
      });
    }, { threshold: 0.3 });
    obsVerset.observe(verset);
  }

  // Pause ou mouvement réduit demandés en cours de route : tout s'affiche à l'état final
  document.addEventListener('mk:mouvement', function () { if (!enBoucle()) toutMontrer(); });
})();
