# Pack d'emojis « style Looks »

8 025 emojis en PNG, rangés par dossier et sous-dossier. Ils sont dessinés exactement comme les
emojis du bot Blacklist : icône au trait blanc, fond transparent, 128×128, même marge et même
épaisseur de trait.

- **2 180 icônes Lucide** et
  **5 542 icônes Tabler** (version contour), rangées par thème.
- **303 dans « Sélection bot Discord »** : des copies choisies pour les usages courants d'un bot
  (modération, tickets, musique, économie…), plus les 28 emojis déjà dans le bot.
- **`_Aperçus/`** : une planche par sous-dossier, sur fond sombre, avec le nom de chaque emoji.
  C'est le plus simple pour choisir : les PNG étant blancs sur fond transparent, ils sont
  invisibles dans les aperçus sur fond blanc.

## Les dossiers

- **Sélection bot Discord/** (303)
  - Annonces & sondages/ (17)
  - Blacklist (bot actuel)/ (28)
  - Boutons & navigation/ (31)
  - Économie/ (22)
  - Fun/ (25)
  - Giveaways & événements/ (16)
  - Logs & salons/ (17)
  - Membres & rôles/ (18)
  - Modération/ (28)
  - Musique & vocal/ (25)
  - Niveaux & récompenses/ (18)
  - Paramètres/ (18)
  - Statuts/ (21)
  - Tickets & support/ (19)
- **Argent & shopping/** (372)
  - Finance/ (122)
  - Shopping/ (250)
- **Communication & social/** (460)
  - Comptes & profils/ (101)
  - Émotions/ (71)
  - Genres/ (20)
  - Gestes/ (17)
  - Messages & appels/ (163)
  - Personnes/ (11)
  - Réseaux sociaux/ (77)
- **Interface/** (1 711)
  - Accessibilité/ (24)
  - Badges/ (24)
  - Curseurs/ (14)
  - Flèches/ (521)
  - Formes/ (236)
  - Mise en page/ (116)
  - Notifications/ (18)
  - Sécurité/ (21)
  - Système/ (737)
- **Jeux & sports/** (198)
  - Jeux/ (94)
  - Sports/ (104)
- **Lieux & transports/** (665)
  - Bâtiments/ (154)
  - Cartes & lieux/ (338)
  - Transports/ (157)
  - Voyage/ (16)
- **Marques/** (387)
  - Autres marques/ (160)
  - Dev & tech/ (128)
  - Jeux/ (9)
  - Musique & vidéo/ (24)
  - Réseaux sociaux & messageries/ (66)
- **Médias & design/** (775)
  - Design/ (456)
  - Multimédia/ (233)
  - Photo/ (86)
- **Nature & météo/** (219)
  - Animaux/ (36)
  - Météo/ (111)
  - Nature/ (72)
- **Sciences & symboles/** (220)
  - Logique/ (8)
  - Maths/ (136)
  - Sciences/ (27)
  - Symboles/ (37)
  - Zodiaque/ (12)
- **Tech & données/** (936)
  - Appareils/ (551)
  - Bases de données/ (65)
  - Code & développement/ (185)
  - Connectivité/ (35)
  - Électricité/ (23)
  - Graphiques/ (77)
- **Texte & fichiers/** (1 316)
  - Fichiers & documents/ (383)
  - Lettres & chiffres/ (512)
  - Texte & mise en forme/ (421)
- **Vie quotidienne/** (463)
  - Linge/ (40)
  - Maison/ (40)
  - Nourriture & boissons/ (178)
  - Outils/ (23)
  - Santé/ (127)
  - Temps & agenda/ (55)

## Les noms

Chaque nom de fichier est un nom d'emoji valable pour Discord (2 à 32 caractères : lettres
minuscules, chiffres et `_`). Quand Lucide et Tabler ont une icône du même nom dans le même
dossier, celle de Tabler porte `_2` à la fin : c'est un autre dessin du même objet.

## Les ajouter sur Discord

- **Pour le bot (recommandé)** : Developer Portal, puis ton application, puis **Emojis**. Jusqu'à
  2 000 emojis, utilisables par le bot sur tous les serveurs. Le bot Blacklist importe déjà tout
  seul les siens depuis `assets/emojis/`.
- **Pour un serveur** : Paramètres du serveur, puis **Emoji**. Le nombre de places dépend du niveau
  de boost du serveur.

Comme chez Looks, les icônes sont blanches : on les voit mal en thème clair.

## Licences

- Icônes **Lucide** : licence ISC (`LICENCES/lucide.txt`).
- Icônes **Tabler** : licence MIT (`LICENCES/tabler.txt`).

Elles sont libres d'usage, y compris dans un bot. Les logos du dossier `Marques/` restent la
propriété de leurs marques : utilise-les seulement pour les désigner (par exemple un lien vers un
compte YouTube ou un serveur Discord).

## Regénérer le pack

Voir `blacklist-bot/apercu/outils/pack-emojis.js` (rendu avec Chromium) puis `decouper_pack.py`
(découpe en PNG).
