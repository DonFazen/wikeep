<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**Ein Team-Wiki, das als ein einziges kleines Programm läuft.**

Gemeinsam live schreiben, in jeder Sprache suchen und die KI Änderungen vorschlagen lassen, die du freigibst.

[Loslegen](#install) · [Anleitung](docs/run.md) · [API](docs/api.md) · [Plugins](docs/plugins.md)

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

**Windows (Eingabeaufforderung)**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS und Linux (Terminal)**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

Funktioniert auf einem Computer ohne Node.js und ohne Python. Alles, was Wikeep braucht, kommt mit. Zum Aktualisieren einfach noch einmal ausführen.

Danach starten. Wird der Befehl nicht gefunden, öffne zuerst ein neues Terminalfenster.

```sh
wikeep
```

Das ist die ganze Einrichtung. Keine Datenbank, kein Suchserver und kein Cache zu installieren. Alles liegt in einem Ordner, den du kopieren kannst.

![Eine Seite, die zwei Personen gerade bearbeiten](docs/editing.png)

<a name="install"></a>
## Herunterladen und installieren

- **Pakete:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **Alle Versionen:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### Ausprobieren, ohne zu installieren

| Mit | Befehl |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### Dauerhaft installieren

| Mit | Befehl |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| Mit | Befehl |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### Direkt herunterladen

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (neueste Version, für npm)
- [Python-Paket (`.whl`) und ältere Versionen](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### Aus dem Quellcode

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### Aktualisieren

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## Warum noch ein Wiki

Bei Team-Wikis gehen zwei Dinge schief. Der Betrieb ist lästig, und die Seiten veralten still und leise, bis ihnen niemand mehr traut. Wikeep ist dafür gebaut, beides zu lösen.

- **Nichts zu pflegen.** Ein Prozess. Seiten, Suche und gemeinsames Bearbeiten sind eingebaut.
- **Seiten, die stimmen.** Gib einer Seite jemanden, der sich um sie kümmert, und lege fest, wie oft sie geprüft wird. Die Person wird erinnert, liest die Seite durch und bestätigt sie. Alle sehen das Datum.
- **KI, die erst fragt.** Jedes KI-Werkzeug, das MCP unterstützt, kann dein Wiki mit genau deinen Rechten durchsuchen und lesen. Gib ihm einen Schlüssel zum *Vorschlagen*, und seine Änderungen warten, bis ein Mensch sie annimmt.

![Eine von der KI vorgeschlagene Änderung, die auf einen Menschen wartet](docs/suggestion.png)

## Was du bekommst

**Schreiben**
- **Gemeinsam live bearbeiten** mit den Cursorn aller Beteiligten. Was du offline tippst, bleibt erhalten und wird gesendet, sobald du wieder online bist.
- **Markdown**, das schon beim Schreiben als fertiger Text erscheint. Tabellen, Aufgaben, Code, Mathematik und farbige Hinweise.
- **Zeichnungen, Diagramme, Boards und Ablaufpläne** direkt in der Seite. Zeichnungen bleiben bearbeitbar.
- **Videos und Entwürfe** aus YouTube, Vimeo, Loom, Figma, Google Docs, Miro und CodePen sowie **Seitenlisten**, die sich selbst aktuell halten.
- **Folien und PDF** aus jeder Seite. Ein PDF kann alle Unterseiten samt Inhaltsverzeichnis enthalten.
- Vorlagen, Tags und Verschieben von Seiten per Drag-and-drop.

![Ein Diagramm und ein Board in einer Seite](docs/blocks.png)

**Finden**
- **Suche beim Tippen** in jeder Sprache, die Tippfehler verzeiht. Sie findet auch Dateien nach Namen.
- **Das Wiki fragen** und eine Antwort mit Links zu den Seiten bekommen, aus denen sie stammt. Du wählst den KI-Dienst, und er kann auf deinem eigenen Computer laufen.
- **Eine Karte**, die zeigt, wie Seiten miteinander verlinkt sind.

![Eine Frage, aus dem Wiki beantwortet, mit Quelle](docs/ask.png)

**Zusammenarbeiten**
- **Aufgaben** mit Person und Datum, auf jeder Seite notiert und in einer Liste gesammelt.
- **Bitte lesen**: Bitte Leute zu bestätigen, dass sie eine Seite gelesen haben, und sieh, wer es getan hat.
- **Änderung vorschlagen** auf einer Seite, die du nur lesen darfst.
- **Kommentare** zu markierten Wörtern, Antworten, Reaktionen und @Erwähnungen.
- **Bereiche**, die offen, nur lesbar oder privat sind. Privat heißt privat: Auch Admins können nicht hineinsehen.
- **Gruppen**, um einem ganzen Team auf einmal Zugriff zu geben.
- **Folge** einer Seite und erhalte Neuigkeiten im Wiki, per E-Mail oder in Slack, Discord, Microsoft Teams oder Mattermost.
- **Öffentliche Links** mit Enddatum und, wenn du willst, mit Passwort.
- **Vollständiger Verlauf**, in dem mit KI gemachte Änderungen klar markiert sind. Zurück zu jeder Version.

**Ein Team betreuen**
- **Single Sign-on** mit Google, Microsoft, GitHub oder allem, was OpenID Connect spricht. Auch LDAP und Active Directory.
- **Anmeldung in zwei Schritten** mit einer Authenticator-App.
- **Einblicke**: was gelesen wird, was vergessen ist und wonach vergeblich gesucht wurde.
- **Zu erledigen**: eine Liste mit überfälligen Seiten, defekten Links und Änderungen, die auf Antwort warten.
- **Plugins**, eigenes CSS, tägliche Backups und ein Protokoll der Anmeldungen und Zugriffsänderungen.
- **Deine Seiten bleiben deine.** Importiere aus Confluence und Notion sowie Word-, HTML- und Markdown-Dateien. Exportiere jederzeit alles als Markdown.

**In acht Sprachen**: English, Deutsch, Español, Français, हिन्दी, 日本語, Português, 简体中文. Dazu ein dunkler Modus und eine Ansicht fürs Handy.

![Die Startseite auf Hindi, Japanisch, Deutsch und Portugiesisch](docs/languages.png)

## So läuft es

Du brauchst [Node.js](https://nodejs.org) 18 oder neuer. Wikeep läuft auf 22.16 und neuer. Ist deine Version älter, holt es sich beim ersten Mal selbst die richtige und lässt deine unberührt.

Dauerhaft installieren:

| Befehl | Was er tut |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600, Daten in ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | privat: Leute im selben WLAN oder Büronetz |
| `wikeep --share` | öffentlich: ein Link, der überall funktioniert, über Cloudflare |
| `wikeep --help` |  |

Der erste Start gibt einen Link mit einem Einrichtungscode aus, damit nur du das Wiki übernehmen kannst.

**Mit Docker**, aus jedem Ordner:

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

Der erste Lauf gibt den Einrichtungslink aus. Die Seiten bleiben im Volume `wikeep`. Damit es im Hintergrund weiterläuft, nutze Compose aus einem Klon dieses Repositorys:

| Befehl | Was er tut |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | zeigt den Einrichtungslink |

**Für dein Team, auf einer Domain.** Stelle es hinter einen beliebigen HTTPS-Proxy, der WebSockets durchlässt, und nenne ihm seine Adresse:

```
wikeep --url https://wiki.example.com --behind-proxy
```

Mit [Caddy](https://caddyserver.com) ist das eine Zeile: `wiki.example.com { reverse_proxy localhost:4600 }`

**Backups.** Auch möglich, während Leute schreiben:

| Befehl | Was er tut |
| --- | --- |
| `wikeep backup ./backup-monday` | eine vollständige Kopie, startbereit mit --data |
| `wikeep export ./pages` | jede Seite als Markdown-Datei |

Du kannst auch eine tägliche Kopie unter **Einstellungen → Wiki** einschalten und sie an jeden Speicher schicken, der S3 spricht, auf Wunsch mit einer Passphrase verschlüsselt.

**Einstellungen → Zustand** sagt dir, wenn etwas Aufmerksamkeit braucht. Mehr über HTTPS, Überwachung, Protokolle und Umzug steht in [Wikeep für ein Team betreiben](docs/run.md).

## Mehr zum Lesen

Diese Seiten sind auf Englisch.

- [Für ein Team betreiben](docs/run.md): HTTPS, Kopien, Überwachung, Updates
- [Anmeldung](docs/sign-in.md): Single Sign-on, Firmenverzeichnisse, Anmeldung in zwei Schritten
- [E-Mail und Chat](docs/email-and-chat.md): Hinweise, Slack und andere Apps, Webhooks
- [Plugins](docs/plugins.md): in ein paar Zeilen selbst geschrieben
- [API](docs/api.md): alles, was ein Skript tun kann

## KI verbinden

Öffne **Einstellungen → KI und Schlüssel**, erstelle einen Schlüssel und kopiere den angezeigten Befehl. Für Claude Code:

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| Schlüssel | Was die KI tun darf |
| --- | --- |
| Lesen | Seiten suchen und lesen |
| Vorschlagen | Zusätzlich Änderungen und neue Seiten vorschlagen. Ein Mensch nimmt jede an oder lehnt sie ab |
| Schreiben | Zusätzlich Seiten direkt ändern. Der Verlauf markiert jede Änderung als mit KI gemacht |

Das geht mit jedem MCP-Client, in dem du einen Header setzen kannst. Dieselben Schlüssel gelten für die HTTP-API unter `/api`.

## Wie schnell

Auf einem Cloud-Rechner mit 2 Kernen und 20.000 Seiten zu je 300 Wörtern:

| | |
| --- | --- |
| Start | Weniger als 0,1 Sekunden |
| Suche | Etwa 1 ms für ein seltenes Wort, etwa 0,1 Sekunden für Wörter, die auf fast jeder Seite stehen |
| Speicher | Etwa 65 MB nach dem Start, etwa 185 MB unter Last |

## Gut zu wissen

Dies ist Version 0.4. Es gibt eine gründliche Testsuite, die unter Windows, macOS, Linux und in Docker läuft, aber Wikeep ist noch nicht jahrelang im Einsatz und wurde nicht von außen auf Sicherheit geprüft.

- Es läuft auf einem Server. Das passt für ein Team, nicht für einen Konzern mit Zehntausenden.
- Es gibt kein SAML. Okta, Microsoft Entra, Google Workspace und Keycloak bieten alle OpenID Connect, und das funktioniert.
- Die Übersetzungen, auch diese Seite, stammen von einer Maschine und wurden noch nicht von Muttersprachlern geprüft. Korrekturen sind sehr willkommen: Jede Sprache ist eine Datei in `src/client/words`.
- Die E-Mail-Texte und die Beispielseiten sind auf Englisch.

## Mithelfen

Ideen, Fehlerberichte und Änderungen sind willkommen. Fang mit [CONTRIBUTING.md](CONTRIBUTING.md) an. Danke an [alle, die beitragen](https://github.com/uniqueopensource/wikeep/graphs/contributors).

## Lizenz

MIT-Lizenz. Enthält Open-Source-Arbeit anderer, aufgeführt in [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
