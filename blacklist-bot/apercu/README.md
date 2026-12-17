# Photos du bot et outils d'aperçu

**La refonte est appliquée** (8 décembre 2026). Le bot de `blacklist-bot/source/` a le nouveau style
et les emojis. `&help` s'ouvre en menu et `&clearwl` est corrigé. Ce dossier sert maintenant à
**voir** le bot : une photo par commande avec tous ses cas, générée avec son vrai code.

## Ce qu'il y a dans ce dossier

| Chemin | Contenu |
| --- | --- |
| `photos/` | Une photo par commande avec **tous** ses cas (réussites, refus, listes vides ou sur plusieurs pages, confirmations, absence de réponse…), plus la planche d'emojis. `&bl` est coupé en 3 photos pour rester lisible. |
| `apercu.html` | Les mêmes écrans dans une page à ouvrir dans un navigateur. |
| `emojis/` | Les sources des 28 emojis : PNG 128×128 et SVG. Le bot utilise sa propre copie, dans `source/assets/emojis/`. |
| `outils/` | Les scripts qui génèrent les emojis et les photos. |

## Les emojis

Une icône par commande (`help`, `bl`, `blsys`, `unbl`, `blinfo`, `info`, `mybl`, `blstats`, `stopbl`,
`clearblacklist`, `clearinfo`, `wl`, `clearwl`, `owner`, `clearowner`, `sys`, `clearsys`, `change`,
`permreset`, `setperm`, `helpimage`). Les commandes « clear » reprennent l'icône de ce qu'elles
vident, avec un petit ✕. S'y ajoutent 7 icônes d'interface : `ui_prev`, `ui_next`, `ui_check`,
`ui_cross`, `ui_error`, `ui_search`, `ui_home`.

Les tracés viennent de [Lucide](https://lucide.dev) (licence ISC, usage libre), avec la même
marge et le même trait que les icônes de Looks. Comme chez Looks, elles sont blanches : on les voit
mal en thème clair.

Un pack de 8 025 emojis dans le même style (Lucide et Tabler), rangés par thème, est dans
`blacklist-bot/pack-emojis/`. Voir son `LISEZ-MOI.md` ; il se regénère avec `outils/pack-emojis.js`
puis `outils/decouper_pack.py`.

Au démarrage, le bot importe tout seul les emojis manquants dans son application (Developer Portal,
puis ton application, puis Emojis). Il ne le fait qu'une fois, et ils marchent ensuite sur tous les
serveurs. Si un emoji ne peut pas être importé, le bot fonctionne pareil, simplement sans cette icône.
Dans `.env`, `EMOJI_LIST`, `EMOJI_OWNER` et `EMOJI_WHITELIST` ne servent plus. Elles peuvent rester.

## Les photos de profil

`blacklist-bot/photos-de-profil/` contient 3 photos de profil de 1024×1024 dans le style du bot :
`gestion.png` (bouclier), `tools.png` (clé à molette) et `public.png` (silhouette). L'icône est
tracée comme les emojis du bot, en blanc, au milieu d'un fond gris neutre `#232329` (le gris des
barres de citation du bot, assombri). Ce fond se voit sur le thème noir de Discord comme sur le
thème sombre ; `apercu.png` les montre en rond sur les deux.

Pour les refaire, ou en ajouter une dans la liste `PHOTOS` en haut du script :

```bash
cd blacklist-bot/apercu/outils
node photos-de-profil.js <chemin>/node_modules/lucide-static/icons ../../photos-de-profil
```

## Ce que la refonte a changé

**L'apparence.** Le bot reprend le style de Looks :

- titre avec l'icône de la commande et une ligne grise de sous-titre ;
- séparateurs ;
- messages en citation grise ;
- champs « libellé en gras / valeur » ;
- boutons gris avec icône. « Confirmer » reste rouge, car l'action est irréversible.

**Deux commandes, changées à ta demande :**

- `&help` affiche un accueil avec les catégories. Un menu déroulant ouvre ensuite chaque catégorie,
  pendant 2 minutes, seulement pour la personne qui a fait `&help`.
- `&clearwl` marche maintenant comme `&clearowner` et `&clearsys`. Avant, `clearwl.js` était une
  copie de `help.js` et la commande ne répondait pas.

**Tout le reste fonctionne comme avant :**

- les conditions d'accès et les refus ;
- les fichiers de données écrits et les sauvegardes ;
- les bans et débans ;
- les boutons (mêmes `customId`) et les délais (2 min, 30 s) ;
- les events, les pings et les logs console.

C'est vérifié avec `outils/generer.js --comparer`, sur le bot d'origine : 50 scénarios sur 55 sont
identiques. Les 5 autres sont ceux de `&help` et `&clearwl`.

**Ce qui s'affiche un peu différemment, volontairement :**

- Les dates sont des timestamps Discord (`<t:…>`). Chacun voit donc l'heure dans son propre fuseau,
  alors qu'avant c'était l'heure du serveur qui héberge le bot.
- Les ✅ ❌ ⚠️ sont remplacés par les icônes.
- « Tu ne peux pas utiliser ces boutons » et l'erreur générique passent aussi au nouveau style.
- Dans le log de blacklist, les mentions de rôles passent juste au-dessus du container. Avant, elles
  étaient sur la première ligne, à l'intérieur.

**Ce qui existait déjà et n'a pas changé :** quand quelqu'un d'autre que l'auteur clique sur
« Confirmer » ou « Annuler », il reçoit « Tu ne peux pas utiliser ces boutons ». Mais la confirmation
ne répond plus ensuite, même pour l'auteur, car le collector s'arrête au premier clic. Les photos le
montrent.

**Fichiers ajoutés au bot :**

- `src/utils/ui.js` contient toute la mise en forme.
- `src/utils/emojis.js` charge les emojis.
- `src/utils/commandTable.js` contient la liste des commandes du help. Pour ajouter une commande au
  help, c'est dans ce fichier.
- `assets/emojis/` contient les 28 emojis.

## Regénérer les photos

Il faut Node 18 ou plus, et `discord.js` dans la même version que le bot. Lance d'abord
`npm install` dans `source/`, puis :

```bash
cd blacklist-bot/apercu/outils
NODE_PATH=../../source/node_modules node generer.js --sans-images
```

Sans `--sans-images`, les photos de `photos/` sont aussi refaites. Il faut alors Playwright avec
Chromium, plus python3 et Pillow pour compresser les images.

Deux options :

- `--bot <dossier>` photographie une autre version du bot, par exemple une copie modifiée, au lieu
  de `source/`.
- `--comparer <dossier>` joue aussi chaque scénario sur une autre version du bot et compare tout ce
  qu'elles font. Ça permet de vérifier qu'une modification ne change que ce qu'elle doit changer.

Pour refaire les emojis, il faut Playwright et le paquet `lucide-static`. Copie ensuite les PNG
dans le bot :

```bash
node emojis.js <chemin>/node_modules/lucide-static/icons ../emojis
cp ../emojis/*.png ../../source/assets/emojis/
```
