<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**Un wiki d’équipe qui tient en un seul petit programme.**

Écrivez ensemble en direct, cherchez dans toutes les langues et laissez l’IA proposer des modifications que vous approuvez.

[Démarrer](#install) · [Guide](docs/run.md) · [API](docs/api.md) · [Plugins](docs/plugins.md)

</div>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.de.md">Deutsch</a> |
  <a href="README.es.md">Español</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.hi.md">हिन्दी</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.pt.md">Português</a> |
  <a href="README.zh.md">简体中文</a>
</p>

<div align="center">

[![Tests](https://github.com/uniqueopensource/wikeep/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/uniqueopensource/wikeep/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@uniqueoss/wikeep?logo=npm&logoColor=white&label=npm&color=CB3837)](https://www.npmjs.com/package/@uniqueoss/wikeep)
[![PyPI version](https://img.shields.io/pypi/v/wikeep?logo=pypi&logoColor=white&label=PyPI&color=3775A9)](https://pypi.org/project/wikeep/)
[![Docker pulls](https://img.shields.io/docker/pulls/uniqueoss/wikeep?logo=docker&logoColor=white&label=docker%20pulls&color=2496ED)](https://hub.docker.com/r/uniqueoss/wikeep)
[![GitHub stars](https://img.shields.io/github/stars/uniqueopensource/wikeep?logo=github&label=stars&color=F5B301)](https://github.com/uniqueopensource/wikeep/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-2EA44F)](LICENSE)

</div>

**npx (Node.js)**

```sh
npx @uniqueoss/wikeep
```

**Windows (PowerShell)**

```powershell
irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex
```

**Windows (Invite de commandes)**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS et Linux (Terminal)**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

Fonctionne sur un ordinateur sans Node.js ni Python. Tout ce dont Wikeep a besoin est fourni. Relancez-la quand vous voulez pour mettre à jour.

Puis lancez-le. Si la commande est introuvable, ouvrez d’abord une nouvelle fenêtre de terminal.

```sh
wikeep
```

C’est toute l’installation. Pas de base de données, de serveur de recherche ni de cache à installer. Tout se trouve dans un seul dossier que vous pouvez copier.

![Une page modifiée par deux personnes](docs/editing.png)

<a name="install"></a>
## Télécharger et installer

- **Paquets:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **Toutes les versions:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### L’essayer sans l’installer

| Avec | Commande |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### Le garder installé

| Avec | Commande |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| Avec | Commande |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### Téléchargement direct

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (dernière version, pour npm)
- [Paquet Python (`.whl`) et versions précédentes](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### Depuis le code source

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### Mettre à jour

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## Pourquoi un wiki de plus

Deux choses tournent mal avec les wikis d’équipe. Les faire fonctionner est une corvée, et leurs pages vieillissent sans bruit jusqu’à ce que plus personne ne s’y fie. Wikeep est conçu pour régler les deux.

- **Rien à entretenir.** Un seul processus. Les pages, la recherche et l’édition en direct sont intégrées.
- **Des pages qui restent vraies.** Confiez une page à quelqu’un et indiquez à quelle fréquence la vérifier. Cette personne reçoit un rappel, relit la page et la valide. Tout le monde voit la date.
- **Une IA qui demande d’abord.** Tout outil d’IA compatible MCP peut chercher et lire dans votre wiki avec exactement vos droits. Donnez-lui une clé pour *suggérer*, et ses modifications attendent qu’une personne les accepte.

![Une modification proposée par l’IA, en attente d’une personne](docs/suggestion.png)

## Ce que vous obtenez

**Écrire**
- **Édition en direct** avec le curseur de chacun. Ce que vous tapez hors ligne est gardé et envoyé à votre retour.
- **Markdown**, affiché comme un texte fini pendant que vous écrivez. Tableaux, tâches, code, maths et notes en couleur.
- **Dessins, graphiques, tableaux de tâches et diagrammes** dans une page. Les dessins restent modifiables.
- **Vidéos et maquettes** de YouTube, Vimeo, Loom, Figma, Google Docs, Miro et CodePen, et **listes de pages** qui se mettent à jour toutes seules.
- **Diapositives et PDF** depuis n’importe quelle page. Un PDF peut inclure toutes les pages qu’elle contient, avec un sommaire.
- Modèles, étiquettes et glisser-déposer pour déplacer les pages.

![Un graphique et un tableau dans une page](docs/blocks.png)

**Trouver**
- **Recherche pendant la frappe** dans toutes les langues, indulgente avec les fautes. Elle trouve aussi les fichiers par leur nom.
- **Interroger le wiki** et obtenir une réponse avec des liens vers les pages d’où elle vient. Vous choisissez le service d’IA, et il peut tourner sur votre propre ordinateur.
- **Une carte** des liens entre les pages.

![Une question à laquelle le wiki répond, avec sa source](docs/ask.png)

**Travailler ensemble**
- **Tâches** avec une personne et un jour, écrites sur n’importe quelle page et réunies dans une liste.
- **À lire, s’il vous plaît** : demandez aux gens de confirmer qu’ils ont lu une page, et voyez qui l’a fait.
- **Suggérer une modification** sur une page que vous pouvez seulement lire.
- **Commentaires** sur les mots sélectionnés, réponses, réactions et @mentions.
- **Espaces** ouverts, en lecture seule ou privés. Privé veut dire privé : les admins ne voient pas non plus à l’intérieur.
- **Groupes**, pour donner accès à toute une équipe d’un coup.
- **Suivez** une page et recevez les nouvelles dans le wiki, par e-mail ou dans Slack, Discord, Microsoft Teams ou Mattermost.
- **Liens publics** avec une date de fin et un mot de passe si vous le souhaitez.
- **Historique complet**, où les modifications faites avec l’IA sont clairement signalées. Revenez à n’importe quelle version.

**Gérer une équipe**
- **Authentification unique** avec Google, Microsoft, GitHub ou tout ce qui parle OpenID Connect. LDAP et Active Directory aussi.
- **Connexion en deux étapes** avec une application d’authentification.
- **Statistiques** : ce qui est lu, ce qui est oublié et ce que les gens ont cherché en vain.
- **À soigner** : une seule liste des pages en retard, des liens cassés et des modifications en attente de réponse.
- **Plugins**, votre propre CSS, sauvegardes quotidiennes et journal des connexions et des changements d’accès.
- **Vos pages restent les vôtres.** Importez depuis Confluence et Notion, ainsi que des fichiers Word, HTML et Markdown. Exportez tout en Markdown, à tout moment.

**En huit langues** : English, Deutsch, Español, Français, हिन्दी, 日本語, Português, 简体中文. Un mode sombre et un affichage pour téléphone aussi.

![La page d’accueil en hindi, japonais, allemand et portugais](docs/languages.png)

## Le lancer

Il vous faut [Node.js](https://nodejs.org) 18 ou plus récent. Wikeep fonctionne avec 22.16 et plus récent. Si le vôtre est plus ancien, il récupère lui-même la bonne version la première fois et ne touche pas à la vôtre.

Pour le garder installé :

| Commande | Ce qu’elle fait |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600, données dans ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | privé : les personnes sur le même Wi-Fi ou réseau de bureau |
| `wikeep --share` | public : un lien qui marche de partout, via Cloudflare |
| `wikeep --help` |  |

Le premier démarrage affiche un lien avec un code d’installation, pour que vous seul puissiez prendre possession du wiki.

**Avec Docker**, depuis n’importe quel dossier :

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

Le premier lancement affiche le lien d’installation. Les pages restent dans le volume `wikeep`. Pour le laisser tourner en arrière-plan, utilisez Compose depuis un clone de ce dépôt :

| Commande | Ce qu’elle fait |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | affiche le lien d’installation |

**Pour votre équipe, sur un domaine.** Placez-le derrière n’importe quel proxy HTTPS qui laisse passer les WebSockets, et donnez-lui son adresse :

```
wikeep --url https://wiki.example.com --behind-proxy
```

Avec [Caddy](https://caddyserver.com), cela tient en une ligne : `wiki.example.com { reverse_proxy localhost:4600 }`

**Sauvegardes.** Sans risque pendant que les gens écrivent :

| Commande | Ce qu’elle fait |
| --- | --- |
| `wikeep backup ./backup-monday` | une copie complète, prête à démarrer avec --data |
| `wikeep export ./pages` | chaque page en fichier Markdown |

Vous pouvez aussi activer une copie quotidienne dans **Réglages → Wiki** et l’envoyer vers tout stockage compatible S3, protégée par une phrase secrète si vous le souhaitez.

**Réglages → État** vous dit quand quelque chose mérite un coup d’œil. Pour en savoir plus sur HTTPS, la surveillance, les journaux et le déménagement : [Wikeep pour une équipe](docs/run.md).

## À lire aussi

Ces pages sont en anglais.

- [Le faire tourner pour une équipe](docs/run.md) : HTTPS, copies, surveillance, mises à jour
- [Connexion](docs/sign-in.md) : authentification unique, annuaires d’entreprise, connexion en deux étapes
- [E-mail et messagerie](docs/email-and-chat.md) : notifications, Slack et autres applications, webhooks
- [Plugins](docs/plugins.md) : écrivez le vôtre en quelques lignes
- [API](docs/api.md) : tout ce qu’un script peut faire

## Connecter une IA

Ouvrez **Réglages → IA et clés**, créez une clé et copiez la commande affichée. Pour Claude Code :

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| Clé | Ce que l’IA peut faire |
| --- | --- |
| Lire | Chercher et lire des pages |
| Suggérer | Proposer aussi des modifications et de nouvelles pages. Une personne accepte ou refuse chacune |
| Écrire | Modifier aussi les pages directement. L’historique signale chaque modification comme faite avec l’IA |

Cela marche avec tout client MCP qui permet de définir un en-tête. Les mêmes clés fonctionnent pour l’API HTTP sous `/api`.

## Quelle vitesse

Sur une machine cloud à 2 cœurs avec 20 000 pages de 300 mots chacune :

| | |
| --- | --- |
| Démarrage | Moins de 0,1 seconde |
| Recherche | Environ 1 ms pour un mot rare, environ 0,1 seconde pour les mots présents sur presque toutes les pages |
| Mémoire | Environ 65 Mo après le démarrage, environ 185 Mo en activité |

## Bon à savoir

C’est la version 0.4. Une suite de tests approfondie tourne sous Windows, macOS, Linux et dans Docker, mais Wikeep n’a ni des années d’usage ni un audit de sécurité externe derrière lui.

- Il tourne sur un seul serveur. Cela convient à une équipe, pas à une entreprise de dizaines de milliers de personnes.
- Il n’y a pas de SAML. Okta, Microsoft Entra, Google Workspace et Keycloak proposent tous OpenID Connect, qui fonctionne.
- Les traductions, y compris cette page, ont été faites par une machine et n’ont pas encore été relues par des locuteurs natifs. Les corrections sont les bienvenues : chaque langue est un fichier dans `src/client/words`.
- Les textes des e-mails et les pages d’exemple sont en anglais.

## Aider

Les idées, les rapports de bugs et les changements sont les bienvenus. Commencez par [CONTRIBUTING.md](CONTRIBUTING.md). Merci à [toutes les personnes qui contribuent](https://github.com/uniqueopensource/wikeep/graphs/contributors).

## Licence

Licence MIT. Wikeep inclut le travail open source d’autres personnes, crédité dans [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
