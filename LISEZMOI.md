# Site statique Manhaj Kids

Ce dossier contient le site vitrine et les pages web exigées par Google Play et l'App Store. HTML, CSS et JavaScript simples, aucune ressource externe.

## Pages

- `index.html` : accueil.
- `rejoindre/` : avant la sortie de l'app (D12), inscription à la communauté WhatsApp et aux 50 familles pionnières. Le formulaire (`js/rejoindre.js`) appelle la fonction `inscrire_sur_le_site` du projet Supabase de l'app ; sans adresse ni clé dans `js/reglages.js`, il dit que les inscriptions ouvrent bientôt. Le jour de la sortie, passer `sortie` à `true` dans `js/reglages.js`.
  - Liens à mettre dans les bios : `https://manhajkids.com/rejoindre/?depuis=instagram` (ou `tiktok`, `youtube`, `whatsapp`) : la tuile « Comment avez-vous connu Manhaj Kids ? » est déjà cochée, et le reste le temps de la visite même si la famille passe par l'accueil. `?pionniere` coche la case des familles pionnières ; les deux se combinent (`?depuis=tiktok&pionniere`).
- `confidentialite/` et `supprimer-mon-compte/` : déclarées aux stores, adresse et texte inchangés (gabarit de texte : `css/texte.css`, `js/texte.js`).
- `mentions-legales/` : publiée avec ses champs `[à fournir : …]` visibles, sur décision de Yassin (2026-12-01) ; à remplir dès que possible (forme juridique, adresse, SIREN, directeur de la publication, date : tâche T9). Page en `noindex`.
- `404.html` : « Cette page s'est perdue en chemin ». GitHub Pages la sert à toute profondeur : elle pose `<base href="/">` (racine du domaine, valable sans JavaScript) ; un petit script la ramène à `/manhaj-kids/` si elle est encore servie sous l'ancienne adresse GitHub Pages.
- `CNAME` : le domaine du site pour GitHub Pages (`manhajkids.com`). Il doit rester dans le dépôt public : sans lui, GitHub Pages oublie le domaine.
- `style.css` : plus utilisé par aucune page (reste de l'ancien gabarit), à supprimer quand Yassin le décide.

## Publier

- **Netlify Drop** : glisser le dossier `site/` sur app.netlify.com/drop.
- **Cloudflare Pages** : créer un projet, envoyer le dossier `site/` (upload direct).
- **GitHub Pages** : depuis un dépôt public contenant ce dossier.

## Après publication

Remplacer `[SITE]` dans `docs/privacy_policy_fr.md` (encadré du haut et section 8) par l'URL de la page de suppression, par exemple `https://…/supprimer-mon-compte/`. Renseigner aussi les URL de la politique et de la suppression dans les consoles Play et App Store.

## Maintenance

La politique existe en deux exemplaires : `docs/privacy_policy_fr.md` et `site/confidentialite/index.html`. Toute modification se reporte dans les deux, avec la date de mise à jour.
