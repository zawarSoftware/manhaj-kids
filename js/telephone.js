/* Téléphone dessiné : boucles animées des écrans et changement d'écran (voir css/telephone.css).
   API pour T4 à T7 :
     MK.telephone.afficher(telephone, 'nom')  -> montre l'écran [data-ecran="nom"] (fondu), cache les autres
     MK.telephone.enregistrer(telephone)      -> prend en charge un téléphone ajouté après le chargement
   Boucles : tout .telephone[data-telephone-boucle] est suivi automatiquement.
     - Une seule grande animation à la fois : parmi les téléphones à l'écran (30 % visibles au moins),
       seul le plus visible boucle (classe est-en-boucle) ; les autres attendent (est-suspendu).
     - Hors de l'écran, la boucle se met en pause, puis reprend là où elle en était.
     - Pause des animations ou mouvement réduit : plus de boucle, l'écran montre son état fixe (« après »).
   Envol : dans un écran, un élément [data-envol] vole vers l'élément [data-envol-cible] du même écran ;
     le vecteur est calculé ici (variables --vol-x et --vol-y, en pixels « téléphone »). */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var telephones = [];
  var ratios = [];
  var SEUIL = 0.3;

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }

  // Position d'un élément dans son écran, en pixels « téléphone », sans tenir compte des transformations
  function position(el, ecran) {
    var x = 0, y = 0;
    while (el && el !== ecran) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }

  // Vecteur de l'étoile qui s'envole vers la pastille (de son centre vers le début de la pastille)
  function calculerEnvols(tel) {
    Array.prototype.forEach.call(tel.querySelectorAll('.ecran'), function (ecran) {
      var cible = ecran.querySelector('[data-envol-cible]');
      if (!cible || !cible.offsetWidth) return;
      var pc = position(cible, ecran);
      Array.prototype.forEach.call(ecran.querySelectorAll('[data-envol]'), function (el) {
        var pe = position(el, ecran);
        var dx = pc.x + 20 - (pe.x + el.offsetWidth / 2);
        var dy = pc.y + cible.offsetHeight / 2 - (pe.y + el.offsetHeight / 2);
        el.style.setProperty('--vol-x', dx.toFixed(1) + 'px');
        el.style.setProperty('--vol-y', dy.toFixed(1) + 'px');
      });
    });
  }

  function arbitrer() {
    var meilleur = null, max = SEUIL;
    telephones.forEach(function (t, i) {
      if (ratios[i] >= max) { max = ratios[i]; meilleur = t; }
    });
    var tourne = enBoucle();
    telephones.forEach(function (t) {
      if (!tourne) { t.classList.remove('est-en-boucle', 'est-suspendu'); return; }
      if (t === meilleur) {
        if (!t.classList.contains('est-en-boucle')) { calculerEnvols(t); t.classList.add('est-en-boucle'); }
        t.classList.remove('est-suspendu');
      } else if (t.classList.contains('est-en-boucle')) {
        t.classList.add('est-suspendu');
      }
    });
  }

  var observateur = window.IntersectionObserver ? new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      var i = telephones.indexOf(e.target);
      if (i !== -1) ratios[i] = e.isIntersecting ? e.intersectionRatio : 0;
    });
    arbitrer();
  }, { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1] }) : null;

  function enregistrer(tel) {
    if (!tel || telephones.indexOf(tel) !== -1) return;
    telephones.push(tel);
    ratios.push(0);
    if (observateur) observateur.observe(tel);
  }

  function afficher(tel, nom) {
    if (!tel) return;
    Array.prototype.forEach.call(tel.querySelectorAll('.ecran[data-ecran]'), function (ecran) {
      var actif = ecran.getAttribute('data-ecran') === nom;
      if (actif && ecran.hidden) {
        ecran.hidden = false;
        ecran.classList.remove('ecran--entre');
        void ecran.offsetWidth;   // relance le fondu
        ecran.classList.add('ecran--entre');
      } else if (!actif) {
        ecran.hidden = true;
      }
    });
    calculerEnvols(tel);
  }

  MK.telephone = { afficher: afficher, enregistrer: enregistrer };

  // Sans IntersectionObserver, pas de boucle : l'état fixe reste affiché
  Array.prototype.forEach.call(document.querySelectorAll('.telephone[data-telephone-boucle]'), enregistrer);
  if (MK.mouvement) MK.mouvement.surChangement(arbitrer);
  // Les polices changent la mise en page de l'écran : on recalcule l'envol une fois qu'elles sont là
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { telephones.forEach(calculerEnvols); });
})();
