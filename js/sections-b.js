/* Section 5, panneaux Prières, Coran et Trésor (lot 3, D14 : onglets de js/fonctions.js), et section 6, l'espace parent.
   D'après les notes d'animation des planches (docs/design/site-vitrine/maquette/, D11).
   - Prières : les fleurs éclosent une à une (450 ms, ressort doux, cascade de 450 ms), puis une fleur pousse dans « Mon jardin ».
   - Coran : les pièces gagnées du puzzle s'emboîtent une fois (500 ms, cascade de 150 ms), le nom revient en fondu.
   - Trésor : « Demander » s'enfonce, la bulle « Sortie au parc · 30 ★ » suit le trajet pointillé jusqu'au téléphone du parent
     (900 ms), la carte « À traiter » apparaît, « Accorder » s'enfonce, « Accordée ! » côté enfant. Séquence de 8 s, deux fois au plus.
   - Espace parent : les bulles apparaissent une à une (800 ms d'écart) ; sur ordinateur, « Ma famille » défile doucement
     dans le téléphone (descend 5 s, pause 2 s, remonte 1 s) tant que la section est visible.

   Une seule grande animation à la fois : les scènes passent par une file (les fleurs, le puzzle et le trésor s'attendent, dans
   l'ordre où elles sont demandées) ; le défilement du téléphone parent se met en pause pendant une scène.
   Une scène dans un panneau pas encore ouvert attend : elle se joue quand son onglet est choisi et qu'elle est à l'écran ;
   quitter l'onglet en cours de route la pose dans son état final (comme sortir de l'écran).
   Sans JS, en pause ou en mouvement réduit : états finaux affichés (le CSS les impose, les classes « est-prete » sont retirées).
   Le compteur d'étoiles de la barre n'est pas touché : les étoiles du sentier sont gérées par js/chemin.js. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};

  var arc = document.querySelector('[data-arc-prieres]');
  var jardin = document.querySelector('[data-jardin]');
  var puzzle = document.querySelector('[data-puzzle] .puzzle');
  var tresor = document.querySelector('[data-tresor]');
  var parent = document.querySelector('[data-parent]');
  var bulles = document.querySelector('[data-bulles]');
  if (!arc && !jardin && !puzzle && !tresor && !parent) return;

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function etroit() { return window.matchMedia ? !window.matchMedia('(min-width: 900px)').matches : false; }
  function cl(el, nom, actif) { if (el) el.classList[actif ? 'add' : 'remove'](nom); }

  /* ----- File des grandes animations : une seule à la fois ----- */
  var occupe = null;          // la scène en cours
  var file = [];              // scènes demandées, pas encore jouées
  var scenes = [];            // toutes les scènes (pour tout finaliser)
  var minuteries = [];        // { t, groupe } : « scene » (séquences) ou « bulles » (espace parent)

  function attendre(ms, fn, groupe) {
    var m = { groupe: groupe || 'scene' };
    m.t = window.setTimeout(function () { minuteries.splice(minuteries.indexOf(m), 1); fn(); }, ms);
    minuteries.push(m);
    return m;
  }
  // Sans argument : toutes les minuteries ; sinon seulement celles du groupe
  function oublierMinuteries(groupe) {
    minuteries = minuteries.filter(function (m) {
      if (groupe && m.groupe !== groupe) return true;
      window.clearTimeout(m.t);
      return false;
    });
  }

  // Une scène : el = élément qui porte « est-prete » (état vide avant jeu), present = encore à l'écran
  function scene(nom, el, jouer, finaliser) {
    var s = { nom: nom, el: el, etat: 'attente', jouer: jouer, finaliser: finaliser, present: false, attenteT: 0 };
    scenes.push(s);
    return s;
  }
  function demander(s) {
    if (s.etat !== 'attente') return;
    // Pas d'état « prête » (déjà à l'écran au chargement), pause ou mouvement réduit : état final, sans jouer
    if (!enBoucle() || !s.el || !s.el.classList.contains('est-prete')) { finir(s, true); return; }
    s.etat = 'file';
    file.push(s);
    // Une scène visible n'attend jamais plus d'environ 1 s : sinon elle s'affiche dans son état final
    s.attenteT = window.setTimeout(function () { if (s.etat === 'file') finir(s, true); }, 1000);
    suivante();
  }
  function suivante() {
    if (occupe) return;
    while (file.length) {
      var s = file.shift();
      window.clearTimeout(s.attenteT);
      if (!s.present) { finir(s, true); continue; }   // plus à l'écran : état final
      occupe = s;
      s.etat = 'en-cours';
      majParent();
      s.jouer(function () { finir(s, false); });
      return;
    }
  }
  function finir(s, direct) {
    if (s.etat === 'finie') return;
    s.etat = 'finie';
    window.clearTimeout(s.attenteT);
    file = file.filter(function (x) { return x !== s; });
    if (direct && s.finaliser) s.finaliser();
    if (occupe === s) { occupe = null; majParent(); }
    if (s.apres) s.apres();
    suivante();
  }
  // La scène en cours sort de l'écran : arrêt propre (état final), la file est rendue
  function arreter(s) {
    if (s.etat !== 'en-cours') return;
    if (s.finaliser) s.finaliser();
    finir(s, false);
  }

  function rectVu(el) {
    var r = el.getBoundingClientRect(), h = r.height || 1;
    var vis = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    return { vis: vis, h: h };
  }
  // Un élément est « assez vu » s'il remplit la part demandée de sa hauteur ou presque la moitié de la fenêtre
  function assezVu(entree, part) {
    if (!entree.isIntersecting) return false;
    var h = entree.boundingClientRect.height || 1;
    return entree.intersectionRect.height >= Math.min(h * part, window.innerHeight * 0.45) - 1;
  }
  function assezVuMaintenant(el, part) {
    var v = rectVu(el);
    return v.vis >= Math.min(v.h * part, window.innerHeight * 0.45) - 1;
  }
  function sousLEcran(el) { return !!el && el.getBoundingClientRect().top > window.innerHeight; }
  // Dans un panneau d'onglet fermé (display: none) : pas encore vu
  function cache(el) { return !!el && el.getClientRects().length === 0; }
  function observer(el, part, action) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { action(true, true); return; }
    var o = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        action(assezVu(e, part), e.isIntersecting && e.intersectionRect.height >= 60);
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1] });
    o.observe(el);
  }
  // Suit une scène : la demande quand elle est assez vue, l'arrête ou la solde quand elle quitte l'écran
  function suivre(s, el, part, avant) {
    observer(el, part, function (vu, present) {
      s.present = present;
      if (vu) { if (!avant || avant()) demander(s); }
      else if (!present) {
        if (s.etat === 'en-cours') arreter(s);
        else if (s.etat === 'file') finir(s, true);
      }
    });
  }

  /* ----- Prières : les fleurs éclosent, puis le jardin grandit ----- */
  var priere = arc ? Array.prototype.slice.call(arc.querySelectorAll('.priere')) : [];
  var fleursFinies = false;

  var sceneFleurs = scene('fleurs', arc, function (fin) {
    var pas = etroit() ? 400 : 450;
    priere.forEach(function (li, i) { attendre(i * pas, function () { li.classList.add('est-eclose'); }); });
    attendre((priere.length - 1) * pas + 450, fin);
  }, function () { priere.forEach(function (li) { li.classList.add('est-eclose'); }); });
  sceneFleurs.apres = function () { fleursFinies = true; tenterJardin(); };

  var sceneJardin = scene('jardin', jardin, function (fin) {
    cl(jardin, 'est-pousse', true);
    attendre(500, fin);
  }, function () { cl(jardin, 'est-pousse', true); });

  // Le jardin attend les fleurs ; si l'arc n'est pas à l'écran (arrivée directe), les fleurs sont déjà écloses
  function tenterJardin() {
    if (!sceneJardin.present || sceneJardin.etat !== 'attente') return;
    if (sceneFleurs.etat === 'attente' && arc && !assezVuMaintenant(arc, 0.5)) finir(sceneFleurs, true);
    if (fleursFinies) demander(sceneJardin);
  }

  /* ----- Coran : le puzzle s'emboîte ----- */
  var scenePuzzle = scene('puzzle', puzzle, function (fin) {
    cl(puzzle, 'est-pose', true);
    attendre(2 * 150 + 500 + 200 + 100, fin);
  }, function () { cl(puzzle, 'est-pose', true); });

  /* ----- Trésor : la demande voyage d'un téléphone à l'autre ----- */
  var bouton = tresor ? tresor.querySelector('[data-bouton-demander]') : null;
  var demande = tresor ? tresor.querySelector('[data-demande]') : null;
  var accorder = tresor ? tresor.querySelector('[data-bouton-accorder]') : null;
  var arcSvg = tresor ? tresor.querySelector('.tresor__arc-trait') : null;
  var bulle = null, volEnCours = null, passes = 0;

  // Départ (bouton « Demander ») et arrivée (carte « À traiter »), dans le repère de la scène
  function trajet() {
    if (!tresor || !bouton || !demande) return null;
    var rs = tresor.getBoundingClientRect();
    var rb = bouton.getBoundingClientRect(), rd = demande.getBoundingClientRect();
    if (!rb.width || !rd.width) return null;
    var a = { x: rb.left + rb.width / 2 - rs.left, y: rb.top + rb.height / 2 - rs.top };
    var b = { x: rd.left + rd.width * 0.35 - rs.left, y: rd.top + rd.height / 2 - rs.top };
    // Côte à côte : l'arc monte au-dessus ; l'un sous l'autre : il se courbe sur le côté
    var cote = rd.left - rb.right > 40;
    var c = cote
      ? { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - Math.max(60, Math.abs(b.x - a.x) * 0.28) }
      : { x: Math.max(a.x, b.x) + Math.min(90, rs.width * 0.25), y: (a.y + b.y) / 2 };
    return { a: a, b: b, c: c };
  }
  function pointSur(t, u) {   // courbe de Bézier quadratique
    var m = 1 - u;
    return { x: m * m * t.a.x + 2 * m * u * t.c.x + u * u * t.b.x, y: m * m * t.a.y + 2 * m * u * t.c.y + u * u * t.b.y };
  }
  function tracerArc() {
    if (!arcSvg) return;
    var t = trajet();
    if (!t) { arcSvg.setAttribute('d', ''); return; }
    arcSvg.setAttribute('d', 'M' + t.a.x.toFixed(1) + ' ' + t.a.y.toFixed(1) + ' Q' + t.c.x.toFixed(1) + ' ' + t.c.y.toFixed(1) + ' ' + t.b.x.toFixed(1) + ' ' + t.b.y.toFixed(1));
  }
  function creerBulle() {
    if (bulle || !tresor) return;
    bulle = document.createElement('span');
    bulle.className = 'tresor__bulle';
    bulle.setAttribute('aria-hidden', 'true');
    bulle.innerHTML = '<svg class="ic" focusable="false"><use href="#i-arbre"/></svg>Sortie au parc · 30 ★';
    tresor.appendChild(bulle);
  }
  function envoler(duree) {
    var t = trajet();
    if (!t || !bulle || !bulle.animate) return;
    var w = bulle.offsetWidth, h = bulle.offsetHeight, images = [], n = 14;
    for (var i = 0; i <= n; i++) {
      var p = pointSur(t, i / n);
      images.push({
        transform: 'translate(' + (p.x - w / 2).toFixed(1) + 'px,' + (p.y - h / 2).toFixed(1) + 'px) scale(' + (i === 0 ? 0.8 : 1) + ')',
        opacity: i === 0 ? 0 : (i === n ? 0 : 1),
        offset: i / n
      });
    }
    volEnCours = bulle.animate(images, { duration: duree, easing: 'ease-in-out', fill: 'both' });
    volEnCours.onfinish = function () { bulle.style.opacity = '0'; };
  }
  function etatsTresor(noms) {
    ['etat-appui-enfant', 'etat-recu', 'etat-appui-parent', 'etat-accorde'].forEach(function (n) { cl(tresor, n, noms.indexOf(n) !== -1); });
  }
  function nettoyerTresor() {
    oublierMinuteries('scene');
    if (volEnCours) { try { volEnCours.cancel(); } catch (e) { /* déjà fini */ } volEnCours = null; }
    if (bulle) bulle.style.opacity = '0';
    etatsTresor([]);
    cl(tresor, 'est-prete', false);
  }

  var sceneTresor = scene('tresor', tresor, function (fin) {
    creerBulle();
    tracerArc();
    passes = 0;
    (function passe() {
      passes++;
      cl(tresor, 'est-prete', true);
      etatsTresor([]);
      attendre(600, function () { etatsTresor(['etat-appui-enfant']); });
      attendre(780, function () { etatsTresor([]); });
      attendre(800, function () { if (bulle) { bulle.style.opacity = ''; } envoler(900); });
      attendre(1700, function () { etatsTresor(['etat-recu']); });
      attendre(3200, function () { etatsTresor(['etat-recu', 'etat-appui-parent']); });
      attendre(3380, function () { etatsTresor(['etat-recu']); });
      attendre(3500, function () { etatsTresor(['etat-recu', 'etat-accorde']); });
      attendre(7300, function () { etatsTresor([]); });
      attendre(8000, function () {
        // Deuxième passage seulement si la scène est encore à l'écran ; sinon on rend l'état fixe
        if (passes < 2 && sceneTresor.present && enBoucle()) passe();
        else { nettoyerTresor(); fin(); }
      });
    })();
  }, nettoyerTresor);

  /* ----- Section 6 · Espace parent : bulles une à une, téléphone qui défile ----- */
  var defil = parent ? parent.querySelector('[data-parent-defil]') : null;
  var bullesFaites = false, parentVisible = false, animDefil = null;

  function afficherBulles() {
    if (bullesFaites || !bulles) return;
    bullesFaites = true;
    var items = Array.prototype.slice.call(bulles.querySelectorAll('.bulle'));
    items.forEach(function (b, i) {
      attendre(i * 800 + 100, function () { b.classList.add('est-vue'); }, 'bulles');
    });
  }
  function creerDefil() {
    if (animDefil || !defil || !defil.animate || etroit()) return;
    var ecran = defil.parentNode;
    var max = defil.offsetHeight - ecran.offsetHeight;
    if (max < 12) return;
    var bas = 'translateY(' + (-max) + 'px)';
    // 8 s : descend 5 s, pause 2 s, remonte 1 s
    animDefil = defil.animate([
      { transform: 'translateY(0)', offset: 0, easing: 'cubic-bezier(.4, 0, .3, 1)' },
      { transform: bas, offset: 0.625 },
      { transform: bas, offset: 0.875, easing: 'cubic-bezier(.4, 0, .3, 1)' },
      { transform: 'translateY(0)', offset: 1 }
    ], { duration: 8000, iterations: Infinity });
    animDefil.pause();
  }
  function majParent() {
    var marche = parentVisible && enBoucle() && !occupe;
    if (marche) {
      creerDefil();
      if (animDefil && animDefil.playState !== 'running') animDefil.play();
    } else if (animDefil) {
      animDefil.pause();
    }
  }

  /* ----- Pause des animations, mouvement réduit : tout passe à l'état final ----- */
  function toutFinaliser() {
    oublierMinuteries();
    file = [];
    occupe = null;
    scenes.forEach(function (s) { if (s.etat !== 'finie') { s.etat = 'attente'; finir(s, true); } });
    [arc, jardin, puzzle, tresor, bulles].forEach(function (el) { cl(el, 'est-prete', false); });
    if (bulles) Array.prototype.forEach.call(bulles.querySelectorAll('.bulle'), function (b) { b.classList.add('est-vue'); });
    bullesFaites = true;
    if (animDefil) { try { animDefil.cancel(); } catch (e) { /* tant pis */ } animDefil = null; }
    majParent();
  }

  /* ----- Mise en route ----- */
  function init() {
    // État « vide » avant le jeu seulement pour ce qui est encore sous l'écran ou dans un onglet fermé
    // (sinon : flash, ou rien ne se jouerait)
    if (enBoucle()) {
      [arc, jardin, puzzle, tresor, bulles].forEach(function (el) { if (sousLEcran(el) || cache(el)) cl(el, 'est-prete', true); });
    }
    if (bulles && !bulles.classList.contains('est-prete')) bullesFaites = true;
    suivre(sceneFleurs, arc, 0.5);
    suivre(sceneJardin, jardin, 0.5, function () { tenterJardin(); return false; });
    suivre(scenePuzzle, puzzle ? puzzle.parentNode : null, 0.4);
    suivre(sceneTresor, tresor, 0.5);
    observer(parent, 0.3, function (vu) { parentVisible = vu; majParent(); });
    // Les bulles se déclenchent d'elles-mêmes, où que l'on arrive dans la page
    observer(bulles, 0.3, function (vu) { if (vu && enBoucle()) afficherBulles(); });

    if (tresor) {
      tracerArc();
      // Les téléphones montent de 24 px à l'entrée : le trajet se recale quand ils sont posés
      Array.prototype.forEach.call(tresor.querySelectorAll('.tresor__tel'), function (f) { f.addEventListener('transitionend', function (e) { if (e.target === f) tracerArc(); }); });
      var apres = 0;
      window.addEventListener('resize', function () {
        window.clearTimeout(apres);
        apres = window.setTimeout(function () {
          tracerArc();
          if (animDefil) { try { animDefil.cancel(); } catch (e) { /* tant pis */ } animDefil = null; majParent(); }
        }, 150);
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(tracerArc);
      // Onglet choisi (js/fonctions.js) : le trésor vient peut-être de s'afficher, le panneau entre en 280 ms
      document.addEventListener('mk:fonction', function () {
        window.requestAnimationFrame(tracerArc);
        window.setTimeout(tracerArc, 320);
      });
    }
    if (MK.mouvement) {
      MK.mouvement.surChangement(function (d) {
        if (!d.enBoucle) toutFinaliser();
        else majParent();
      });
    }
  }
  // Après le chargement : les positions (téléphones à l'échelle) sont définitives
  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();
