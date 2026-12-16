# Site PPK – Pierre Prévention Kinésithérapie

Site vitrine B2B d'un masseur-kinésithérapeute libéral qui propose de la prévention des TMS en entreprise.

## Technique
- Site statique sans build : `index.html`, `styles.css`, `script.js`. Hébergé sur Vercel (déploiement à chaque push sur `main`). Ancienne version : Netlify.
- Les « pages » sont des sections `.page-section` affichées/masquées par `script.js` (`data-nav`). Passage prévu à de vraies pages.
- Formulaire de contact : Formspree (fonctionne, Pierre reçoit les messages). Formulaire « Recevoir les outils » : factice, à brancher.

## Règles à respecter
- Code de déontologie des masseurs-kinésithérapeutes (art. R.4321-67 et s. CSP, décret du 22/12/2020) : information loyale, prudente, mesurée, scientifiquement étayée ; pas de témoignages de tiers, pas de comparaison avec des confrères, pas de ton commercial ni de promesse de résultat ; chiffres toujours sourcés (INRS, Assurance Maladie, Santé publique France).
- Univers visuel : palettes de bleu pastel, sobre et humain. Site orienté passage à l'action (appels à l'action vers le contact).
- Motion : léger, toujours respecter `prefers-reduced-motion`.
- Textes en français, à la première personne (« je »).
- Pierre est débutant en technique : lui expliquer chaque étape simplement.
