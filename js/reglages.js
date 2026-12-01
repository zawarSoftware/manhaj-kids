/* Réglages du site. Chargé en premier, dans <head>, sans defer.
   - ajoute la classe « js » sur <html> (sans elle, tout reste visible) ;
   - interrupteur Premium (D8 révisée) : allumé, les prix sont affichés. Le mettre à
     false masque tout ce qui est marqué data-premium-only (lien « Tarifs », tarifs,
     essai de 7 jours), si la sortie de Premium glissait après la publication ;
   - interrupteur App Store (D2) : vide, la page dit « Bientôt sur iPhone ». Y mettre
     l'adresse de la fiche (https://apps.apple.com/…) pose le badge App Store officiel
     avant celui de Google Play (gabarits <template data-app-store>) et retire les
     « Bientôt sur iPhone » (data-bientot-iphone). Sans JavaScript, le texte reste. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  MK.reglages = { premium: true, appStore: '' };
  var html = document.documentElement;
  html.classList.add('js');
  html.setAttribute('data-premium', MK.reglages.premium ? 'on' : 'off');

  if (MK.reglages.appStore) {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('template[data-app-store]').forEach(function (gabarit) {
        var badge = gabarit.content.firstElementChild.cloneNode(true);
        badge.href = MK.reglages.appStore;
        gabarit.replaceWith(badge);
      });
      document.querySelectorAll('[data-bientot-iphone]').forEach(function (texte) { texte.remove(); });
    });
  }
})();
