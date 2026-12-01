/* Section 16 · Dernier appel : les étoiles du ciel s'allument une à une quand la section entre à 30 % dans l'écran
   (une seule fois). Le scintillement et le flottement du croissant sont en CSS.
   États « avant animation » (.est-prete) posés seulement si la section est encore sous l'écran ET pas visée par l'ancre
   de l'URL ; sans JS, en pause ou en mouvement réduit : ciel déjà allumé, rien ne bouge. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var section = document.querySelector('[data-dernier]');
  if (!section) return;

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function toutAllumer() {
    section.classList.remove('est-prete');
    section.classList.add('est-allumee');
  }

  var cible = null;
  try { cible = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { cible = null; }
  var parAncre = !!cible && (cible === section || section.contains(cible) ||
    !!(section.compareDocumentPosition(cible) & Node.DOCUMENT_POSITION_FOLLOWING));
  var dejaAtteinte = parAncre || section.getBoundingClientRect().top <= window.innerHeight * 0.7;
  if (!('IntersectionObserver' in window) || !enBoucle() || dejaAtteinte) { toutAllumer(); return; }

  section.classList.add('est-prete');
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.disconnect();
      // laisse un cadre au navigateur pour peindre l'état « éteint » avant l'allumage
      window.requestAnimationFrame(function () { section.classList.add('est-allumee'); });
    });
  }, { threshold: 0.3 });
  obs.observe(section);

  // Pause ou mouvement réduit demandés en cours de route : tout est allumé
  document.addEventListener('mk:mouvement', function () { if (!enBoucle()) toutAllumer(); });
})();
