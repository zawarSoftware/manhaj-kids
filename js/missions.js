/* Section 5 : les badges se dévoilent un à un, la jauge de niveau se remplit (une seule fois, au défilement).
   - Badges : grille visible à 50 % ; cascade de 120 ms (ordinateur) ou de 80 ms par ligne (téléphone) ; échelle .6 → 1 et fondu (CSS).
   - Jauge : se remplit de 20 à 34 étoiles (47 % du palier), 900 ms (700 ms sur téléphone).
   - Mouvement réduit ou pause : tout est déjà à son état final (le CSS l'impose) ; ici, on ne fait que marquer l'état.
   - Sans JS : badges et jauge sont déjà à leur état final. */
(function () {
  'use strict';
  var grille = document.querySelector('[data-badges]');
  var jauge = document.querySelector('[data-jauge]');
  if (!grille && !jauge) return;

  function etroit() { return window.matchMedia ? !window.matchMedia('(min-width: 900px)').matches : false; }

  function devoiler() {
    if (!grille) return;
    var badges = Array.prototype.slice.call(grille.querySelectorAll('.badge'));
    var etr = etroit();
    badges.forEach(function (b, i) {
      b.style.setProperty('--delai', (etr ? Math.floor(i / 3) * 80 : i * 120) + 'ms');
    });
    grille.classList.add('est-devoile');
  }
  function remplir() { if (jauge) jauge.classList.add('est-remplie'); }

  if (!('IntersectionObserver' in window)) { devoiler(); remplir(); return; }

  function observer(el, seuil, action) {
    if (!el) return;
    var o = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        o.disconnect();
        action();
      });
    }, { threshold: seuil });
    o.observe(el);
  }
  observer(grille, 0.5, devoiler);
  observer(jauge, 0.9, remplir);
})();
