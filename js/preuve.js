/* Preuve sociale (lot 4, D15). Les chiffres viennent de MK.reglages.preuve (js/reglages.js), lus par Yassin dans le
   tableau de bord Supabase : rien d'inventé, et des formules qui restent vraies sans mise à jour.
   - « Plus de N familles déjà inscrites » ([data-preuve-familles], caché dans le HTML) : N arrondi en dessous (à la
     dizaine, à la cinquantaine au-delà de 200, à la centaine au-delà de 1 000), affiché seulement à partir de 50 :
     en dessous, un petit chiffre desservirait.
   - « Moins de N places » à la place de « 50 places » ([data-places-texte]) : N est le multiple de 5 juste au-dessus
     des places restantes (23 restantes : « Moins de 25 places »). Tant que N atteindrait 50, « 50 places » reste.
   Chiffre absent (null), places complètes (MK.reglages.pionnieres à false) ou sans JS : la page reste telle quelle.
   Chargé après js/gabarit.js (les gabarits « après la sortie » sont déjà posés). */
(function () {
  'use strict';
  var reglages = (window.MK && MK.reglages) || {};
  var preuve = reglages.preuve || {};
  var SEUIL_FAMILLES = 50;
  var PLACES = 50;

  function entier(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : null; }
  function format(n) { try { return n.toLocaleString('fr-FR'); } catch (e) { return String(n); } }
  function chaque(selecteur, fn) { Array.prototype.forEach.call(document.querySelectorAll(selecteur), fn); }

  var familles = entier(preuve.familles);
  if (familles !== null) {
    var pas = familles > 1000 ? 100 : (familles > 200 ? 50 : 10);
    var affiche = Math.floor((familles - 1) / pas) * pas;   // « plus de » : toujours strictement en dessous
    if (affiche >= SEUIL_FAMILLES) {
      chaque('[data-preuve-familles]', function (el) {
        var nombre = el.querySelector('[data-preuve-nombre]');
        if (nombre) nombre.textContent = format(affiche);
        el.hidden = false;
      });
    }
  }

  var restantes = entier(preuve.placesRestantes);
  if (restantes !== null && restantes > 0 && reglages.pionnieres !== false) {
    var plafond = (Math.floor(restantes / 5) + 1) * 5;
    if (plafond < PLACES) {
      document.documentElement.classList.add('places-comptees');
      chaque('[data-places-texte]', function (el) { el.textContent = 'Moins de ' + plafond + ' places'; });
    }
  }
})();
