/* Section 7 « Toute la famille » et rangée « Nos engagements » du dernier appel (lot 3, D14).
   - Famille (D'après Page-{1440,390}-3) : les micro-animations des tuiles se jouent au survol (CSS, ordinateur) ;
     ici, on pose la classe .joue une fois, quand la tuile entre à l'écran : toujours pour la tablette (la carte se pose),
     et pour l'autre tuile seulement sur un appareil sans survol (téléphone, tablette tactile).
   - Engagements : chaque icône se dessine au trait quand elle entre à l'écran (30 % visibles, une seule fois ;
     écart de 120 ms entre icônes sur ordinateur, posé par le CSS). Le verset vit désormais dans le panneau Prières.
   Sans JS, en pause ou en mouvement réduit : états finaux, tout est visible (le CSS retire les états « avant »). */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function survol() { return window.matchMedia ? window.matchMedia('(hover: hover)').matches : false; }
  var IO = 'IntersectionObserver' in window;

  /* ----- Section 7 : tuiles ----- */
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

  /* ----- Nos engagements (rangée du dernier appel, section 11) : icônes au trait ----- */
  var engagements = document.querySelector('[data-confiance]');
  if (!engagements) return;
  var cartes = Array.prototype.slice.call(engagements.querySelectorAll('[data-engagement]'));

  function toutMontrer() {
    engagements.classList.remove('est-prete');
    cartes.forEach(function (c) { c.classList.add('est-dessinee'); });
  }

  // Rangée déjà à l'écran (ou passée) au chargement, ou ancre qui y mène (le saut vers l'ancre
  // n'a pas encore eu lieu quand ce script tourne) : rien ne s'efface puis ne revient
  var cible = null;
  try { cible = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { cible = null; }
  var parAncre = !!cible && (cible === engagements || engagements.contains(cible) ||
    !!(engagements.compareDocumentPosition(cible) & Node.DOCUMENT_POSITION_FOLLOWING));
  var dejaAtteinte = parAncre || engagements.getBoundingClientRect().top <= window.innerHeight;
  if (!IO || !enBoucle() || dejaAtteinte) { toutMontrer(); return; }
  engagements.classList.add('est-prete');

  var obsCartes = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obsCartes.unobserve(e.target);
      e.target.classList.add('est-dessinee');
    });
  }, { threshold: 0.3 });
  cartes.forEach(function (c) { obsCartes.observe(c); });

  // Pause ou mouvement réduit demandés en cours de route : tout s'affiche à l'état final
  document.addEventListener('mk:mouvement', function () { if (!enBoucle()) toutMontrer(); });
})();
