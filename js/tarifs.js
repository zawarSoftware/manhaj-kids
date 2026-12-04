/* Section 13 · Tarifs : interrupteur mensuel / annuel.
   - Annuel sélectionné par défaut (HTML). Bouton à bascule en radiogroupe : clic, toucher, flèches, Début, Fin.
   - Les prix changent par un fondu croisé (CSS) ; les deux blocs occupent la même cellule, la hauteur des cartes ne bouge pas.
   - Le changement choisi par le visiteur est annoncé dans une zone « status » (vide au chargement).
   La respiration de la carte Premium est purement CSS (arrêtée par la pause, le mouvement réduit et le survol). */
(function () {
  'use strict';
  var racine = document.querySelector('[data-tarifs]');
  if (!racine) return;
  var inter = racine.querySelector('[data-inter]');
  if (!inter) return;
  var options = Array.prototype.slice.call(inter.querySelectorAll('[role="radio"]'));
  var prix = Array.prototype.slice.call(racine.querySelectorAll('[data-prix]'));
  var annonce = racine.querySelector('[data-periode-annonce]');
  var ANNONCES = {
    annuel: 'Annuel : 34,99 € par an, soit 2,92 € par mois.',
    mensuel: 'Mensuel : 4,99 € par mois.'
  };

  function choisir(nom, deplacerFocus, annoncer) {
    inter.setAttribute('data-periode', nom);
    options.forEach(function (o) {
      var actif = o.getAttribute('data-choix') === nom;
      o.setAttribute('aria-checked', actif ? 'true' : 'false');
      o.setAttribute('tabindex', actif ? '0' : '-1');
      if (actif && deplacerFocus) o.focus();
    });
    prix.forEach(function (p) {
      var actif = p.getAttribute('data-prix') === nom;
      p.classList.toggle('est-actif', actif);
      p.setAttribute('aria-hidden', actif ? 'false' : 'true');
    });
    if (annoncer && annonce) annonce.textContent = ANNONCES[nom];
  }

  options.forEach(function (o, k) {
    o.addEventListener('click', function () { choisir(o.getAttribute('data-choix'), false, true); });
    o.addEventListener('keydown', function (ev) {
      var cible = -1;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') cible = (k + 1) % options.length;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') cible = (k + options.length - 1) % options.length;
      else if (ev.key === 'Home') cible = 0;
      else if (ev.key === 'End') cible = options.length - 1;
      if (cible < 0) return;
      ev.preventDefault();
      choisir(options[cible].getAttribute('data-choix'), true, true);
    });
  });
  choisir('annuel', false, false);

  // Boutons des cartes (note de Page-1440-3) : Google Play sur téléphone (lien du HTML, aussi sans JS) ;
  // sur ordinateur, là où le QR code est affiché (900 px et plus), ancre vers le dernier appel.
  // Avant la sortie (D12), ces boutons sont encore dans leurs gabarits et la liste est vide : ceux du HTML mènent
  // à la page Rejoindre et ne bougent pas.
  var STORE = 'https://play.google.com/store/apps/details?id=com.manhajkids.app';
  var boutons = Array.prototype.slice.call(racine.querySelectorAll('[data-vers-store]'));
  if (boutons.length && window.matchMedia) {
    var ordinateur = window.matchMedia('(min-width: 900px)');
    var majBoutons = function () {
      boutons.forEach(function (b) { b.setAttribute('href', ordinateur.matches ? '#telecharger' : STORE); });
    };
    majBoutons();
    if (ordinateur.addEventListener) ordinateur.addEventListener('change', majBoutons);
    else if (ordinateur.addListener) ordinateur.addListener(majBoutons);
  }
})();
