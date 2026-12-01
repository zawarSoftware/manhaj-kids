/* Mouvement : pause des animations et mouvement réduit.
   API pour les tâches suivantes :
     MK.mouvement.enBoucle()    -> true si les boucles peuvent tourner (ni pause, ni mouvement réduit)
     MK.mouvement.enPause()     -> true si le visiteur a mis en pause
     MK.mouvement.reduit()      -> true si l'appareil demande moins de mouvement
     MK.mouvement.pause(bool)   -> change l'état de pause (retenu dans localStorage)
     MK.mouvement.surChangement(fn) -> fn({pause, reduit, enBoucle}) à chaque changement
   Côté CSS : classes anim-pause et mouvement-reduit sur <html>, classe .boucle pour le décor.
   Côté événements : « mk:mouvement » sur document, detail = {pause, reduit, enBoucle}. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var CLE = 'mk-pause-animations';
  var html = document.documentElement;
  var etat = { pause: false, reduit: false };

  try { etat.pause = window.localStorage.getItem(CLE) === '1'; } catch (e) { /* stockage indisponible */ }
  var requete = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  etat.reduit = !!(requete && requete.matches);

  function detail() { return { pause: etat.pause, reduit: etat.reduit, enBoucle: !etat.pause && !etat.reduit }; }

  function appliquer() {
    html.classList.toggle('anim-pause', etat.pause);
    html.classList.toggle('mouvement-reduit', etat.reduit);
    var bouton = document.querySelector('[data-pause-anim]');
    if (bouton) bouton.setAttribute('aria-pressed', etat.pause ? 'true' : 'false');
  }

  function diffuser() {
    appliquer();
    document.dispatchEvent(new CustomEvent('mk:mouvement', { detail: detail() }));
  }

  MK.mouvement = {
    enBoucle: function () { return detail().enBoucle; },
    enPause: function () { return etat.pause; },
    reduit: function () { return etat.reduit; },
    pause: function (valeur) {
      etat.pause = !!valeur;
      try { window.localStorage.setItem(CLE, etat.pause ? '1' : '0'); } catch (e) { /* tant pis */ }
      diffuser();
    },
    surChangement: function (fn) {
      document.addEventListener('mk:mouvement', function (ev) { fn(ev.detail); });
    }
  };

  if (requete) {
    var suivre = function (ev) { etat.reduit = ev.matches; diffuser(); };
    if (requete.addEventListener) requete.addEventListener('change', suivre);
    else if (requete.addListener) requete.addListener(suivre);
  }

  // Classes posées tout de suite (évite un flash), puis liaison du bouton
  appliquer();
  document.addEventListener('DOMContentLoaded', function () {
    appliquer();
    var bouton = document.querySelector('[data-pause-anim]');
    if (bouton) bouton.addEventListener('click', function () { MK.mouvement.pause(!etat.pause); });
    document.dispatchEvent(new CustomEvent('mk:mouvement', { detail: detail() }));
  });
})();
