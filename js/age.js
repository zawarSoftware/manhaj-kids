/* Section 11 « Pour chaque âge » : sélecteur d'âge (3-5 · 6-8 · 9-12 · Ado).
   Onglets accessibles : rôle tablist / tab / tabpanel, aria-selected, aria-controls, tabindex itinérant
   (un seul onglet dans l'ordre de tabulation), flèches gauche et droite (en boucle), Début et Fin.
   Choisir un âge : la pastille glisse, le téléphone change de journée (l'ancien écran s'efface, le nouveau
   glisse de 16 px dans le sens de l'onglet) et la carte de texte change en fondu croisé.
   Les hauteurs ne bougent pas : les quatre cartes de texte sont empilées dans la même case (voir css/sections-c.css).
   Mouvement réduit et pause : le CSS ramène tout à des fondus de 150 ms, sans glissement. */
(function () {
  'use strict';
  var racine = document.querySelector('[data-ages]');
  if (!racine) return;

  var liste = racine.querySelector('[data-ages-onglets]');
  var onglets = Array.prototype.slice.call(racine.querySelectorAll('[role="tab"]'));
  var panneaux = Array.prototype.slice.call(racine.querySelectorAll('[role="tabpanel"]'));
  var ecrans = Array.prototype.slice.call(racine.querySelectorAll('[data-age-ecran]'));
  var telephone = racine.querySelector('[data-ages-tel]');
  if (!liste || onglets.length < 2) return;

  var courant = 0;
  onglets.forEach(function (o, i) { if (o.getAttribute('aria-selected') === 'true') courant = i; });

  function choisir(i, focus) {
    courant = i;
    liste.style.setProperty('--onglet', String(i));
    onglets.forEach(function (o, k) {
      var actif = k === i;
      o.setAttribute('aria-selected', actif ? 'true' : 'false');
      o.setAttribute('tabindex', actif ? '0' : '-1');
      o.classList.toggle('est-choisi', actif);
    });
    panneaux.forEach(function (p, k) { p.classList.toggle('est-choisi', k === i); });
    ecrans.forEach(function (e, k) {
      e.classList.toggle('est-choisi', k === i);
      e.classList.toggle('avant', k < i);
    });
    if (telephone) telephone.setAttribute('aria-label', onglets[i].getAttribute('data-tel-label') || '');
    if (focus) onglets[i].focus();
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

  // État de départ : 6-8 ans (le HTML l'affiche déjà ; on aligne les classes et l'indicateur)
  choisir(courant, false);
})();
