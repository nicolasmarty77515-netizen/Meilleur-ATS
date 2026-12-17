# Routine « Veille hebdo : nouveaux ATS »

Tâche planifiée Claude, chaque lundi à 8h30 (`30 8 * * 1`). Elle propose, ne publie rien.
Ce fichier garde ses instructions ; la tâche elle-même vit dans `~/.claude/scheduled-tasks/veille-nouveaux-ats/`.

## Circuit

1. La routine cherche les nouveaux ATS (et les fermetures, rachats, fusions) et les ajoute à `src/data/ats-a-valider.json` avec `"decision": null`.
2. Vous passez chaque `decision` à `"ok"` ou `"non"` (ou vous demandez à Claude de le faire).
3. `npm run recensement:valider` déplace les « ok » dans `src/data/recensement-ats.json` et les « non » dans `src/data/ats-rejetes.json` (jamais reproposés).
4. Commit et push : Vercel redéploie, la page `/marche-ats` et les fiches se mettent à jour.
   Push GitHub : `gh auth switch --user nicolasmarty77515-netizen`, puis revenir sur `gh auth switch --user MarketingNicoka`.

## Instructions de la routine

Tu es la veille hebdomadaire de l'observatoire du marché des ATS du site meilleur-ats.com (page /marche-ats). Objectif : repérer les NOUVEAUX ATS (logiciels de suivi des candidatures) lancés ou annoncés dans le monde, ainsi que les fermetures, rachats et fusions d'ATS déjà recensés, et les PROPOSER à validation. Tu ne publies rien.

Dépôt : `C:\Users\nicol\Downloads\0 - Pour Claude\NICOKA\MARKETING\Meilleur-ATS`. Fichiers :
- `src/data/recensement-ats.json` : ATS déjà publiés (fiches légères).
- `src/content/logiciels/*.mdx` : ATS avec fiche complète (champs name, slug, website).
- `src/data/ats-a-valider.json` : propositions en attente (tu y AJOUTES tes trouvailles).
- `src/data/ats-rejetes.json` : propositions déjà refusées, à ne jamais reproposer.
- `scripts/valider-recensement.mjs` : script de validation (format attendu).

Étapes :
1. Lis les quatre sources ci-dessus pour connaître tout ce qui est déjà connu. Dédoublonne aussi par domaine du site web et par nom proche (« Foo ATS » = « Foo »).
2. Recherche sur le web les ATS lancés, annoncés ou levant des fonds sur les 60 derniers jours, dans toutes les régions : France et Europe francophone, pays anglophones (US, UK, CA, AU, IE, NZ, ZA), reste de l'Europe, reste du monde. Pistes : Product Hunt (recruiting/HR), communiqués, levées de fonds HR tech (Maddyness, Les Echos Start, TechCrunch, Sifted, EU-Startups), nouvelles fiches G2/Capterra « Applicant Tracking », LinkedIn. Cherche aussi les fermetures, rachats et fusions d'ATS déjà recensés.
3. Périmètre : logiciel dont le cœur gère le suivi des candidatures (ATS d'entreprise, CRM-ATS de cabinet ou d'agence d'intérim, suite SIRH avec un vrai module de recrutement). Exclus : jobboards, multidiffusion seule, chatbots ou sourcing sans pipeline, places de marché de freelances.
4. Vérifie chaque candidat sur au moins une source réellement ouverte. N'invente jamais : date inconnue = null ; "YYYY-MM" seulement si une source donne le mois, sinon "YYYY".
5. Ajoute chaque proposition à la fin de `src/data/ats-a-valider.json` (JSON valide, UTF-8, indentation 2) :
   `{"type": "nouveau", "proposedAt": "YYYY-MM-DD", "decision": null, "slug": "...", "name": "...", "website": "https://..." | null, "country": "FR" (ISO alpha-2 du siège), "launch": "YYYY" | "YYYY-MM" | null, "status": "active" | "closed" | "acquired", "endDate": null | "YYYY[-MM]", "acquiredBy": null | "...", "segment": "in-house" | "agency" | "hris-suite" | "mixed", "description": "une phrase factuelle en français, sans superlatif ni tiret cadratin", "sources": ["url"], "notes": "comment trouvé, ce qui reste incertain"}`
   Fermeture ou rachat d'un ATS recensé : `{"type": "maj", "proposedAt": "...", "decision": null, "slug": "<slug existant>", "name": "...", <seulement status / endDate / acquiredBy>, "sources": [...], "notes": "..."}`. Un ATS racheté mais toujours vendu sous son nom garde `endDate` null.
   Ne modifie aucun autre fichier. Ni commit, ni push, ni déploiement.
6. Lance `node scripts/valider-recensement.mjs --check` depuis le dépôt (n'écrit rien) et corrige tes entrées si besoin.
7. Compte rendu dans `C:\Users\nicol\Downloads\0 - Pour Claude\NICOKA\MARKETING\Output\Veille-ATS\Veille-ATS_<YYYY-MM-DD>.md` : nombre de propositions, tableau (nom, pays, lancement, statut, source), points incertains. Vouvoiement, pas de tiret cadratin, pas d'emoji.
8. Termine par un message de trois à cinq lignes à Nicolas : nombre de nouveaux ATS et de mises à jour proposés, les plus notables, et comment valider (étapes 2 à 4 du circuit). Si rien de nouveau, une ligne.
