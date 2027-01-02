<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**Un wiki para equipos que funciona como un solo programa pequeño.**

Escribid juntos en vivo, buscad en cualquier idioma y dejad que la IA sugiera cambios que una persona aprueba.

[Empezar](#install) · [Guía](docs/run.md) · [API](docs/api.md) · [Plugins](docs/plugins.md)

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

**Windows (Símbolo del sistema)**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS y Linux (Terminal)**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

Funciona en un ordenador sin Node.js ni Python. Todo lo que Wikeep necesita viene incluido. Ejecútalo otra vez cuando quieras actualizar.

Después, arráncalo. Si no se encuentra el comando, abre primero una ventana de terminal nueva.

```sh
wikeep
```

Esa es toda la instalación. No hay base de datos, servidor de búsqueda ni caché que instalar. Todo vive en una carpeta que puedes copiar.

![Una página que editan dos personas](docs/editing.png)

<a name="install"></a>
## Descargar e instalar

- **Paquetes:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **Todas las versiones:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### Probarlo sin instalar

| Con | Comando |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### Dejarlo instalado

| Con | Comando |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| Con | Comando |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### Descarga directa

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (última versión, para npm)
- [Paquete de Python (`.whl`) y versiones anteriores](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### Desde el código fuente

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### Actualizar

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## Por qué otro wiki

Con los wikis de equipo fallan dos cosas. Mantenerlos es una carga, y sus páginas se quedan anticuadas en silencio hasta que nadie se fía de ellas. Wikeep está hecho para arreglar ambas.

- **Nada que mantener.** Un solo proceso. Las páginas, la búsqueda y la edición en vivo vienen incluidas.
- **Páginas que siguen siendo ciertas.** Asigna a una página alguien que la cuide y cada cuánto revisarla. Esa persona recibe un aviso, la lee entera y la confirma. Todos ven la fecha.
- **IA que pregunta antes.** Cualquier herramienta de IA compatible con MCP puede buscar y leer tu wiki con exactamente tus permisos. Dale una clave para *sugerir* y sus cambios esperan a que una persona los acepte.

![Un cambio sugerido por la IA, a la espera de una persona](docs/suggestion.png)

## Qué incluye

**Escribir**
- **Edición en vivo** con los cursores de todos. Lo que escribes sin conexión se guarda y se envía cuando vuelves.
- **Markdown**, que se ve como texto terminado mientras escribes. Tablas, tareas, código, matemáticas y notas de color.
- **Dibujos, gráficos, tableros y diagramas** dentro de una página. Los dibujos se pueden seguir editando.
- **Vídeos y diseños** de YouTube, Vimeo, Loom, Figma, Google Docs, Miro y CodePen, y **listas de páginas** que se actualizan solas.
- **Diapositivas y PDF** de cualquier página. Un PDF puede incluir todas las páginas que contiene, con un índice.
- Plantillas, etiquetas y arrastrar y soltar para mover páginas.

![Un gráfico y un tablero dentro de una página](docs/blocks.png)

**Encontrar**
- **Búsqueda mientras escribes** en cualquier idioma, que perdona las erratas. También encuentra archivos por su nombre.
- **Pregunta al wiki** y recibe una respuesta con enlaces a las páginas de donde sale. Tú eliges el servicio de IA, y puede funcionar en tu propio ordenador.
- **Un mapa** de cómo se enlazan las páginas entre sí.

![Una pregunta respondida desde el wiki, con su fuente](docs/ask.png)

**Trabajar juntos**
- **Tareas** con una persona y un día, escritas en cualquier página y reunidas en una lista.
- **Por favor, lee esto**: pide que confirmen que han leído una página y mira quién lo ha hecho.
- **Sugerir un cambio** en una página que solo puedes leer.
- **Comentarios** sobre palabras seleccionadas, respuestas, reacciones y @menciones.
- **Espacios** abiertos, de solo lectura o privados. Privado es privado: los administradores tampoco pueden ver dentro.
- **Grupos**, para dar acceso a todo un equipo de una vez.
- **Sigue** una página y recibe novedades dentro del wiki, por correo o en Slack, Discord, Microsoft Teams o Mattermost.
- **Enlaces públicos** con fecha de fin y, si quieres, contraseña.
- **Historial completo**, con los cambios hechos con IA claramente marcados. Vuelve a cualquier versión.

**Gestionar un equipo**
- **Inicio de sesión único** con Google, Microsoft, GitHub o cualquier cosa que hable OpenID Connect. También LDAP y Active Directory.
- **Inicio de sesión en dos pasos** con una aplicación de autenticación.
- **Estadísticas**: qué se lee, qué se ha olvidado y qué se buscó en vano.
- **Por atender**: una lista con las páginas vencidas, los enlaces rotos y los cambios que esperan respuesta.
- **Plugins**, tu propio CSS, copias de seguridad diarias y un registro de inicios de sesión y cambios de acceso.
- **Tus páginas siguen siendo tuyas.** Importa desde Confluence y Notion, y archivos Word, HTML y Markdown. Exporta todo como Markdown cuando quieras.

**En ocho idiomas**: English, Deutsch, Español, Français, हिन्दी, 日本語, Português, 简体中文. También modo oscuro y diseño para móvil.

![La página de inicio en hindi, japonés, alemán y portugués](docs/languages.png)

## Ponerlo en marcha

Necesitas [Node.js](https://nodejs.org) 18 o posterior. Wikeep funciona con 22.16 y posteriores. Si el tuyo es más antiguo, consigue por sí mismo el adecuado la primera vez y no toca el tuyo.

Para dejarlo instalado:

| Comando | Qué hace |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600, datos en ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | privado: personas en la misma Wi-Fi o red de oficina |
| `wikeep --share` | público: un enlace que funciona desde cualquier lugar, a través de Cloudflare |
| `wikeep --help` |  |

El primer arranque muestra un enlace con un código de configuración, para que solo tú puedas hacerte con el wiki.

**Con Docker**, desde cualquier carpeta:

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

La primera ejecución muestra el enlace de configuración. Las páginas se guardan en el volumen `wikeep`. Para que siga funcionando en segundo plano, usa Compose desde un clon de este repositorio:

| Comando | Qué hace |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | muestra el enlace de configuración |

**Para tu equipo, en un dominio.** Ponlo detrás de cualquier proxy HTTPS que deje pasar WebSockets e indícale su dirección:

```
wikeep --url https://wiki.example.com --behind-proxy
```

Con [Caddy](https://caddyserver.com) es una sola línea: `wiki.example.com { reverse_proxy localhost:4600 }`

**Copias de seguridad.** Se pueden hacer mientras la gente escribe:

| Comando | Qué hace |
| --- | --- |
| `wikeep backup ./backup-monday` | una copia completa, lista para arrancar con --data |
| `wikeep export ./pages` | cada página como archivo Markdown |

También puedes activar una copia diaria en **Ajustes → Wiki** y enviarla a cualquier almacenamiento compatible con S3, protegida con una frase de contraseña si quieres.

**Ajustes → Estado** avisa cuando algo necesita atención. Hay más sobre HTTPS, supervisión, registros y traslados en [Wikeep para un equipo](docs/run.md).

## Más para leer

Estas páginas están en inglés.

- [Usarlo con un equipo](docs/run.md): HTTPS, copias, supervisión, actualizaciones
- [Inicio de sesión](docs/sign-in.md): inicio de sesión único, directorios de empresa, dos pasos
- [Correo y chat](docs/email-and-chat.md): avisos, Slack y otras aplicaciones, webhooks
- [Plugins](docs/plugins.md): escribe el tuyo en unas líneas
- [API](docs/api.md): todo lo que puede hacer un script

## Conectar una IA

Abre **Ajustes → IA y claves**, crea una clave y copia el comando que aparece. Para Claude Code:

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| Clave | Qué puede hacer la IA |
| --- | --- |
| Leer | Buscar y leer páginas |
| Sugerir | Además, proponer cambios y páginas nuevas. Una persona acepta o rechaza cada uno |
| Escribir | Además, cambiar páginas directamente. El historial marca cada cambio como hecho con IA |

Funciona con cualquier cliente MCP que permita definir una cabecera. Las mismas claves sirven para la API HTTP en `/api`.

## Qué rápido es

En una máquina en la nube de 2 núcleos con 20.000 páginas de 300 palabras cada una:

| | |
| --- | --- |
| Arranque | Menos de 0,1 segundos |
| Búsqueda | Alrededor de 1 ms para una palabra rara, unos 0,1 segundos para palabras que están en casi todas las páginas |
| Memoria | Unos 65 MB tras arrancar, unos 185 MB con actividad |

## Conviene saber

Esta es la versión 0.4. Tiene un conjunto de pruebas exhaustivo que se ejecuta en Windows, macOS, Linux y Docker, pero no lleva años de uso ni ha pasado una revisión de seguridad externa.

- Funciona en un solo servidor. Eso va bien para un equipo, no para una empresa de decenas de miles de personas.
- No hay SAML. Okta, Microsoft Entra, Google Workspace y Keycloak ofrecen OpenID Connect, que sí funciona.
- Las traducciones, incluida esta página, las hizo una máquina y aún no las han revisado hablantes nativos. Las correcciones son muy bienvenidas: cada idioma es un archivo en `src/client/words`.
- Los textos de los correos y las páginas de ejemplo están en inglés.

## Ayudar

Las ideas, los informes de errores y los cambios son bienvenidos. Empieza por [CONTRIBUTING.md](CONTRIBUTING.md). Gracias a [todas las personas que colaboran](https://github.com/uniqueopensource/wikeep/graphs/contributors).

## Licencia

Licencia MIT. Incluye trabajo de código abierto de otras personas, reconocido en [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
