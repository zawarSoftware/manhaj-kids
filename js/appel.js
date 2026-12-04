/* Barre d'appel (lot 1) : en bas de l'écran, sur téléphone et tablette (moins de 900 px).
   Elle s'ouvre sur l'offre et le bouton « Rejoindre » une fois passé le bouton du haut (.accueil__stores), et se replie
   sur le seul bouton « Pause des animations » tant qu'un autre appel est à l'écran : l'offre pionnière du haut,
   un rappel, les boutons des tarifs, le dernier appel ou le pied de page. Elle ne double jamais un bouton visible.
   Sans IntersectionObserver ou sans JS : la pause seule, comme avant. Styles : css/appel.css. */
(function () {
  'use strict';
  var appel = document.querySelector('[data-appel]');
  var offre = appel && appel.querySelector('[data-appel-offre]');
  var depart = document.querySelector('.accueil__stores');
  if (!appel || !offre || !depart || !('IntersectionObserver' in window) || !window.matchMedia) return;

  var etroit = window.matchMedia('(max-width: 899px)');
  var CACHES = '.accueil__pionniere, .rappel, .offre__bouton, .offre__pionniere, .dernier, .pied';
  var passe = false;          // le bouton du haut est au-dessus de l'écran
  var visibles = [];          // autres appels à l'écran
  var ouverte = false;

  var instant = function () {
    var m = window.MK && MK.mouvement;
    return !m || m.reduit() || m.enPause();
  };

  var maj = function () {
    var voulue = etroit.matches && passe && visibles.length === 0;
    if (voulue === ouverte) return;
    ouverte = voulue;
    appel.classList.remove('vient-de-fermer');
    if (voulue) {
      appel.classList.remove('se-ferme');
      appel.classList.add('est-ouverte');
    } else if (instant() || !etroit.matches) {
      appel.classList.remove('se-ferme', 'est-ouverte');
    } else {
      appel.classList.add('se-ferme');
    }
  };

  appel.addEventListener('animationend', function (ev) {
    if (ev.target !== appel) return;
    if (appel.classList.contains('se-ferme')) {
      appel.classList.remove('se-ferme', 'est-ouverte');
      if (!instant()) appel.classList.add('vient-de-fermer');
    } else {
      appel.classList.remove('vient-de-fermer');
    }
  });

  new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) { passe = !e.isIntersecting && e.boundingClientRect.top < 0; });
    maj();
  }).observe(depart);

  var suivi = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      var i = visibles.indexOf(e.target);
      if (e.isIntersecting && i === -1) visibles.push(e.target);
      else if (!e.isIntersecting && i !== -1) visibles.splice(i, 1);
    });
    maj();
  });
  Array.prototype.forEach.call(document.querySelectorAll(CACHES), function (el) { suivi.observe(el); });

  var surLargeur = function () { maj(); };
  if (etroit.addEventListener) etroit.addEventListener('change', surLargeur);
  else if (etroit.addListener) etroit.addListener(surLargeur);
})();
