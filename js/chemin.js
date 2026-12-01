/* Le chemin : un sentier SVG qui serpente de section en section, tracé au fil du défilement,
   avec des étoiles à ramasser qui sautent vers le compteur de la barre du haut.

   API pour T4 à T7 :
   - Bornes : tout élément [data-chemin] dans <main> est un point du sentier, dans l'ordre du document.
     Le sentier passe par le centre de sa boîte (une borne de 0 × 0 px, classe .borne, est un point).
       data-chemin            → point avec une étoile à ramasser (une par section, en général)
       data-chemin="passage"  → point sans étoile (pour faire serpenter le sentier)
       data-chemin="depart"   → premier point, marqué d'un rond vert
     Placez les bornes en CSS (position absolue) : une borne en display:none est ignorée, on peut donc
     avoir des bornes propres au téléphone ou à l'ordinateur. Pas de borne dans un élément animé
     (.entree, .boucle) : sa position bougerait pendant l'animation.
   - Recalcul automatique (ResizeObserver sur la page, 150 ms) ; MK.chemin.recalculer() pour forcer.
   - Événement « mk:etoile » sur document quand une étoile arrive dans le compteur :
     detail = { posees, total }.
   - MK.chemin.etat() → { trace, longueur, ramassees, posees, total } (contrôles et tests).

   Règles : le tracé ne recule pas au défilement (en remontant, rien ne se rejoue) ; après un changement
   de mise en page (largeur, bornes), il se recale sur la position de lecture actuelle. Chaque étoile
   n'est comptée qu'une fois, le compteur ne dépasse donc jamais le nombre d'étoiles posées sur le sentier.
   Le compteur est une zone live : il n'est écrit qu'à l'arrivée d'une étoile.
   - Nuit (dernier appel) : un élément [data-chemin-nuit] dans <main> est le début de la nuit. Le calque dessine alors
     le fond vert nuit de cet élément jusqu'au bas de <main> et repeint le sentier en vert sombre à partir de son bord haut
     (dégradés à arrêt net, en coordonnées de la page). La section doit être transparente tant que html.chemin-actif.
   Pause des animations ou mouvement réduit : sentier entièrement tracé, toutes les étoiles dans le compteur.
   Seules les propriétés transform, opacity et stroke-dashoffset changent pendant le défilement. */
(function () {
  'use strict';
  var MK = window.MK = window.MK || {};
  var html = document.documentElement;
  var main = document.querySelector('main');
  if (!main || !window.requestAnimationFrame || !document.createElementNS) return;

  var NS = 'http://www.w3.org/2000/svg';
  var LIGNE_LECTURE = 0.8;       // le tracé suit une ligne placée à 80 % de la hauteur de l'écran
  var VITESSE_MIN = 420;         // px/s : le tracé rattrape la ligne sans jamais sauter
  var RATTRAPAGE = 3;            // en plus, 3 × l'écart par seconde (rattrapage rapide après un saut d'ancre)
  var SAUT = 204, VOL = 552, FONDU = 60, DUREE_VOL = SAUT + VOL + FONDU;  // planche B-Accueil, en ms
  var RESSORT = 'cubic-bezier(.34, 1.56, .64, 1)';
  var SORTIE = 'cubic-bezier(.2, .8, .2, 1)';
  var ACCELERE = 'cubic-bezier(.55, 0, .85, .45)';

  var compteur = document.querySelector('[data-compteur-chemin]');
  var compteurNombre = document.querySelector('[data-compteur-nombre]');
  var compteurTexte = document.querySelector('[data-compteur-texte]');
  var compteurEtoile = compteur ? compteur.querySelector('svg') : null;

  var calque = null, calqueEtoiles = null, svg = null, bande = null, pointilles = null, groupeTraces = null, depart = null;
  var fondNuit = null, degrades = [];   // fond de la nuit et dégradés (jour -> nuit)
  var etat = {
    actif: false,
    segments: [],        // { el, debut, longueur, dessine }
    longueur: 0,
    S: [], Y: [],        // échantillons : longueur cumulée, plus grande ordonnée atteinte jusque-là
    trace: 0,            // longueur tracée (ne diminue pas pendant le défilement)
    cible: 0,            // longueur atteinte par la ligne de lecture (la plus loin atteinte, pour la mise en page actuelle)
    largeur: 0,          // largeur de <main> au dernier calcul : si elle change, la mise en page a changé
    etoiles: [],         // { borne, s, x, y, el, ramassee, posee }
    hautDoc: 0,
    vols: []
  };
  var annonce = { nombre: null, texte: null };   // dernières valeurs écrites dans le compteur (zone live)
  var parBorne = (window.Map ? new Map() : null);

  function enBoucle() { return !MK.mouvement || MK.mouvement.enBoucle(); }
  function creer(nom, classe, parent) {
    var el = document.createElementNS(NS, nom);
    if (classe) el.setAttribute('class', classe);
    if (parent) parent.appendChild(el);
    return el;
  }

  function construireCalques() {
    calque = document.createElement('div');
    calque.className = 'chemin';
    calque.setAttribute('aria-hidden', 'true');
    svg = creer('svg', '', calque);
    svg.setAttribute('focusable', 'false');
    // Dégradés à arrêt net : la bande, les pointillés et le tracé changent de teinte au bord haut de la nuit
    var defs = creer('defs', '', svg);
    ['bande', 'pointilles', 'trace'].forEach(function (nom) {
      var g = creer('linearGradient', '', defs);
      g.setAttribute('id', 'mk-chemin-' + nom);
      g.setAttribute('gradientUnits', 'userSpaceOnUse');
      g.setAttribute('x1', '0'); g.setAttribute('x2', '0');
      g.setAttribute('y1', '0'); g.setAttribute('y2', '1');
      degrades.push(g);
      ['jour', 'nuit'].forEach(function (zone) {
        var a = creer('stop', 'chemin__arret chemin__arret--' + nom + '-' + zone, g);
        a.setAttribute('offset', zone === 'jour' ? '0' : '1');
      });
    });
    fondNuit = document.createElement('div');
    fondNuit.className = 'chemin__nuit';
    fondNuit.style.display = 'none';
    calque.insertBefore(fondNuit, svg);   // sous le sentier
    bande = creer('path', 'chemin__bande', svg);
    pointilles = creer('path', 'chemin__pointilles', svg);
    groupeTraces = creer('g', '', svg);
    depart = document.createElement('span');
    depart.className = 'chemin__depart';
    calque.appendChild(depart);
    calqueEtoiles = document.createElement('div');
    calqueEtoiles.className = 'chemin-etoiles';
    calqueEtoiles.setAttribute('aria-hidden', 'true');
    main.insertBefore(calqueEtoiles, main.firstChild);
    main.insertBefore(calque, main.firstChild);
  }

  /* ---------- Géométrie : courbe de Catmull-Rom convertie en Béziers cubiques ---------- */
  function bezier(p0, c1, c2, p1, t) {
    var u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y
    };
  }
  function f1(n) { return Math.round(n * 10) / 10; }

  // Nuit : fond et teintes du sentier à partir du bord haut de [data-chemin-nuit] (rien à faire s'il n'y en a pas)
  function majNuit(rm, hauteur) {
    var nuit = main.querySelector('[data-chemin-nuit]');
    var y = nuit && nuit.getClientRects().length ? nuit.getBoundingClientRect().top - rm.top : -1;
    var active = y >= 0 && y < hauteur;
    svg.classList.toggle('chemin--nuit', active);
    fondNuit.style.display = active ? '' : 'none';
    if (!active) return;
    fondNuit.style.top = f1(y) + 'px';
    degrades.forEach(function (g) { g.setAttribute('y1', f1(y)); g.setAttribute('y2', f1(y + 1)); });
  }

  function recalculer() {
    var bornes = Array.prototype.filter.call(main.querySelectorAll('[data-chemin]'), function (b) {
      return b.getClientRects().length > 0;
    });
    if (bornes.length < 2) { desactiver(); return; }
    if (!calque) construireCalques();

    var rm = main.getBoundingClientRect();
    var largeur = main.clientWidth, hauteur = rm.height;
    svg.setAttribute('width', largeur);
    svg.setAttribute('height', hauteur);
    svg.setAttribute('viewBox', '0 0 ' + largeur + ' ' + hauteur);
    html.classList.add('chemin-actif');
    majNuit(rm, hauteur);
    var marge = (parseFloat(window.getComputedStyle(bande).strokeWidth) || 40) / 2 + 2;
    var borner = function (x) { return Math.min(largeur - marge, Math.max(marge, x)); };

    // Le sentier reste dans <main> (calque en overflow:hidden) : une borne au ras du bord serait coupée,
    // bout arrondi compris ; on la remonte (ou la descend) de la demi-largeur du sentier.
    var bornerY = function (y) { return Math.min(hauteur - marge, Math.max(marge, y)); };
    var points = bornes.map(function (b) {
      var r = b.getBoundingClientRect();
      return {
        x: borner(r.left + r.width / 2 - rm.left),
        y: bornerY(r.top + r.height / 2 - rm.top),
        type: b.getAttribute('data-chemin') || 'etoile',
        borne: b
      };
    });

    // Positions actuelles (tracé, ligne atteinte) en « segment + fraction », pour les retrouver sur le nouveau tracé
    var nbAncien = etat.segments.length;
    var posTrace = enSegment(etat.trace), posCible = enSegment(etat.cible);

    // Segments : tangentes de Catmull-Rom ; le sentier arrive d'en haut et repart vers le bas
    var n = points.length;
    var avant = { x: points[0].x, y: points[0].y - 240 };
    var apres = { x: points[n - 1].x, y: points[n - 1].y + 240 };
    var dTotal = 'M' + f1(points[0].x) + ' ' + f1(points[0].y);
    var S = [0], Y = [points[0].y], cumul = 0, ymax = points[0].y;
    while (groupeTraces.firstChild) groupeTraces.removeChild(groupeTraces.firstChild);
    etat.segments = [];
    for (var i = 0; i < n - 1; i++) {
      var p0 = i > 0 ? points[i - 1] : avant, p1 = points[i], p2 = points[i + 1], p3 = i + 2 < n ? points[i + 2] : apres;
      var c1 = { x: borner(p1.x + (p2.x - p0.x) / 6), y: p1.y + (p2.y - p0.y) / 6 };
      var c2 = { x: borner(p2.x - (p3.x - p1.x) / 6), y: p2.y - (p3.y - p1.y) / 6 };
      var d = ' C' + f1(c1.x) + ' ' + f1(c1.y) + ', ' + f1(c2.x) + ' ' + f1(c2.y) + ', ' + f1(p2.x) + ' ' + f1(p2.y);
      dTotal += d;
      // Longueur approchée par une ligne brisée fine
      var corde = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      var pas = Math.max(16, Math.ceil(corde / 10));
      var prec = p1, debut = cumul;
      for (var j = 1; j <= pas; j++) {
        var q = bezier(p1, c1, c2, p2, j / pas);
        cumul += Math.hypot(q.x - prec.x, q.y - prec.y);
        ymax = Math.max(ymax, q.y);
        S.push(cumul); Y.push(ymax);
        prec = q;
      }
      var el = creer('path', 'chemin__trace', groupeTraces);
      var longueur = cumul - debut;
      el.setAttribute('d', 'M' + f1(p1.x) + ' ' + f1(p1.y) + d);
      el.setAttribute('pathLength', f1(longueur));
      el.style.strokeDasharray = f1(longueur) + ' ' + f1(longueur + 10);
      el.style.opacity = '0';
      etat.segments.push({ el: el, debut: debut, longueur: f1(longueur), dessine: -1 });
    }
    bande.setAttribute('d', dTotal);
    pointilles.setAttribute('d', dTotal);
    etat.S = S; etat.Y = Y; etat.longueur = cumul;
    depart.style.display = points[0].type === 'depart' ? '' : 'none';
    depart.style.left = f1(points[0].x) + 'px';
    depart.style.top = f1(points[0].y) + 'px';

    // Étoiles : une par borne « étoile » ; l'état (ramassée, posée) suit la borne d'un recalcul à l'autre
    var etoiles = [];
    points.forEach(function (p, idx) {
      if (p.type !== 'etoile' && p.type !== '') return;
      var e = parBorne && parBorne.get(p.borne);
      if (!e) {
        e = { borne: p.borne, ramassee: false, posee: false, el: document.createElement('span') };
        e.el.className = 'chemin__etoile boucle';
        e.el.innerHTML = '<svg aria-hidden="true" focusable="false"><use href="#i-etoile"/></svg>';
        if (parBorne) parBorne.set(p.borne, e);
      }
      if (!e.el.parentNode) calqueEtoiles.appendChild(e.el);
      e.s = idx === 0 ? 0 : etat.segments[idx - 1].debut + etat.segments[idx - 1].longueur;
      e.x = p.x; e.y = p.y;
      e.el.style.left = f1(p.x) + 'px';
      e.el.style.top = f1(p.y) + 'px';
      etoiles.push(e);
    });
    etat.etoiles.forEach(function (e) {   // bornes disparues : leur étoile s'en va (déjà comptée, elle reste comptée)
      if (etoiles.indexOf(e) === -1 && e.el.parentNode) e.el.parentNode.removeChild(e.el);
    });
    etat.etoiles = etoiles;

    etat.hautDoc = document.documentElement.scrollHeight;
    var trace = 0, cible = 0;
    if (nbAncien > 0 && nbAncien === etat.segments.length && largeur === etat.largeur) {
      // Même mise en page (polices chargées, image arrivée, barre d'URL du mobile) : le tracé reprend
      // au même endroit du sentier, sans reculer ni rejouer
      trace = depuisSegment(posTrace);
      cible = depuisSegment(posCible);
    } else if (nbAncien > 0) {
      // Mise en page changée (largeur, bornes du mobile ou de l'ordinateur) : les anciennes longueurs ne
      // veulent plus rien dire ; la progression repart de la position de lecture actuelle. Une étoile déjà
      // ramassée qui se retrouve devant le tracé reste ramassée (son état suit la borne) : elle n'est ni
      // réaffichée ni recomptée quand le tracé la rejoint.
      trace = cible = longueurA(ligneLecture());
    }
    etat.trace = Math.min(trace, etat.longueur);
    etat.cible = Math.min(etat.longueur, Math.max(etat.trace, cible));
    etat.largeur = largeur;
    etat.actif = true;

    if (!enBoucle()) toutPoser();
    dessiner(true);
    ramasser();   // une étoile qui arrive dans le compteur le met à jour (poser) ; sinon il n'est pas touché
    demander();
  }
  function desactiver() {
    etat.actif = false;
    html.classList.remove('chemin-actif');
    if (calque) calque.style.display = 'none';
    if (calqueEtoiles) calqueEtoiles.style.display = 'none';
  }

  // Longueur s ↔ { k : segment, f : fraction parcourue de ce segment }
  function enSegment(s) {
    var pos = { k: 0, f: 0 };
    for (var a = 0; a < etat.segments.length; a++) {
      var sa = etat.segments[a];
      if (s >= sa.debut) { pos.k = a; pos.f = sa.longueur ? Math.min(1, (s - sa.debut) / sa.longueur) : 1; }
    }
    return pos;
  }
  function depuisSegment(pos) {
    var sk = etat.segments[pos.k];
    return sk ? sk.debut + pos.f * sk.longueur : 0;
  }

  // Longueur du sentier au moment où il franchit l'ordonnée y (recherche dichotomique)
  function longueurA(y) {
    var Y = etat.Y, S = etat.S;
    if (!Y.length || y <= Y[0]) return 0;
    if (y >= Y[Y.length - 1]) return etat.longueur;
    var bas = 0, haut = Y.length - 1;
    while (haut - bas > 1) {
      var m = (bas + haut) >> 1;
      if (Y[m] < y) bas = m; else haut = m;
    }
    var dy = Y[haut] - Y[bas];
    return S[bas] + (dy > 0 ? (y - Y[bas]) / dy : 0) * (S[haut] - S[bas]);
  }

  /* ---------- Dessin ---------- */
  function dessiner(force) {
    if (calque) { calque.style.display = ''; calqueEtoiles.style.display = ''; }
    for (var i = 0; i < etat.segments.length; i++) {
      var s = etat.segments[i];
      var local = Math.max(0, Math.min(s.longueur, etat.trace - s.debut));
      local = Math.round(local * 2) / 2;
      if (!force && local === s.dessine) continue;
      s.dessine = local;
      if (local <= 0.5) { s.el.style.opacity = '0'; continue; }
      s.el.style.opacity = '';
      s.el.style.strokeDashoffset = f1(s.longueur - local);
    }
  }

  /* ---------- Défilement : la ligne de lecture ---------- */
  // Ordonnée de la ligne de lecture, dans les coordonnées de <main>, pour la position de défilement actuelle
  function ligneLecture() {
    var vh = window.innerHeight, sy = window.scrollY || window.pageYOffset || 0;
    var haut = main.getBoundingClientRect().top;
    // Au premier écran, tout ce qui est visible se trace ; ensuite, la ligne descend à 80 % de l'écran
    var ligne = Math.max(vh * LIGNE_LECTURE, vh - sy) - haut;
    // En bas de page, la ligne rejoint le bas : les dernières bornes sont atteintes
    var reste = etat.hautDoc - (sy + vh);
    if (reste < vh) ligne += (1 - Math.max(0, reste) / vh) * (vh * (1 - LIGNE_LECTURE) + 240);
    return ligne;
  }
  // La cible ne fait que monter : en remontant la page, rien ne recule ni ne se rejoue
  function majCible() {
    etat.cible = Math.max(etat.cible, longueurA(ligneLecture()));
  }

  var demande = false, tPrec = 0;
  function demander() {
    if (demande || !etat.actif) return;
    demande = true;
    window.requestAnimationFrame(image);
  }
  function image(t) {
    demande = false;
    if (!etat.actif) return;
    var dt = tPrec ? Math.min(200, t - tPrec) / 1000 : 1 / 60;
    majCible();
    if (etat.trace < etat.cible - 0.25) {
      var ecart = etat.cible - etat.trace;
      etat.trace = Math.min(etat.cible, etat.trace + Math.max(VITESSE_MIN, ecart * RATTRAPAGE) * dt);
      dessiner(false);
      ramasser();
      tPrec = t;
      demander();
    } else {
      if (etat.trace !== etat.cible) { etat.trace = etat.cible; dessiner(false); ramasser(); }
      tPrec = 0;
    }
  }

  /* ---------- Étoiles ---------- */
  var prochainDepart = 0;
  function ramasser() {
    etat.etoiles.forEach(function (e) {
      if (e.ramassee || etat.trace < e.s - 1) return;
      e.ramassee = true;
      envoler(e);
    });
  }

  function poser(e, anime) {
    if (e.posee) return;
    e.posee = true;
    e.el.classList.add('est-ramassee');
    majCompteur(anime);
    document.dispatchEvent(new CustomEvent('mk:etoile', { detail: { posees: nbPosees(), total: etat.etoiles.length } }));
  }

  function envoler(e) {
    e.el.classList.add('est-ramassee');
    var cibleEl = compteurEtoile || compteur;
    var r = e.el.getBoundingClientRect();
    var rc = cibleEl ? cibleEl.getBoundingClientRect() : null;
    var vh = window.innerHeight;
    var visible = rc && rc.width > 0 && r.bottom > 0 && r.top < vh && r.width > 0;
    if (!enBoucle() || !visible || !document.body.animate) { poser(e, enBoucle()); return; }

    var maintenant = performance.now();
    var retard = Math.max(0, prochainDepart - maintenant);
    prochainDepart = maintenant + retard + 160;   // plusieurs étoiles d'un coup : elles partent l'une après l'autre

    // Les calculs se font sur les centres : l'étoile en vol (40 px) n'a pas la taille de l'étoile du sentier
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var dx = rc.left + rc.width / 2 - cx;
    var dy = rc.top + rc.height / 2 - cy;

    var halo = document.createElement('span');
    halo.className = 'vol-etoile__halo';
    var vol = document.createElement('div');
    vol.className = 'vol-etoile';
    vol.innerHTML = '<div class="vol-etoile__y"><svg class="vol-etoile__forme" aria-hidden="true" focusable="false"><use href="#i-etoile"/></svg></div>';
    document.body.appendChild(halo);
    document.body.appendChild(vol);
    var demi = (vol.offsetWidth || r.width) / 2;
    halo.style.left = vol.style.left = (cx - demi) + 'px';
    halo.style.top = vol.style.top = (cy - demi) + 'px';
    var y = vol.firstChild, forme = y.firstChild;
    var o1 = SAUT / DUREE_VOL, o2 = (SAUT + VOL) / DUREE_VOL;
    var options = { duration: DUREE_VOL, delay: retard, fill: 'both' };

    var imagesX = function (dx) {
      return [
        { transform: 'translateX(0)', offset: 0 },
        { transform: 'translateX(0)', offset: o1, easing: ACCELERE },
        { transform: 'translateX(' + f1(dx) + 'px)', offset: o2 },
        { transform: 'translateX(' + f1(dx) + 'px)', offset: 1 }
      ];
    };
    var imagesY = function (dy) {
      return [
        { transform: 'translateY(0)', offset: 0, easing: RESSORT },
        { transform: 'translateY(-28px)', offset: o1, easing: SORTIE },
        { transform: 'translateY(' + f1(dy) + 'px)', offset: o2 },
        { transform: 'translateY(' + f1(dy) + 'px)', offset: 1 }
      ];
    };
    var anims = [
      vol.animate(imagesX(dx), options),
      y.animate(imagesY(dy), options),
      forme.animate([
        { transform: 'scale(1)', opacity: 1, offset: 0, easing: RESSORT },
        { transform: 'scale(1.35)', opacity: 1, offset: o1, easing: SORTIE },
        { transform: 'scale(.5)', opacity: 1, offset: o2 },
        { transform: 'scale(.5)', opacity: 0, offset: 1 }
      ], options),
      halo.animate([
        { transform: 'scale(.6)', opacity: 0.7, easing: SORTIE },
        { transform: 'scale(2.4)', opacity: 0 }
      ], { duration: 516, delay: retard, fill: 'both' })
    ];
    var v = { etoile: e, elements: [vol, halo], anims: anims };
    etat.vols.push(v);
    anims[2].onfinish = function () { finirVol(v, true); };

    // L'étoile vole en position fixe vers le compteur, collé en haut de l'écran. Mais la barre s'affine
    // dès qu'on défile (80 → 60 px) et le compteur remonte un peu : on suit sa position pendant le vol.
    var suivre = function () {
      if (etat.vols.indexOf(v) === -1) return;
      var rn = cibleEl.getBoundingClientRect();
      var ndx = rn.left + rn.width / 2 - cx;
      var ndy = rn.top + rn.height / 2 - cy;
      if (Math.abs(ndx - dx) > 0.5 || Math.abs(ndy - dy) > 0.5) {
        dx = ndx; dy = ndy;
        try {
          anims[0].effect.setKeyframes(imagesX(dx));
          anims[1].effect.setKeyframes(imagesY(dy));
        } catch (err) { /* navigateur sans setKeyframes : l'étoile garde sa première cible */ }
      }
      window.requestAnimationFrame(suivre);
    };
    window.requestAnimationFrame(suivre);
  }

  function finirVol(v, anime) {
    var i = etat.vols.indexOf(v);
    if (i === -1) return;
    etat.vols.splice(i, 1);
    v.anims.forEach(function (a) { try { a.cancel(); } catch (err) { /* déjà fini */ } });
    v.elements.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
    poser(v.etoile, anime);
  }

  function nbPosees() {
    var n = 0;
    etat.etoiles.forEach(function (e) { if (e.posee) n++; });
    return n;
  }

  // Le compteur est une zone live (role="status") : chaque écriture est relue par le lecteur d'écran.
  // On n'écrit donc que quand une étoile y arrive (appel depuis poser), et seulement si le texte change ;
  // un redimensionnement ou un recalcul ne le touche jamais.
  function majCompteur(anime) {
    if (!compteur) return;
    var n = nbPosees();
    var nombre = String(n);
    var texte = n + (n > 1 ? ' étoiles ramassées' : ' étoile ramassée') + ' sur ' + etat.etoiles.length + ' le long du chemin';
    if (compteurNombre && annonce.nombre !== nombre && compteurNombre.textContent !== nombre) compteurNombre.textContent = nombre;
    annonce.nombre = nombre;
    if (compteurTexte && annonce.texte !== texte && compteurTexte.textContent !== texte) compteurTexte.textContent = texte;
    annonce.texte = texte;
    if (anime && enBoucle() && compteur.animate) {
      compteur.animate([
        { transform: 'scale(1)', easing: RESSORT },
        { transform: 'scale(1.25)', offset: 0.5, easing: SORTIE },
        { transform: 'scale(1)' }
      ], { duration: 264 });
    }
  }

  // Pause ou mouvement réduit : le sentier est entièrement tracé, toutes les étoiles sont dans le compteur
  function toutPoser() {
    etat.vols.slice().forEach(function (v) { finirVol(v, false); });
    etat.trace = etat.cible = etat.longueur;
    etat.etoiles.forEach(function (e) { e.ramassee = true; poser(e, false); });
    dessiner(false);
  }

  /* ---------- Branchements ---------- */
  var minuterie = 0;
  function planifier() {
    window.clearTimeout(minuterie);
    minuterie = window.setTimeout(recalculer, 150);
  }

  MK.chemin = {
    recalculer: recalculer,
    etat: function () {
      return {
        trace: Math.round(etat.trace), longueur: Math.round(etat.longueur),
        ramassees: etat.etoiles.filter(function (e) { return e.ramassee; }).length,
        posees: nbPosees(), total: etat.etoiles.length
      };
    }
  };

  // Une réponse des questions qui s'ouvre ou se ferme (≈250 ms) déplace tout ce qui suit, nuit comprise :
  // recalcul à chaque image le temps de l'animation, sinon le fond de nuit garde ~150 ms de retard (bande crème)
  var suiviJusqua = 0;
  function suivreToggle() {
    recalculer();
    if (window.performance.now() < suiviJusqua) window.requestAnimationFrame(suivreToggle);
    else suiviJusqua = 0;
  }
  document.addEventListener('toggle', function (ev) {
    if (!ev.target || ev.target.tagName !== 'DETAILS') return;
    var enCours = suiviJusqua > 0;
    suiviJusqua = window.performance.now() + 450;
    if (!enCours) window.requestAnimationFrame(suivreToggle);
  }, true);

  recalculer();
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', planifier);
  window.addEventListener('load', planifier);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(planifier);
  if (window.ResizeObserver) {
    var observateur = new ResizeObserver(planifier);
    observateur.observe(document.body);
    observateur.observe(main);
  }
  if (MK.mouvement) {
    MK.mouvement.surChangement(function (d) { if (!d.enBoucle) toutPoser(); });
  }
})();
