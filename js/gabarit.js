/* Gabarit : barre qui s'affine au défilement, menu plein écran mobile, entrées au défilement. */
(function () {
  'use strict';
  var html = document.documentElement;

  /* ----- Premium (D8) : le contenu réservé vit dans <template data-premium-only>, absent du texte rendu.
     Le jour où MK.reglages.premium passe à true, chaque gabarit est remplacé par son contenu. ----- */
  if (window.MK && MK.reglages && MK.reglages.premium) {
    Array.prototype.forEach.call(document.querySelectorAll('template[data-premium-only]'), function (t) {
      t.parentNode.replaceChild(t.content.cloneNode(true), t);
    });
  }

  /* ----- Sortie (D12) : avant la sortie, le HTML montre les éléments data-avant-sortie (boutons vers la page
     Rejoindre) ; badges, QR codes et boutons du store attendent dans <template data-apres-sortie>. Le jour où
     MK.reglages.sortie passe à true, les gabarits sont posés et l'état « avant » retiré. En tête de fichier :
     js/tarifs.js (defer, après celui-ci) et les badges App Store de js/reglages.js (DOMContentLoaded) trouvent
     ainsi les éléments définitifs. ----- */
  if (window.MK && MK.reglages && MK.reglages.sortie) {
    Array.prototype.forEach.call(document.querySelectorAll('template[data-apres-sortie]'), function (t) {
      t.parentNode.replaceChild(t.content.cloneNode(true), t);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-avant-sortie]'), function (el) {
      el.parentNode.removeChild(el);
    });
  }

  /* ----- D'où vient le visiteur (lot 2) : ?depuis=instagram dans le lien d'une bio. Gardé le temps de la visite
     (sessionStorage, jamais envoyé ailleurs), pour cocher la bonne tuile « Comment avez-vous connu Manhaj Kids ? »
     de la page Rejoindre, même après un passage par l'accueil. Le visiteur peut toujours la changer.
     MK.depuis() -> instagram, tiktok, youtube, whatsapp, proche, autre, ou '' ----- */
  var SOURCES = { instagram: 'instagram', insta: 'instagram', ig: 'instagram', tiktok: 'tiktok', tt: 'tiktok',
    youtube: 'youtube', yt: 'youtube', whatsapp: 'whatsapp', wa: 'whatsapp', proche: 'proche', autre: 'autre' };
  var CLE_DEPUIS = 'mk-depuis';
  var lue = '';
  try { lue = (new URLSearchParams(window.location.search).get('depuis') || '').trim().toLowerCase(); } catch (e) { /* vieux navigateur */ }
  if (SOURCES[lue]) {
    try { window.sessionStorage.setItem(CLE_DEPUIS, SOURCES[lue]); } catch (e) { /* stockage indisponible */ }
  }
  window.MK = window.MK || {};
  MK.depuis = function () {
    if (SOURCES[lue]) return SOURCES[lue];
    try { return SOURCES[window.sessionStorage.getItem(CLE_DEPUIS)] || ''; } catch (e) { return ''; }
  };

  /* ----- Barre : plus fine et opaque dès qu'on défile ----- */
  var barre = document.querySelector('[data-barre]');
  if (barre) {
    var enAttente = false;
    var maj = function () {
      enAttente = false;
      barre.classList.toggle('est-defile', window.scrollY > 24);
    };
    window.addEventListener('scroll', function () {
      if (!enAttente) { enAttente = true; window.requestAnimationFrame(maj); }
    }, { passive: true });
    maj();
  }

  /* ----- Menu plein écran : Échap ferme et rend le focus, le focus reste piégé dedans ----- */
  var bouton = document.querySelector('[data-menu-bouton]');
  var menu = document.querySelector('[data-menu]');
  if (bouton && menu) {
    var ouvert = false;
    var focalisables = function () {
      var liste = menu.querySelectorAll('a[href], button:not([disabled])');
      return [bouton].concat(Array.prototype.slice.call(liste));
    };
    var definir = function (valeur) {
      ouvert = valeur;
      menu.classList.toggle('est-ouvert', ouvert);
      if (barre) barre.classList.toggle('menu-ouvert', ouvert);
      document.body.classList.toggle('menu-bloque', ouvert);
      bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      bouton.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      if (ouvert) {
        var premier = menu.querySelector('a[href]');
        if (premier) premier.focus();
      } else {
        bouton.focus();
      }
    };
    bouton.addEventListener('click', function () { definir(!ouvert); });
    menu.addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest('a')) definir(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (!ouvert) return;
      if (ev.key === 'Escape') { ev.preventDefault(); definir(false); return; }
      if (ev.key !== 'Tab') return;
      var liste = focalisables();
      var premier = liste[0], dernier = liste[liste.length - 1];
      if (ev.shiftKey && document.activeElement === premier) { ev.preventDefault(); dernier.focus(); }
      else if (!ev.shiftKey && document.activeElement === dernier) { ev.preventDefault(); premier.focus(); }
      else if (liste.indexOf(document.activeElement) === -1) { ev.preventDefault(); premier.focus(); }
    });
    // Si l'écran s'élargit, le menu n'a plus lieu d'être ouvert
    if (window.matchMedia) {
      var large = window.matchMedia('(min-width: 900px)');
      var surLargeur = function (ev) {
        if (ev.matches && ouvert) {
          ouvert = false;
          menu.classList.remove('est-ouvert');
          if (barre) barre.classList.remove('menu-ouvert');
          document.body.classList.remove('menu-bloque');
          bouton.setAttribute('aria-expanded', 'false');
          bouton.setAttribute('aria-label', 'Ouvrir le menu');
        }
      };
      if (large.addEventListener) large.addEventListener('change', surLargeur);
    }
  }

  /* ----- Entrées au défilement : une seule fois, cascade de 60 ms dans un même groupe ----- */
  var elements = Array.prototype.slice.call(document.querySelectorAll('.entree'));
  elements.forEach(function (el) {
    var parent = el.parentElement;
    if (!parent) return;
    var freres = Array.prototype.filter.call(parent.children, function (c) { return c.classList.contains('entree'); });
    el.style.setProperty('--i', String(Math.min(freres.indexOf(el), 8)));
  });
  if (!('IntersectionObserver' in window)) {
    elements.forEach(function (el) { el.classList.add('est-visible'); });
  } else {
    var observateur = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('est-visible'); observateur.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    elements.forEach(function (el) { observateur.observe(el); });
  }
})();
