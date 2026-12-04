/* Réglages du site. Chargé en premier, dans <head>, sans defer.
   - ajoute la classe « js » sur <html> (sans elle, tout reste visible) ;
   - interrupteur Premium (D8 révisée) : allumé, les prix sont affichés. Le mettre à
     false masque tout ce qui est marqué data-premium-only (lien « Tarifs », tarifs,
     essai de 7 jours), si la sortie de Premium glissait après la publication ;
   - interrupteur App Store (D2) : vide, la page dit « Bientôt sur iPhone ». Y mettre
     l'adresse de la fiche (https://apps.apple.com/…) pose le badge App Store officiel
     avant celui de Google Play (gabarits <template data-app-store>) et retire les
     « Bientôt sur iPhone » (data-bientot-iphone). Sans JavaScript, le texte reste ;
   - interrupteur Sortie (D12) : false tant que l'app n'est pas publique sur Google Play.
     Le HTML montre alors l'état « avant la sortie » (data-avant-sortie) : les boutons
     mènent à la page Rejoindre, ni badge ni QR code du store. Le passer à true le jour
     de la sortie pose les badges, les QR codes et les boutons « Télécharger »
     (gabarits <template data-apres-sortie>, posés en tête de js/gabarit.js) ;
   - page Rejoindre (D12, js/rejoindre.js) :
       inscriptions : adresse du projet Supabase (https://<ref>.supabase.co) et sa clé
                      publique (« publishable » ou « anon », jamais la clé secrète).
                      Vides, le formulaire dit que les inscriptions ouvrent bientôt ;
       whatsapp     : lien d'invitation de la Communauté WhatsApp, donné après l'envoi ;
       pionnieres   : true tant qu'il reste des places de familles pionnières ; false
                      affiche « Complet » et retire la case du formulaire. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  MK.reglages = {
    premium: true,
    appStore: '',
    sortie: false,
    inscriptions: { adresse: 'https://lkdbrhejqbbeokouorkn.supabase.co', cle: 'sb_publishable_7yvTnsQVIlokGGpEksX2AA_UHRiVOje' },
    whatsapp: 'https://chat.whatsapp.com/ESvI5b8vR2NKOS6HiB1bmp',
    pionnieres: true
  };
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
