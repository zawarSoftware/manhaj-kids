# Site statique Manhaj Kids

Ce dossier contient le site vitrine et les pages web exigées par Google Play et l'App Store. HTML, CSS et JavaScript simples, aucune ressource externe.

## Pages

- `index.html` : accueil.
- `confidentialite/` et `supprimer-mon-compte/` : déclarées aux stores, adresse et texte inchangés (gabarit de texte : `css/texte.css`, `js/texte.js`).
- `mentions-legales/` : publiée avec ses champs `[à fournir : …]` visibles, sur décision de Yassin (2026-12-01) ; à remplir dès que possible (forme juridique, adresse, SIREN, directeur de la publication, date : tâche T9). Page en `noindex`.
- `404.html` : « Cette page s'est perdue en chemin ». GitHub Pages la sert à toute profondeur : elle pose `<base href="/manhaj-kids/">` (valeur de production, valable sans JavaScript) et un petit script la ramène à `/` en aperçu local. Si le site passe un jour à la racine d'un domaine, changer cette valeur et l'expression du script.
- `style.css` : plus utilisé par aucune page (reste de l'ancien gabarit), à supprimer quand Yassin le décide.

## Publier

- **Netlify Drop** : glisser le dossier `site/` sur app.netlify.com/drop.
- **Cloudflare Pages** : créer un projet, envoyer le dossier `site/` (upload direct).
- **GitHub Pages** : depuis un dépôt public contenant ce dossier.

## Après publication

Remplacer `[SITE]` dans `docs/privacy_policy_fr.md` (encadré du haut et section 8) par l'URL de la page de suppression, par exemple `https://…/supprimer-mon-compte/`. Renseigner aussi les URL de la politique et de la suppression dans les consoles Play et App Store.

## Maintenance

La politique existe en deux exemplaires : `docs/privacy_policy_fr.md` et `site/confidentialite/index.html`. Toute modification se reporte dans les deux, avec la date de mise à jour.
