/* Section 15 · Questions : une seule réponse ouverte à la fois.
   <details name="faq"> le fait déjà dans les navigateurs récents ; ce script rend la même chose partout ailleurs.
   Clavier : Entrée ou Espace sur la question, comme tout <summary>. */
(function () {
  'use strict';
  var faq = document.querySelector('[data-faq]');
  if (!faq) return;
  // « toggle » ne remonte pas : on l'écoute en phase de capture
  faq.addEventListener('toggle', function (ev) {
    var ouvert = ev.target;
    if (!ouvert.open || !ouvert.matches || !ouvert.matches('details.q')) return;
    Array.prototype.forEach.call(faq.querySelectorAll('details.q[open]'), function (d) {
      if (d !== ouvert) d.open = false;
    });
  }, true);
})();
