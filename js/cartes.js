/* Section 2 : cartes qui se retournent.
   - Souris : le survol retourne la carte ; un clic la retourne ou la remet à l'endroit (le survol est ignoré jusqu'à la sortie du pointeur).
   - Toucher : un toucher retourne, un second remet à l'endroit.
   - Clavier : le bouton « Voir la routine » de chaque carte (Entrée ou Espace), aria-pressed dit l'état.
   Le verso est toujours dans le texte de la page : un lecteur d'écran le lit, retournée ou non.
   Mouvement réduit ou pause : la même logique, le CSS remplace la rotation par un fondu. */
(function () {
  'use strict';
  var cartes = Array.prototype.slice.call(document.querySelectorAll('[data-carte]'));
  if (!cartes.length) return;

  cartes.forEach(function (carte) {
    var bouton = carte.querySelector('.carte-retour__bouton');
    var retournee = false;      // état choisi par un clic, un toucher ou le clavier
    var ignorerSurvol = false;  // après un clic, le survol ne décide plus jusqu'à la sortie du pointeur

    function visible() { return retournee || carte.classList.contains('est-survolee'); }
    function maj() {
      carte.classList.toggle('est-retournee', retournee);
      if (bouton) bouton.setAttribute('aria-pressed', retournee ? 'true' : 'false');
    }

    carte.addEventListener('click', function () {
      var montre = visible();
      ignorerSurvol = true;
      carte.classList.remove('est-survolee');
      retournee = !montre;
      maj();
    });
    carte.addEventListener('pointerenter', function (ev) {
      if (ev.pointerType !== 'mouse' || ignorerSurvol) return;
      carte.classList.add('est-survolee');
    });
    carte.addEventListener('pointerleave', function () {
      ignorerSurvol = false;
      carte.classList.remove('est-survolee');
    });
  });
})();
