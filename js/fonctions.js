/* Section 5 « Dans l'application » (lot 3, D14) : quatre onglets, Missions, Prières, Coran, Trésor.
   Onglets accessibles comme « Pour chaque âge » (js/age.js) : rôles tablist / tab / tabpanel, aria-selected, tabindex itinérant,
   flèches (en boucle), Début et Fin. Un seul panneau affiché (classe est-choisie, css/fonctions.css).
   - Les ancres #missions #prieres #coran #tresor (anciennes sections) choisissent leur onglet, au chargement et ensuite.
   - « Ensuite : … » en bas d'un panneau choisit le suivant et ramène les onglets à l'écran.
   - Chaque choix prévient les scènes (événement mk:fonction, js/sections-b.js) et le sentier (MK.chemin.recalculer) :
     la hauteur de la section change avec le panneau.
   Sans JS : pas d'onglets, les quatre panneaux se suivent (css/fonctions.css). */
(function () {
  'use strict';
  var racine = document.querySelector('[data-fonctions]');
  if (!racine) return;
  var liste = racine.querySelector('[data-fonctions-onglets]');
  var onglets = Array.prototype.slice.call(racine.querySelectorAll('[role="tab"]'));
  if (!liste || onglets.length < 2) return;
  var panneaux = onglets.map(function (o) { return document.getElementById(o.getAttribute('aria-controls')); });
  var noms = onglets.map(function (o) { return o.getAttribute('aria-controls'); });
  var courant = -1;

  function instant() {
    var m = window.MK && MK.mouvement;
    return !m || m.reduit() || m.enPause();
  }

  function choisir(i, focus) {
    if (i < 0 || i >= onglets.length) return;
    var change = i !== courant;
    courant = i;
    liste.style.setProperty('--onglet', String(i));
    onglets.forEach(function (o, k) {
      var actif = k === i;
      o.setAttribute('aria-selected', actif ? 'true' : 'false');
      o.setAttribute('tabindex', actif ? '0' : '-1');
      o.classList.toggle('est-choisi', actif);
    });
    panneaux.forEach(function (p, k) { if (p) p.classList.toggle('est-choisie', k === i); });
    if (focus) onglets[i].focus();
    if (!change) return;
    document.dispatchEvent(new CustomEvent('mk:fonction', { detail: { nom: noms[i] } }));
    if (window.MK && MK.chemin && MK.chemin.recalculer) MK.chemin.recalculer();
  }

  onglets.forEach(function (o, i) {
    o.addEventListener('click', function () { choisir(i, false); });
    o.addEventListener('keydown', function (ev) {
      var cible = null, n = onglets.length;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') cible = (i + 1) % n;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') cible = (i - 1 + n) % n;
      else if (ev.key === 'Home') cible = 0;
      else if (ev.key === 'End') cible = n - 1;
      if (cible === null) return;
      ev.preventDefault();
      choisir(cible, true);
    });
  });

  // Ramène les onglets en haut de l'écran (sous la barre) quand le panneau change depuis le bas de la page
  function ramener() {
    var barre = document.querySelector('[data-barre]');
    var haut = (barre ? barre.getBoundingClientRect().height : 0) + 16;
    var y = liste.getBoundingClientRect().top + window.scrollY - haut;
    window.scrollTo({ top: Math.max(0, y), behavior: instant() ? 'auto' : 'smooth' });
  }

  // « Ensuite : … »
  Array.prototype.forEach.call(racine.querySelectorAll('[data-fonction-vers]'), function (b) {
    b.addEventListener('click', function () {
      var i = noms.indexOf(b.getAttribute('data-fonction-vers'));
      if (i === -1) return;
      choisir(i, false);
      try { onglets[i].focus({ preventScroll: true }); } catch (e) { onglets[i].focus(); }
      ramener();
    });
  });

  // Ancres des anciennes sections : #missions, #prieres, #coran, #tresor
  function depuisAncre(defiler) {
    var nom = '';
    try { nom = decodeURIComponent(location.hash.slice(1)); } catch (e) { nom = ''; }
    var i = noms.indexOf(nom);
    if (i === -1) return false;
    choisir(i, false);
    // Même arrêt que le saut du navigateur vers l'ancre (scroll-margin-top du panneau) : les deux ne se contrarient pas
    if (defiler && panneaux[i]) panneaux[i].scrollIntoView({ behavior: instant() ? 'auto' : 'smooth' });
    return true;
  }
  window.addEventListener('hashchange', function () { depuisAncre(true); });

  // Page ouverte sur l'ancre d'un panneau : le navigateur y défile lui-même, mais il calcule l'arrivée avant que
  // les polices soient chargées (le texte au-dessus raccourcit ensuite, le panneau finit sous la barre). Une fois
  // le défilement fini et les polices prêtes, on recale le panneau une fois, sauf si le visiteur a déjà bougé.
  function recalerApresArrivee(i) {
    var bouge = false, fini = false, attente = 0;
    var marque = function () { bouge = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) {
      window.addEventListener(t, marque, { once: true, passive: true });
    });
    function recaler() {
      if (fini) return;
      fini = true;
      window.removeEventListener('scroll', surDefil);
      if (bouge || courant !== i || !panneaux[i]) return;
      var marge = parseFloat(window.getComputedStyle(panneaux[i]).scrollMarginTop) || 0;
      if (Math.abs(panneaux[i].getBoundingClientRect().top - marge) <= 2) return;
      try { panneaux[i].scrollIntoView({ behavior: instant() ? 'instant' : 'smooth' }); } catch (e) { panneaux[i].scrollIntoView(true); }
    }
    function pret() {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(recaler);
      else recaler();
    }
    function surDefil() { window.clearTimeout(attente); attente = window.setTimeout(pret, 200); }
    window.addEventListener('scroll', surDefil, { passive: true });
    attente = window.setTimeout(pret, 600);
  }

  var depart = 0;
  onglets.forEach(function (o, k) { if (o.getAttribute('aria-selected') === 'true') depart = k; });
  // Au chargement : le navigateur saute lui-même vers le panneau une fois qu'il est affiché
  if (depuisAncre(false)) recalerApresArrivee(courant);
  else choisir(depart, false);
})();
