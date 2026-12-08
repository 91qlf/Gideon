# Nouveau style du bot : aperçu (en attente de validation)

**Statut : rien n'est appliqué.** Le bot (`blacklist-bot/source/`) n'a pas été touché. Tout est
prêt ici et sera appliqué seulement après ton « oui ».

## Ce qu'il y a dans ce dossier

| Chemin | Contenu |
| --- | --- |
| `photos/` | Une photo par commande avec **tous** ses cas (réussites, refus, listes vides ou sur plusieurs pages, confirmations, absence de réponse…), plus la planche d'emojis. `&bl` a 26 cas : il est coupé en 3 photos pour rester lisible. |
| `apercu.html` | Les mêmes écrans dans une page à ouvrir dans un navigateur. |
| `emojis/` | Les 28 emojis : PNG 128×128, blancs sur fond transparent (sources SVG dans `emojis/svg/`). |
| `proposition/src/` | Les fichiers du bot restylés, avec la même arborescence que `source/src/`. |
| `variantes/` | 2 options : `help-menu.js` (help avec menu déroulant, comme celui de Looks) et `clearwl.js` (correction du bug de `&clearwl`). |
| `outils/` | Les scripts qui génèrent les emojis et l'aperçu. |

## Les emojis

Une icône par commande (`help`, `bl`, `blsys`, `unbl`, `blinfo`, `info`, `mybl`, `blstats`, `stopbl`,
`clearblacklist`, `clearinfo`, `wl`, `clearwl`, `owner`, `clearowner`, `sys`, `clearsys`, `change`,
`permreset`, `setperm`, `helpimage`). Les commandes « clear » reprennent l'icône de ce qu'elles
vident, avec un petit ✕. S'y ajoutent 7 icônes d'interface : `ui_prev`, `ui_next`, `ui_check`,
`ui_cross`, `ui_error`, `ui_search`, `ui_home`.

Les tracés viennent de [Lucide](https://lucide.dev) (licence ISC, usage libre), avec la même
marge et le même trait que les icônes de Looks. Comme chez Looks, elles sont blanches : on les voit
mal en thème clair.

## Ce qui change, ce qui ne change pas

**L'apparence change.** On reprend le style de Looks :

- titre avec l'icône de la commande et une ligne grise de sous-titre ;
- séparateurs ;
- messages en citation grise ;
- champs « libellé en gras / valeur » ;
- boutons gris avec icône. « Confirmer » reste rouge, car l'action est irréversible.

**Le fonctionnement ne change pas.** Ces éléments restent identiques :

- les conditions d'accès et les refus ;
- les fichiers de données écrits et les sauvegardes ;
- les bans et débans ;
- les boutons (mêmes `customId`) et les délais (2 min, 30 s) ;
- les events, les pings et les logs console.

C'est vérifié automatiquement. `outils/generer.js` fait tourner le bot actuel et le bot restylé sur
les mêmes 53 scénarios, avec un faux Discord, puis compare
tout ce qu'ils font. Résultat : 53/53 identiques. Les 3 scénarios des variantes ne sont pas comparés,
puisqu'elles changent volontairement le fonctionnement. Les photos et la page ne montrent que le
nouveau style (191 écrans) : la comparaison avec le bot actuel reste dans `outils/generer.js`.

Ce que les photos montrent aussi, et qui existe déjà dans le bot actuel : quand quelqu'un d'autre
que l'auteur clique sur « Confirmer » ou « Annuler », il reçoit « Tu ne peux pas utiliser ces
boutons », mais la confirmation ne répond plus ensuite, même pour l'auteur (le collector s'arrête au
premier clic). Ce n'est pas corrigé ici, pour ne rien changer au fonctionnement.

**Ce qui s'affiche un peu différemment, volontairement :**

- Les dates sont des timestamps Discord (`<t:…>`). Chacun voit donc l'heure dans son propre fuseau,
  alors qu'avant c'était l'heure du serveur qui héberge le bot.
- Les ✅ ❌ ⚠️ sont remplacés par les icônes.
- « Tu ne peux pas utiliser ces boutons » et l'erreur générique passent aussi au nouveau style.
- Dans le log de blacklist, les mentions de rôles passent juste au-dessus du container. Avant, elles
  étaient sur la première ligne, à l'intérieur.

**Fichiers ajoutés :**

- `src/utils/ui.js` contient toute la mise en forme.
- `src/utils/emojis.js` charge les emojis.
- `src/utils/commandTable.js` contient la liste des commandes du help. Elle a été sortie de `help.js`
  pour être partagée avec la variante menu. Pour ajouter une commande au help, c'est désormais dans ce
  fichier.

**Ce qui n'a pas changé du tout :** `src/commands/clearwl.js` reste la copie de `help.js` qu'il est
aujourd'hui. `&clearwl` ne répond donc toujours pas. La correction est proposée à part, dans
`variantes/clearwl.js`.

## Pour appliquer, après ton « oui »

1. Copier `proposition/src/` dans `source/src/` (remplace les fichiers du même nom).
2. Copier `emojis/*.png` dans `source/assets/emojis/`.
3. Optionnel : copier `variantes/help-menu.js` vers `source/src/commands/help.js`, et/ou
   `variantes/clearwl.js` vers `source/src/commands/clearwl.js`.
4. Redémarrer le bot.

Au démarrage, le bot importe tout seul les emojis manquants dans son application (Developer Portal,
puis ton application, puis Emojis). Il ne le fait qu'une fois, et ils marchent ensuite sur tous les
serveurs. Si un emoji ne peut pas être importé, le bot fonctionne pareil, simplement sans cette icône.

## Regénérer l'aperçu

Il faut Node 18 ou plus, et `discord.js` dans la même version que le bot. Lance d'abord
`npm install` dans `source/`, puis :

```bash
cd blacklist-bot/apercu/outils
NODE_PATH=../../source/node_modules node generer.js --sans-images
```

Sans `--sans-images`, les photos de `photos/` sont aussi refaites. Il faut alors Playwright avec
Chromium, plus python3 et Pillow pour compresser les images.

Pour refaire les emojis, il faut Playwright et le paquet `lucide-static` :

```bash
node emojis.js <chemin>/node_modules/lucide-static/icons ../emojis
```
