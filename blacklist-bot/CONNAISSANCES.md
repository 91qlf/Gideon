# Bot Discord « Blacklist » : fiche de connaissances complète

> Analyse faite le 08/12/2026 à partir de l'archive `blacklist.rar`.
> Le code source (sans le token ni `node_modules`) est copié dans `source/`.
> Le fichier `.env` d'origine n'est **pas** recopié : `source/.env.example` reprend sa structure, avec le champ `TOKEN` vide.
> **Refonte appliquée le 08/12/2026** : style façon Looks, 28 emojis, `&help` en menu, `&clearwl` corrigé. Le reste fonctionne comme avant. Cette fiche est à jour ; le détail de la refonte est au §12.

---

## 1. Identité et stack technique

| Élément | Valeur |
|---|---|
| Nom du paquet | `blacklist-bot` v1.0.0 |
| Description | « Bot Discord de gestion de blacklist, avec commandes en préfixe (discord.js v14) » |
| Runtime | Node.js ≥ 18, CommonJS |
| Dépendances | `discord.js` ^14.15.3 (verrouillé à **14.27.0** dans le lockfile), `dotenv` ^16.4.5 (verrouillé à **16.6.1**) |
| Lancement | `npm start` → `node index.js` |
| Préfixe | `&` (variable `PREFIX` ; `!` si elle est absente) |
| Interface | Messages **Components V2** (`ContainerBuilder`, `TextDisplay`, `Section` + vignette d'avatar, `Separator`, `MediaGallery`), avec `MessageFlags.IsComponentsV2` |
| Présence | Statut **Ne pas déranger** (`dnd`), aucune activité |
| Stockage | Fichiers JSON dans `src/data/`, lus et écrits de façon synchrone à chaque appel. Pas de base de données |
| Langue | Tout en français (messages, logs, commentaires) |

**Intents** : `Guilds`, `GuildMessages`, `MessageContent`, `GuildMembers`. Les intents privilégiés *Message Content* et *Server Members* doivent être activés dans le Developer Portal.
**Partials** : `Message`, `Channel`.
**Permission Discord requise** : *Bannir des membres* sur chaque serveur où le bot doit bannir.

### Ce que fait le bot, en une phrase
Une blacklist **globale et multi-serveurs** : quand un utilisateur est ajouté, le bot le **bannit de tous les serveurs** où il est présent et a la permission de bannir. S'il revient sur un serveur, il est **rebanni automatiquement** tant qu'il reste dans la liste. Le retrait le **débannit partout**.

---

## 2. Arborescence

```
index.js                 point d'entrée : valide les JSON, charge commandes + events, login
resetdata.js             script manuel : remet toutes les données à zéro (avec sauvegarde)
package.json / package-lock.json / .gitignore (node_modules/, .env, npm-debug.log)
config.json              ({} : inutilisé, la vraie config est src/data/config.json)
.env                     secrets et réglages (voir §3)
assets/emojis/           28 PNG : les emojis du bot, importés dans l'application au démarrage (refonte)
src/
  handlers/commandHandler.js   charge src/commands/*.js (name + execute + aliases)
  handlers/eventHandler.js     charge src/events/**/*.js récursivement (name, once, execute)
  events/
    ready.js                   statut DND + logs de connexion + import des emojis (refonte)
    messageCreate.js           routeur de commandes préfixe
    guildMemberAdd.js          rebannissement automatique des blacklistés
    guildCreate.js / guildDelete.js / error.js   logs console
    logs/blacklistAdd.js       event CUSTOM : log d'ajout dans un salon + ping de 2 rôles
  commands/                    21 fichiers (voir §5)
  utils/                       gestionnaires de données + helpers (voir §7)
                               + ui.js (mise en forme), emojis.js, commandTable.js (refonte)
  data/                        JSON persistés + backups/ + corrupted/
```

Les commandes et les events sont chargés **au démarrage**. Il n'y a pas de slash commands ni de script de déploiement.

---

## 3. Configuration `.env`

| Variable | Rôle | Valeur dans l'archive |
|---|---|---|
| `TOKEN` | Jeton du bot | **présent en clair dans l'archive**, non recopié ici (voir §10) |
| `PREFIX` | Préfixe des commandes | `&` |
| `OWNER_ID` | ID **System+**, séparés par des virgules ou des espaces. Le 1er est affiché comme « Made by » dans `&help` | `1261777495481647139,1501153677560385576` |
| `EMOJI_LIST` | **Plus utilisé depuis la refonte** (avant : emoji du titre de `&sys`) | `<:search:1579807638407876758>` |
| `EMOJI_OWNER` | **Plus utilisé depuis la refonte** (avant : emoji du titre de `&owner`) | même emoji `search` |
| `EMOJI_WHITELIST` | **Plus utilisé depuis la refonte** (avant : emoji du titre de `&wl`) | même emoji `search` |
| `HELP_IMAGE_URL` | Image par défaut en haut de `&help` (lien `media.discordapp.net`) | défini |
| `BL_RATE_LIMIT_MAX` | Ajouts `&bl` + `&blsys` autorisés par heure et par personne | `5` |
| `BLACKLIST_LOG_CHANNEL_ID` | Salon des logs d'ajout | `1579805526118637619` |
| `BLACKLIST_LOG_ROLE_1` / `_2` | Rôles mentionnés dans chaque log | `1579805548495241236` / `1579805579583688744` |

Avant la refonte, l'emoji `<:search:1579807638407876758>` était aussi codé en dur dans `&bl search`, `&blinfo` et `&info`. Les icônes sont maintenant les emojis de l'application (§12).

---

## 4. Système de permissions

### 4.1 Les 4 niveaux (`utils/permissionLevels.js`)

Chaque niveau inclut tous ceux en dessous.

| Niveau | Valeur | Source | Qui l'attribue |
|---|---|---|---|
| **System+** | 4 | `OWNER_ID` dans `.env` (uniquement) | modification du `.env` |
| **System** | 3 | `src/data/systems.json` | `&sys` |
| **Owner** | 2 | `src/data/owners.json` | `&owner` |
| **Whitelist** | 1 | `src/data/whitelist.json` | `&wl` |
| (aucun) | 0 | – | – |

Alias acceptés pour les niveaux (`&change`) : `wl`, `whitelist`, `owner`, `own`, `sys`, `system`, `system+`, `sys+`, `systemplus`.

> `systems.json` donne le niveau **System**. Le statut **System+** vient **exclusivement** de `OWNER_ID` (fonction `isSystem()`, dont le nom prête à confusion).

### 4.2 Niveau requis par défaut pour chaque commande (`utils/permissionsManager.js`)

| Commande | Défaut | | Commande | Défaut |
|---|---|---|---|---|
| `help` | Whitelist | | `clearinfo` | System+ |
| `bl` | Owner | | `wl` | Owner |
| `blsys` | System | | `clearwl` | System+ |
| `unbl` | Owner | | `owner` | System+ |
| `blinfo` | Whitelist | | `clearowner` | System+ |
| `info` | Whitelist | | `sys` | System+ |
| `mybl` | Owner | | `clearsys` | System+ |
| `blstats` | System | | `stopbl` | System+ |
| `clearblacklist` | System+ | | *(commande inconnue)* | System+ |

**Toujours réservées au System+ (codé en dur, non modifiable)** : `change`, `permreset`, `setperm` (ces trois forment `LOCKED_COMMANDS`) et `helpimage` (qui n'est pas dans `DEFAULT_LEVELS`).

### 4.3 Deux mécanismes de surcharge, cumulables
- **`&change <cmd> <niveau>`** : change le niveau minimum d'une commande. Stocké dans `permissions.json` (`{ "cmd": niveau }`) et annulé par `&permreset`.
- **`&setperm <cmd> @user`** : accorde ou retire un accès **individuel**, quel que soit le niveau. Stocké dans `userPermissions.json` (`{ "cmd": ["id", …] }`).
- Accès = `niveau suffisant` **OU** `permission individuelle` (`hasCommandAccess`).

### 4.4 Surcharges actives dans les données livrées
`permissions.json` = `{ "clearblacklist": 3, "owner": 3 }` : les **Systems** peuvent donc utiliser `&clearblacklist` et gérer les Owners (`&owner`).

### 4.5 Comportement face à un utilisateur non autorisé
Le bot **ne répond rien**. `&help` n'affiche rien non plus si la personne n'a pas accès.

---

## 5. Les commandes, une par une

Format commun : réponse dans un container Components V2, avec `allowedMentions: { parse: [] }` (les mentions s'affichent mais ne notifient personne). La cible se donne par **mention** ou par **ID brut** (17 à 20 chiffres). Les **bots sont toujours refusés** comme cible.

Listes paginées : **10 entrées par page** (5 pour `&info`), boutons gris ‹ › (icônes `ui_prev` / `ui_next`) utilisables **seulement par l'auteur** de la commande, actifs **2 minutes** puis désactivés.
Confirmations (`clear*`) : boutons **Confirmer** (rouge) et **Annuler**, valables **30 secondes**, avec une sauvegarde datée avant suppression.

### Blacklist
| Commande | Usage | Effet |
|---|---|---|
| `&bl` | `&bl` | Liste paginée de toute la blacklist (mention + ID) |
| | `&bl @user/ID [raison]` | Ajout **classique** puis **ban sur tous les serveurs**, log dans le salon, confirmation « a été ajouté à la blacklist avec la raison : … ». Raison par défaut : « Aucune raison spécifiée. » |
| | `&bl search <mot>` | Recherche dans les **raisons** (insensible à la casse), affichage détaillé |
| `&blsys` | `&blsys @user/ID [raison]` | Même chose avec `type: "system"`. **Seul l'auteur** (ou un System+) pourra le retirer |
| `&unbl` | `&unbl @user/ID` | Retire de la blacklist, **débannit partout** et ferme l'entrée d'historique |
| `&blinfo` | `&blinfo @user/ID` | Fiche de la blacklist **active** (avatar, ID, tag, type, auteur, date, raison) |
| `&info` | `&info @user/ID` | **Historique complet** (actif + retiré, avec qui et quand), 5 par page, statut actuel |
| `&mybl` | `&mybl` | Blacklists **actives** ajoutées par soi-même (dates en timestamps Discord : chacun les voit dans son fuseau) |
| `&blstats` | `&blstats` | Total actif (classique/système), ajouts sur 24 h et 7 jours, total historique, **top 5 des ajouteurs** |
| `&stopbl` | `&stopbl <durée>` / `off` (`cancel`, `stop`, `0`) / sans argument | **Gèle** `&bl`, `&blsys` **et** `&unbl` pour tous sauf les Systems et System+. Durées : `s m h d w`, combinables (`1h30m`) |
| `&clearblacklist` (alias `&clearbl`) | confirmation | Débannit et retire **toute la blacklist classique**. Les blacklists **système sont conservées** |
| `&clearinfo` | `@user/ID` ou `all` | Supprime l'historique `&info` d'une personne ou de tout le monde (ne change **pas** le statut actuel) |

**Règles de protection pour `&bl` et `&blsys`** (dans cet ordre) :
1. impossible de se blacklister soi-même ;
2. un **System+ ne peut jamais** être blacklisté, même par un autre System+ ;
3. **protection du staff** : seul un System+ peut blacklister quelqu'un de niveau ≥ Whitelist ;
4. si la personne est déjà blacklistée, le bot renvoie vers `&unbl` ;
5. `&stopbl` actif : refusé si le niveau est inférieur à System ;
6. **limite de débit** : `BL_RATE_LIMIT_MAX`/heure, **compteur partagé** entre `&bl` et `&blsys` (clé `bl:<auteur>`), fenêtre **glissante** d'1 h, **en mémoire** (remise à zéro au redémarrage). Le System+ n'est jamais limité. Seuls les ajouts réussis sont comptés.

**Ban** : boucle sur tous les serveurs en cache. Le bot ignore ceux où il n'a pas *Bannir des membres* et ceux où la personne est déjà bannie. Raison du ban : `L'utilisateur a été blacklist pour le motif : <raison>` (ou `… blacklist (système) …`). Le détail (serveurs réussis et en échec) n'apparaît que dans la console.
**Débannissement** : raison `L'utilisateur a été deblacklist par : <tag>`.

### Gestion du staff
| Commande | Usage | Effet |
|---|---|---|
| `&wl` (alias `&whitelist`) | sans argument / `@user/ID` | Liste, ou **bascule** ajout/retrait de la Whitelist |
| `&owner` | idem | Liste, ou bascule Owner |
| `&sys` | idem | Liste, ou bascule System (`systems.json`) |
| `&clearowner` | confirmation | Vide `owners.json` (avec sauvegarde) |
| `&clearsys` | confirmation | Vide `systems.json` (avec sauvegarde) |
| `&clearwl` | confirmation | Vide `whitelist.json` (avec sauvegarde). Corrigé par la refonte : avant, la commande ne répondait pas (bug n°1, §9) |

### Administration (System+ uniquement)
| Commande | Usage | Effet |
|---|---|---|
| `&change` | `&change <cmd> <niveau>` | Surcharge le niveau d'une commande |
| `&permreset` | – | Supprime toutes les surcharges `&change` |
| `&setperm` | `&setperm <cmd> [@user/ID]` | Sans cible : liste les accès individuels. Avec cible : **bascule** l'accès |
| `&helpimage` | `<url>` / `clear` / sans argument | Image de `&help` (stockée dans `config.json`, sinon `HELP_IMAGE_URL`) |
| `&help` | – | Accueil : niveau de la personne, catégories accessibles avec leur nombre de commandes, image éventuelle, « Made by <1er OWNER_ID> ». Un menu déroulant ouvre chaque catégorie (2 minutes, auteur seul) |

---

## 6. Events

- **`ready`** (une fois) : passe en DND et affiche le tag et le nombre de serveurs, puis importe dans l'application les emojis qui manquent (depuis `assets/emojis/`).
- **`messageCreate`** : ignore les bots et les MP. Préfixe → nom en minuscules → commande ou alias. En cas d'erreur : « Une erreur est survenue lors de l'exécution de cette commande. » (icône `ui_error` depuis la refonte, ❌ avant).
- **`guildMemberAdd`** : si le membre est blacklisté et que le bot a *Bannir des membres*, il est **rebanni** avec la raison stockée.
- **`blacklistAdd`** (custom, émis par `&bl` et `&blsys`) : container envoyé dans `BLACKLIST_LOG_CHANNEL_ID`, précédé de la **mention des 2 rôles** (seules mentions autorisées ; avant la refonte, elle était sur la première ligne du container). Il contient le titre « Nouvel ajout - Blacklist », l'utilisateur, le type, la raison, l'auteur, le nombre de serveurs bannis ou en échec, la vignette d'avatar et l'horodatage.
- **`guildCreate` / `guildDelete` / `error`** : logs console uniquement.

---

## 7. Utilitaires et données

| Fichier de données | Format | Géré par |
|---|---|---|
| `blacklist.json` | `[{ id, reason, addedBy, addedByUsername, addedByDisplayName, addedAt(ms), type: "system"\|null }]` (l'ancien format `["id"]` est migré automatiquement) | `blacklistManager` |
| `blacklistHistory.json` | mêmes champs + `removedAt, removedBy, removedByUsername`. **Jamais supprimé par `&unbl`** | `blacklistHistoryManager` |
| `whitelist.json` / `owners.json` / `systems.json` | `["id", …]` | managers correspondants |
| `permissions.json` | `{ cmd: niveau }` | `permissionsManager` |
| `userPermissions.json` | `{ cmd: ["id"] }` | `userPermissionsManager` |
| `stopbl.json` | `{ until, setBy, setAt }` | `stopblManager` |
| `config.json` | `{ helpImage? }` | `configManager` |

- **`dataValidator.js`** (au démarrage, avant le login) : vérifie que chaque JSON est valide et du bon type. Un fichier corrompu est copié dans `src/data/corrupted/<fichier>.<ts>.corrupted` puis réinitialisé, avec un log explicite.
- **`backupManager.js`** : copie `src/data/backups/JJ.MM.AAAA/<fichier>.<timestamp>.bak.json` avant toute action destructive. Il garde **20 sauvegardes maximum par fichier et par jour**.
- **`systemsManager.js`** : à la première création, `systems.json` est rempli avec les `OWNER_ID`.
- **`resetdata.js`** (`node resetdata.js`) : sauvegarde puis remet à zéro blacklist, historique, owners, whitelist, permissions, userPermissions et stopbl, et remplit systems avec `OWNER_ID`. Ne touche **pas** à `config.json`.
- **`logger.js`** : console colorée `[HH:MM:SS] [LABEL] message` (heure fr-FR).
- **`duration.js`** : `(\d+)(w|d|h|m|s)`, unités cumulables.
- **`resolveUser.js`** : prend d'abord la mention, puis le premier argument qui ressemble à un ID (cache, sinon fetch API) et refuse les bots.

---

## 8. État des données au moment de l'archive (08/12/2026)

**Personnes repérées**
- `1261777495481647139` : pseudo **65nq**, nom affiché **eren**. 1er `OWNER_ID`, donc **System+ et « créateur »** affiché dans `&help`. Auteur de presque tous les ajouts.
- `1501153677560385576` : 2e `OWNER_ID` (System+).
- `485909802933944341` : **ba9f** / « Noche ». A fait un ajout-retrait de test le 19/08/2026.
- `357941188260790282` et `503841269286567957` : anciens **Systems**, retirés par un `&clearsys` le 10/11/2026 à 22:39 (selon la sauvegarde).

**Listes actuelles** : whitelist, owners et systems **vides** ; aucun `&stopbl` actif ; aucune permission individuelle ; surcharges `clearblacklist=3`, `owner=3`.

**Blacklist active (1 entrée)** : `1163441281180106812`, classique, sans raison, ajoutée par eren le **08/12/2026 à 11:36**.

**Historique (12 entrées, heure de Paris)**

| Date d'ajout | Cible | Type | Raison | Retiré le |
|---|---|---|---|---|
| 19/08/2026 17:59 | 1396537956105453748 | classique | – | 19/08 (45 s après, test de Noche) |
| 10/11/2026 22:36 | 1193127026111033355 | classique | « test » | 11/11 11:08 |
| 10/11/2026 22:38 | 1058831580413558876 | système | – | 10/11 22:38 |
| 10/11/2026 23:09 | 1146459146946883584 | système | – | 12/11 |
| 12/11/2026 20:00 | 1146459146946883584 | système | « jamais unbl » | 08/12 11:21 |
| 12/11/2026 21:40 | 248616121249300481 | système | – | 08/12 11:21 |
| 13/11/2026 17:58 | 1112778275471773887 | système | – | 08/12 11:21 |
| 13/11/2026 17:58 | 1551659762041753714 | classique | – | 08/12 11:21 |
| 13/11/2026 17:59 | 1482461498684211211 | système | – | 08/12 11:21 |
| 14/11/2026 20:48 | 1000471064444407818 | classique | – | 14/11 20:49 |
| 14/11/2026 21:36 | 1000471064444407818 | classique | « bztmr » | 08/12 11:21 |
| 08/12/2026 11:36 | 1163441281180106812 | classique | – | **actif** |

Le 08/12/2026, la blacklist a été vidée entièrement :
- à 11:21:37, un **`&clearblacklist`** a sauvegardé `blacklist.json` (6 entrées, dans `backups/08.12.2026/`), puis a retiré les 2 entrées classiques (11:21:38) ;
- de 11:21:50 à 11:22:08, les 4 entrées **système** (que `&clearblacklist` ne touche pas) ont été retirées une par une avec `&unbl` ;
- à 11:36, une nouvelle entrée a été ajoutée.

L'historique n'a pas été vidé. `resetdata.js` a été modifié le même jour à 10:19, mais aucune trace ne montre qu'il a été lancé. Le bot semble encore en **phase de test**.

---

## 9. Bugs et incohérences repérés

1. **Corrigé par la refonte.** `&clearwl` n'existait pas : `src/commands/clearwl.js` contenait une **ancienne copie de `help.js`** (`name: "help"`), écrasée au chargement par `help.js`. `&clearwl` était donc listé dans `&help` mais ne faisait rien. La commande est maintenant écrite sur le modèle de `clearowner.js`.
2. Commentaire faux dans `blacklistManager.js` : « retirer quelqu'un ne le débannit pas ». En réalité, `&unbl` **débannit partout**.
3. Le commentaire de `.env` parle d'une fenêtre **fixe** d'1 h, alors que `rateLimiter.js` utilise une fenêtre **glissante**. Le compteur est aussi perdu au redémarrage.
4. `ephemeral: true` (refus des boutons), déprécié dans discord.js 14.2x, est remplacé par `flags: MessageFlags.Ephemeral` depuis la refonte. Reste : l'event `ready` est déprécié au profit de `clientReady` dans discord.js 14.27. Un avertissement s'affiche au démarrage, mais le bot marche.
5. Les en-têtes de `error.js`, `guildCreate.js` et `guildDelete.js` indiquent `src/events/logs/…` alors que ces fichiers sont dans `src/events/`.
6. `EMOJI_LIST` n'est plus lu nulle part depuis la refonte. `hasAnyAccess()` (maintenant dans `commandTable.js`) reste inutilisé.
7. Le bannissement et le débannissement sont **séquentiels sur tous les serveurs**, avec un `bans.fetch` par serveur : c'est lent avec beaucoup de serveurs, et `&clearblacklist` multiplie ce temps par le nombre d'entrées.
8. Les I/O JSON sont synchrones et sans verrou : risque d'écritures concurrentes en cas d'usage intensif. Ça reste acceptable à petite échelle.
9. Le mot-clé de `&bl search` est injecté tel quel dans le titre (le markdown n'est pas échappé).
10. Les textes d'aide contiennent `&` en dur, même si `PREFIX` change.
11. `&info` et `&unbl` sans cible valide ne répondent **rien**.
12. `&wl`, `&owner` et `&sys` **basculent** sans confirmation : un mauvais ID retire quelqu'un.
13. Une fois whitelisté (par un Owner via `&wl`), un utilisateur devient **impossible à blacklister** par les Owners et Systems (protection du staff). Seul un System+ peut alors le faire.

---

## 10. Sécurité : à faire

- **Le `TOKEN` du bot est en clair dans l'archive `blacklist.rar`.** Si cette archive a été envoyée ou partagée ailleurs, **régénère le token** (Discord Developer Portal → ton application → *Bot* → *Reset Token*) puis mets à jour `.env`.
- Ne jamais commiter `.env` (il est déjà dans `.gitignore`).
- L'archive est **complète** : avec `bsdtar` (libarchive), ses 3119 fichiers s'extraient sans erreur et `npm ls` ne signale rien. Une première extraction avec `unar` avait échoué sur 183 fichiers de `node_modules`, mais c'était l'outil, pas l'archive.

---

## 11. Remettre le bot en route

```bash
cd source
cp .env.example .env   # puis remplir TOKEN
npm install
npm start
```
Dans le Developer Portal : activer les intents **Message Content** et **Server Members**. Inviter le bot avec la permission **Bannir des membres**, et placer son rôle **au-dessus** des membres à bannir.
Au premier démarrage après la refonte, le bot importe ses 28 emojis dans l'application (Developer Portal → ton application → *Emojis*). Le dossier `assets/emojis/` doit donc rester à côté de `index.js`.

---

## 12. Refonte du 08/12/2026 (appliquée)

- **Style façon Looks** dans toutes les réponses : titre avec l'icône de la commande et une ligne grise de sous-titre, séparateurs, citations grises, champs « libellé en gras / valeur », boutons gris avec icône. « Confirmer » reste rouge.
- **28 emojis d'application** : 21 commandes et 7 d'interface, dans `assets/emojis/`. `src/utils/emojis.js` les importe tout seul au démarrage. Si un emoji manque, le bot marche pareil, sans l'icône.
- **Dates en timestamps Discord** (`<t:…>`) : chacun voit l'heure dans son propre fuseau.
- **`&help` en menu** : un accueil avec les catégories, puis un menu déroulant pour chacune. La liste des commandes du help est dans `src/utils/commandTable.js` : c'est là qu'on ajoute une nouvelle commande.
- **`&clearwl` corrigé** (bug n°1).
- **Inchangé** : accès et refus, données écrites et sauvegardes, bans et débans, `customId` des boutons, délais (2 min, 30 s), events, pings, logs console.
- **Vérification** : 55 scénarios joués avec un faux Discord. Le bot est identique à l'original, sauf `&help` et `&clearwl`, les 2 changements voulus. Les outils et les photos de chaque commande sont dans `apercu/`.
