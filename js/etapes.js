/* Section 3 : le téléphone change d'écran avec l'étape (question, « Le plan de Maryam », célébration).
   - Ordinateur : l'écran suit l'étape qui passe au milieu de la fenêtre (le téléphone reste en place).
   - Téléphone : sélecteur d'étape, et un seul changement automatique (vers « Le plan ») quand le téléphone arrive à l'écran.
   - Pastilles : s'allument une fois quand la lecture les atteint ; celle de l'écran affiché est ambre.
   - Mouvement réduit ou pause : pas de changement automatique, toutes les pastilles allumées.
   Utilise MK.telephone.afficher (js/telephone.js). */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var tel = document.querySelector('[data-telephone-etapes]');
  var liste = document.querySelector('[data-etapes]');
  if (!tel || !liste || !MK.telephone) return;

  var etapes = Array.prototype.slice.call(liste.querySelectorAll('[data-etape]'));
  var noms = etapes.map(function (e) { return e.getAttribute('data-etape'); });
  var boutons = Array.prototype.slice.call(document.querySelectorAll('[data-selecteur] [data-vers]'));
  var large = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: true };
  var courant = null;
  var choisi = false;   // le visiteur a utilisé le sélecteur : plus de changement automatique

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }

  function allumerJusqua(i) {
    for (var k = 0; k <= i && k < etapes.length; k++) etapes[k].classList.add('est-allumee');
  }

  function montrer(nom) {
    if (nom === courant || noms.indexOf(nom) === -1) return;
    courant = nom;
    MK.telephone.afficher(tel, nom);
    var ecran = tel.querySelector('.ecran[data-ecran="' + nom + '"]');
    if (ecran && ecran.getAttribute('data-libelle')) tel.setAttribute('aria-label', ecran.getAttribute('data-libelle'));
    var i = noms.indexOf(nom);
    etapes.forEach(function (e, k) { e.classList.toggle('est-courante', k === i); });
    boutons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vers') === nom ? 'true' : 'false'); });
    allumerJusqua(i);
  }

  // Départ : la première étape
  montrer(noms[0]);

  // Sélecteur (téléphone)
  boutons.forEach(function (b) {
    b.addEventListener('click', function () { choisi = true; montrer(b.getAttribute('data-vers')); });
  });

  if (!('IntersectionObserver' in window)) {
    etapes.forEach(function (e) { e.classList.add('est-allumee'); });
    return;
  }

  // Ordinateur : l'étape qui passe dans la bande centrale de la fenêtre décide de l'écran
  var bande = new IntersectionObserver(function (entrees) {
    if (!large.matches) return;
    entrees.forEach(function (e) {
      if (e.isIntersecting) montrer(e.target.getAttribute('data-etape'));
    });
  }, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });
  etapes.forEach(function (e) { bande.observe(e); });

  // Pastilles : allumées quand la lecture (80 % de la hauteur) les atteint, une fois
  var lecture = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('est-allumee');
      lecture.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -20% 0px', threshold: 0 });
  etapes.forEach(function (e) { lecture.observe(e); });

  // Téléphone : un seul changement automatique, quand l'écran du téléphone est bien visible
  var auto = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      auto.disconnect();
      if (large.matches) return;
      window.setTimeout(function () {
        if (!choisi && enBoucle() && courant === noms[0]) montrer(noms[1]);
      }, 700);
    });
  }, { threshold: 0.6 });
  auto.observe(tel);

  // Mouvement réduit ou pause : toutes les pastilles sont allumées
  function toutAllumer() { if (!enBoucle()) etapes.forEach(function (e) { e.classList.add('est-allumee'); }); }
  toutAllumer();
  if (MK.mouvement) MK.mouvement.surChangement(toutAllumer);
})();
