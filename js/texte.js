/* Pages de texte : sommaire déplié sur grand écran, replié sur téléphone, et section courante repérée au défilement. */
(function () {
  'use strict';
  var details = document.querySelector('details.sommaire');
  if (!details) return;

  var large = window.matchMedia('(min-width: 1100px)');
  var regler = function () { details.open = large.matches; };
  regler();
  if (large.addEventListener) large.addEventListener('change', regler);

  /* Section courante : aria-current sur le lien du sommaire dont le titre vient de passer sous la barre. */
  var liens = Array.prototype.slice.call(details.querySelectorAll('a[href^="#"]'));
  var titres = liens.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var courant = -1;
  var maj = function () {
    var limite = 140, trouve = 0;
    titres.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= limite) trouve = i; });
    if (trouve === courant) return;
    courant = trouve;
    liens.forEach(function (a, i) {
      if (i === trouve) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  };
  var enAttente = false;
  window.addEventListener('scroll', function () {
    if (!enAttente) { enAttente = true; window.requestAnimationFrame(function () { enAttente = false; maj(); }); }
  }, { passive: true });
  maj();
  window.addEventListener('load', maj);
  window.addEventListener('hashchange', function () { window.requestAnimationFrame(maj); });
})();
