/* Page « Rejoindre » (D12) : formulaire d'inscription à la communauté et aux familles pionnières.
   L'envoi appelle la fonction inscrire_sur_le_site du projet Supabase (migration 20261204180000_inscriptions_site.sql
   de l'app), avec la clé publique de MK.reglages.inscriptions. La base revérifie tout : ce script ne fait que guider.
   Réglages (js/reglages.js) : inscriptions {adresse, cle}, whatsapp, pionnieres.
   Adresse de la page : ?pionniere coche la case « famille pionnière » (boutons « Devenir famille pionnière » de l'accueil) ;
   ?depuis=instagram coche la tuile de provenance (MK.depuis, js/gabarit.js). */
(function () {
  'use strict';
  var form = document.querySelector('[data-formulaire]');
  if (!form) return;

  var reglages = (window.MK && MK.reglages) || {};
  var acces = reglages.inscriptions || {};
  var adresse = (acces.adresse || '').replace(/\/+$/, '');
  var branche = !!(adresse && acces.cle);
  var placesOuvertes = reglages.pionnieres !== false;

  var $ = function (sel, racine) { return (racine || document).querySelector(sel); };
  var champ = function (nom) { return form.elements[nom]; };
  var bouton = $('[data-envoyer]', form);
  var alerte = $('[data-alerte]', form);
  var casePionniere = $('[data-case-pionniere]', form);
  var details = $('[data-details-pionniere]', form);
  var noteIphone = $('[data-note-iphone]', form);
  var champGoogle = $('[data-champ-google]', form);
  var envoiEnCours = false;

  /* ----- Places pionnières : « Complet » quand le réglage est éteint ----- */
  if (!placesOuvertes) {
    $('[data-places]').hidden = true;
    $('[data-complet]').hidden = false;
    $('[data-places-note]').hidden = true;
    $('[data-complet-note]').hidden = false;
    $('[data-bloc-pionniere]', form).hidden = true;
    casePionniere.checked = false;
  }

  /* ----- Pas encore branché : on le dit, et le bouton reste éteint ----- */
  if (!branche) {
    $('[data-bientot]', form).hidden = false;
    bouton.disabled = true;
  }

  /* ----- Les détails des pionnières suivent la case et le téléphone ----- */
  var coche = function (nom) {
    var el = form.querySelector('input[name="' + nom + '"]:checked');
    return el ? el.value : '';
  };
  var telephone = function () { return coche('telephone'); };
  var provenance = function () { return coche('provenance'); };
  var majDetails = function (ouverture) {
    var pionniere = casePionniere.checked;
    details.hidden = !pionniere;
    if (pionniere && ouverture) {
      details.classList.remove('est-ouvert');
      void details.offsetWidth;
      details.classList.add('est-ouvert');
    }
    noteIphone.hidden = telephone() !== 'iphone';
    // iPhone : le compte Google ne sert à rien tant que l'app n'y est pas ; le champ disparaît
    champGoogle.hidden = telephone() === 'iphone';
    // Une adresse Gmail donnée plus haut est très probablement celle du Play Store : proposée, modifiable
    var email = champ('email').value.trim().toLowerCase();
    if (pionniere && !champ('compte_google').value && /@(gmail|googlemail)\.com$/.test(email)) {
      champ('compte_google').value = email;
    }
  };
  casePionniere.addEventListener('change', function () { majDetails(true); });
  Array.prototype.forEach.call(form.querySelectorAll('input[name="telephone"]'), function (r) {
    r.addEventListener('change', function () { majDetails(false); effacerErreur('telephone'); });
  });

  /* ----- Erreurs : sous le champ, reliées par aria-describedby ----- */
  var ADRESSE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var cibleErreur = function (nom) {
    if (nom === 'telephone') return form.querySelector('.rj-choix');
    if (nom === 'provenance') return form.querySelector('[data-sources]');
    return champ(nom);
  };
  var montrerErreur = function (nom, texte) {
    var p = form.querySelector('[data-erreur="' + nom + '"]');
    if (p) { p.textContent = texte; p.hidden = false; }
    var cible = cibleErreur(nom);
    if (!cible) return;
    if (cible.type === 'checkbox') cible.closest('.rj-case').setAttribute('data-invalide', '');
    else cible.setAttribute('aria-invalid', 'true');
  };
  var effacerErreur = function (nom) {
    var p = form.querySelector('[data-erreur="' + nom + '"]');
    if (p) { p.hidden = true; p.textContent = ''; }
    var cible = cibleErreur(nom);
    if (!cible) return;
    if (cible.type === 'checkbox') cible.closest('.rj-case').removeAttribute('data-invalide');
    else cible.removeAttribute('aria-invalid');
  };
  Array.prototype.forEach.call(form.querySelectorAll('input[name="provenance"]'), function (r) {
    r.addEventListener('change', function () { effacerErreur('provenance'); });
  });
  ['prenom', 'email', 'ages', 'compte_google', 'engagement', 'consentement'].forEach(function (nom) {
    var el = champ(nom);
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () { effacerErreur(nom); });
  });
  champ('email').addEventListener('change', function () { if (casePionniere.checked) majDetails(false); });

  var focaliser = function (nom) {
    var el = (nom === 'telephone' || nom === 'provenance') ? form.querySelector('input[name="' + nom + '"]') : champ(nom);
    if (el) el.focus();
  };

  /* Âges : tous les nombres tapés, quelle que soit la façon de les séparer (« 4, 7 et 10 ans ») */
  var lireAges = function () {
    var trouves = champ('ages').value.match(/\d{1,2}/g) || [];
    return trouves.map(Number);
  };

  var verifier = function () {
    var fautes = [];
    var pionniere = casePionniere.checked && placesOuvertes;
    var prenom = champ('prenom').value.trim();
    var email = champ('email').value.trim();
    if (!prenom) fautes.push(['prenom', 'Écrivez votre prénom.']);
    if (!ADRESSE.test(email)) fautes.push(['email', email ? 'Cette adresse ne semble pas complète : vérifiez-la.' : 'Écrivez votre adresse e-mail.']);
    if (!telephone()) fautes.push(['telephone', 'Choisissez Android ou iPhone.']);
    if (pionniere) {
      var ages = lireAges();
      if (!ages.length) fautes.push(['ages', 'Écrivez l’âge de chacun de vos enfants, par exemple : 4, 7, 10.']);
      else if (ages.length > 10 || ages.some(function (a) { return a > 17; })) fautes.push(['ages', 'Écrivez des âges de 0 à 17 ans, pour 10 enfants au plus.']);
      var google = champ('compte_google').value.trim();
      if (telephone() === 'android' && !ADRESSE.test(google)) fautes.push(['compte_google', google ? 'Cette adresse ne semble pas complète : vérifiez-la.' : 'Écrivez l’adresse du compte Google de votre téléphone.']);
      if (!champ('engagement').checked) fautes.push(['engagement', 'Cochez cette case pour demander une place pionnière.']);
    }
    if (!provenance()) fautes.push(['provenance', 'Choisissez comment vous avez connu Manhaj Kids.']);
    if (!champ('consentement').checked) fautes.push(['consentement', 'Cochez cette case pour vous inscrire.']);
    return fautes;
  };

  /* ----- Après l'envoi ----- */
  var merci = function (prenom, pionniere) {
    var boite = $('[data-merci]');
    var titre = $('[data-merci-titre]');
    titre.textContent = 'Bienvenue, ' + prenom + ' !';
    $('[data-merci-pionniere]').hidden = !pionniere;
    if (reglages.whatsapp) {
      $('[data-lien-whatsapp]').href = reglages.whatsapp;
      $('[data-merci-whatsapp]').hidden = false;
    } else {
      $('[data-merci-sans-lien]').hidden = false;
    }
    form.hidden = true;
    boite.hidden = false;
    boite.classList.add('est-ouvert');
    var reduit = window.MK && MK.mouvement && MK.mouvement.reduit();
    $('[data-boite]').scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'start' });
    titre.focus({ preventScroll: true });
  };

  var dire = function (texte) {
    alerte.textContent = texte;
    alerte.hidden = false;
  };

  var MESSAGES_BASE = {
    prenom: 'Ce prénom n’a pas été accepté : vérifiez-le.',
    email: 'Cette adresse n’a pas été acceptée : vérifiez-la.',
    telephone: 'Choisissez Android ou iPhone.',
    ages: 'Écrivez des âges de 0 à 17 ans, pour 10 enfants au plus.',
    compte_google: 'Cette adresse n’a pas été acceptée : vérifiez-la.',
    engagement: 'Cochez cette case pour demander une place pionnière.',
    consentement: 'Cochez cette case pour vous inscrire.',
    provenance: 'Choisissez comment vous avez connu Manhaj Kids.'
  };

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (envoiEnCours || !branche) return;
    alerte.hidden = true;
    ['prenom', 'email', 'telephone', 'ages', 'compte_google', 'engagement', 'provenance', 'consentement'].forEach(effacerErreur);

    var fautes = verifier();
    if (fautes.length) {
      fautes.forEach(function (f) { montrerErreur(f[0], f[1]); });
      focaliser(fautes[0][0]);
      return;
    }

    var prenom = champ('prenom').value.trim().replace(/\s+/g, ' ');
    var pionniere = casePionniere.checked && placesOuvertes;

    // Piège rempli : un robot. On fait comme si de rien n'était, sans rien envoyer.
    if (champ('site').value) { merci(prenom, pionniere); return; }

    var corps = {
      p_prenom: prenom,
      p_email: champ('email').value.trim(),
      p_telephone: telephone(),
      p_consentement: true,
      p_provenance: provenance(),
      p_pionniere: pionniere
    };
    if (pionniere) {
      corps.p_ages_enfants = lireAges();
      // iPhone : le champ est caché, une adresse restée d'un premier choix « Android » n'est pas envoyée
      corps.p_compte_google = telephone() === 'android' ? champ('compte_google').value.trim() : null;
      corps.p_engagement = true;
    }

    envoiEnCours = true;
    bouton.setAttribute('aria-disabled', 'true');
    bouton.textContent = 'Envoi en cours…';
    var arret = window.AbortController ? new AbortController() : null;
    var minuterie = arret ? window.setTimeout(function () { arret.abort(); }, 15000) : null;

    fetch(adresse + '/rest/v1/rpc/inscrire_sur_le_site', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': acces.cle },
      body: JSON.stringify(corps),
      signal: arret ? arret.signal : undefined
    }).then(function (reponse) {
      return reponse.json().catch(function () { return {}; }).then(function (donnees) {
        if (reponse.ok && donnees && donnees.ok === true) { merci(prenom, pionniere); return; }
        if (donnees && donnees.code === '22023' && MESSAGES_BASE[donnees.hint]) {
          montrerErreur(donnees.hint, MESSAGES_BASE[donnees.hint]);
          focaliser(donnees.hint);
          return;
        }
        if (donnees && donnees.code === '54000') { dire('Beaucoup d’inscriptions en ce moment : réessayez dans une minute.'); return; }
        dire('L’inscription n’est pas passée. Réessayez dans un instant ; si cela continue, écrivez-nous à zawarsoftware@gmail.com.');
      });
    }).catch(function () {
      dire('L’inscription n’est pas passée : vérifiez votre connexion internet, puis réessayez.');
    }).then(function () {
      if (minuterie) window.clearTimeout(minuterie);
      envoiEnCours = false;
      bouton.removeAttribute('aria-disabled');
      bouton.textContent = 'Je m’inscris';
    });
  });

  /* ----- Partage après l'envoi : places pionnières complètes, le petit mot n'en parle plus ----- */
  var partage = $('.rj-partager');
  if (partage && !placesOuvertes && partage.getAttribute('data-href-complet')) {
    partage.href = partage.getAttribute('data-href-complet');
  }

  /* ----- Ce que dit l'adresse : case pionnière et provenance cochées d'avance ----- */
  var parametres = null;
  try { parametres = new URLSearchParams(window.location.search); } catch (e) { /* vieux navigateur */ }
  if (parametres && parametres.has('pionniere') && placesOuvertes) casePionniere.checked = true;
  var source = window.MK && MK.depuis ? MK.depuis() : '';
  if (source && !provenance()) {
    var tuile = form.querySelector('input[name="provenance"][value="' + source + '"]');
    if (tuile) tuile.checked = true;
  }

  majDetails(false);
})();
