/* Section 10 · Questions : une seule réponse ouverte à la fois, cinq questions d'abord (lot 3, D14).
   <details name="faq"> le fait déjà dans les navigateurs récents ; ce script rend la même chose partout ailleurs.
   Clavier : Entrée ou Espace sur la question, comme tout <summary>.
   Les questions marquées data-faq-plus attendent derrière « Voir les N autres questions » ; un appui les montre toutes,
   le bouton disparaît et le focus va sur la première question montrée. Sans JS : toutes les questions s'affichent. */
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

  // Les questions en plus qui s'affichent vraiment (sans Premium, celles qui en parlent sont déjà masquées)
  var plus = Array.prototype.filter.call(faq.querySelectorAll('[data-faq-plus]'), function (d) {
    return window.getComputedStyle(d).display !== 'none';
  });
  if (!plus.length) return;
  plus.forEach(function (d) { d.open = false; d.hidden = true; });

  var bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'faq__plus';
  bouton.innerHTML = (plus.length === 1 ? 'Voir l’autre question' : 'Voir les ' + plus.length + ' autres questions') +
    '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-chevron-bas"/></svg>';
  faq.parentNode.insertBefore(bouton, faq.nextSibling);
  bouton.addEventListener('click', function () {
    plus.forEach(function (d) { d.hidden = false; });
    bouton.parentNode.removeChild(bouton);
    var premiere = plus[0].querySelector('summary');
    if (premiere) premiere.focus();
  });
})();
