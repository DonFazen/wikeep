<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**Um wiki para equipes que roda como um único programa pequeno.**

Escrevam juntos ao vivo, pesquisem em qualquer idioma e deixem a IA sugerir edições que você aprova.

[Começar](#install) · [Guia](docs/run.md) · [API](docs/api.md) · [Plugins](docs/plugins.md)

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

**Windows (Prompt de Comando)**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS e Linux (Terminal)**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

Funciona em um computador sem Node.js nem Python. Tudo de que o Wikeep precisa vem junto. Execute de novo quando quiser atualizar.

Depois, inicie. Se o comando não for encontrado, abra antes uma nova janela do terminal.

```sh
wikeep
```

Essa é toda a instalação. Não há banco de dados, servidor de busca nem cache para instalar. Tudo fica em uma pasta que você pode copiar.

![Uma página sendo editada por duas pessoas](docs/editing.png)

<a name="install"></a>
## Baixar e instalar

- **Pacotes:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **Todas as versões:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### Experimentar sem instalar

| Com | Comando |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### Deixar instalado

| Com | Comando |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| Com | Comando |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### Download direto

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (versão mais recente, para npm)
- [Pacote Python (`.whl`) e versões anteriores](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### A partir do código-fonte

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### Atualizar

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## Por que mais um wiki

Duas coisas dão errado com wikis de equipe. Dá trabalho mantê-los, e as páginas ficam desatualizadas em silêncio até ninguém mais confiar nelas. O Wikeep foi feito para resolver as duas.

- **Nada para cuidar.** Um único processo. Páginas, busca e edição ao vivo já vêm incluídas.
- **Páginas que continuam corretas.** Dê a uma página alguém que cuide dela e defina de quanto em quanto tempo verificá-la. A pessoa recebe um lembrete, lê a página toda e a confirma. Todos veem a data.
- **IA que pergunta antes.** Qualquer ferramenta de IA compatível com MCP pode pesquisar e ler o seu wiki com exatamente o seu acesso. Dê a ela uma chave para *sugerir*, e as edições esperam até uma pessoa aceitar.

![Uma edição sugerida pela IA, esperando por uma pessoa](docs/suggestion.png)

## O que vem incluído

**Escrever**
- **Edição ao vivo** com os cursores de todos. O que você digita sem conexão fica guardado e é enviado quando você volta.
- **Markdown**, mostrado como texto pronto enquanto você escreve. Tabelas, tarefas, código, matemática e notas coloridas.
- **Desenhos, gráficos, quadros e diagramas** dentro de uma página. Os desenhos continuam editáveis.
- **Vídeos e designs** do YouTube, Vimeo, Loom, Figma, Google Docs, Miro e CodePen, e **listas de páginas** que se atualizam sozinhas.
- **Slides e PDF** de qualquer página. Um PDF pode incluir todas as páginas dentro dela, com um sumário.
- Modelos, etiquetas e arrastar e soltar para mover páginas.

![Um gráfico e um quadro dentro de uma página](docs/blocks.png)

**Encontrar**
- **Busca enquanto você digita** em qualquer idioma, tolerante a erros de digitação. Também encontra arquivos pelo nome.
- **Pergunte ao wiki** e receba uma resposta com links para as páginas de onde ela veio. Você escolhe o serviço de IA, e ele pode rodar no seu próprio computador.
- **Um mapa** de como as páginas se ligam umas às outras.

![Uma pergunta respondida a partir do wiki, com a fonte](docs/ask.png)

**Trabalhar juntos**
- **Tarefas** com uma pessoa e um dia, escritas em qualquer página e reunidas em uma lista.
- **Por favor, leia isto**: peça que as pessoas confirmem que leram uma página e veja quem leu.
- **Sugerir uma alteração** em uma página que você só pode ler.
- **Comentários** em palavras selecionadas, respostas, reações e @menções.
- **Espaços** abertos, somente leitura ou privados. Privado é privado: nem os admins conseguem ver dentro.
- **Grupos**, para dar acesso a uma equipe inteira de uma vez.
- **Siga** uma página e receba novidades dentro do wiki, por e-mail ou no Slack, Discord, Microsoft Teams ou Mattermost.
- **Links públicos** com data de término e, se quiser, senha.
- **Histórico completo**, com as edições feitas com IA claramente marcadas. Volte a qualquer versão.

**Cuidar de uma equipe**
- **Login único** com Google, Microsoft, GitHub ou qualquer coisa que fale OpenID Connect. LDAP e Active Directory também.
- **Login em duas etapas** com um aplicativo autenticador.
- **Estatísticas**: o que é lido, o que foi esquecido e o que as pessoas procuraram em vão.
- **Precisa de cuidado**: uma lista de páginas atrasadas, links quebrados e edições esperando resposta.
- **Plugins**, seu próprio CSS, backups diários e um registro de logins e mudanças de acesso.
- **Suas páginas continuam suas.** Importe do Confluence e do Notion, além de arquivos Word, HTML e Markdown. Exporte tudo como Markdown, quando quiser.

**Em oito idiomas**: English, Deutsch, Español, Français, हिन्दी, 日本語, Português, 简体中文. Modo escuro e layout para celular também.

![A página inicial em hindi, japonês, alemão e português](docs/languages.png)

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 18 ou mais novo. O Wikeep roda no 22.16 e mais novos. Se o seu for mais antigo, ele busca sozinho a versão certa na primeira vez e não mexe na sua.

Para deixar instalado:

| Comando | O que faz |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600, dados em ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | privado: pessoas na mesma rede Wi-Fi ou do escritório |
| `wikeep --share` | público: um link que funciona de qualquer lugar, pela Cloudflare |
| `wikeep --help` |  |

A primeira inicialização mostra um link com um código de configuração, para que só você possa assumir o wiki.

**Com Docker**, de qualquer pasta:

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

A primeira execução mostra o link de configuração. As páginas ficam no volume `wikeep`. Para mantê-lo rodando em segundo plano, use o Compose a partir de um clone deste repositório:

| Comando | O que faz |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | mostra o link de configuração |

**Para a sua equipe, em um domínio.** Coloque-o atrás de qualquer proxy HTTPS que deixe passar WebSockets e informe o endereço dele:

```
wikeep --url https://wiki.example.com --behind-proxy
```

Com o [Caddy](https://caddyserver.com), é uma linha: `wiki.example.com { reverse_proxy localhost:4600 }`

**Backups.** Seguro mesmo enquanto as pessoas escrevem:

| Comando | O que faz |
| --- | --- |
| `wikeep backup ./backup-monday` | uma cópia completa, pronta para iniciar com --data |
| `wikeep export ./pages` | cada página como arquivo Markdown |

Você também pode ativar uma cópia diária em **Configurações → Wiki** e enviá-la para qualquer armazenamento compatível com S3, protegida com uma frase secreta se quiser.

**Configurações → Saúde** avisa quando algo precisa de atenção. Há mais sobre HTTPS, monitoramento, logs e mudança de servidor em [Wikeep para uma equipe](docs/run.md).

## Mais para ler

Estas páginas estão em inglês.

- [Rodar para uma equipe](docs/run.md): HTTPS, cópias, monitoramento, atualizações
- [Login](docs/sign-in.md): login único, diretórios de empresa, login em duas etapas
- [E-mail e chat](docs/email-and-chat.md): avisos, Slack e outros aplicativos, webhooks
- [Plugins](docs/plugins.md): escreva o seu em poucas linhas
- [API](docs/api.md): tudo o que um script pode fazer

## Conectar uma IA

Abra **Configurações → IA e chaves**, crie uma chave e copie o comando mostrado. Para o Claude Code:

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| Chave | O que a IA pode fazer |
| --- | --- |
| Ler | Pesquisar e ler páginas |
| Sugerir | Também propor edições e páginas novas. Uma pessoa aceita ou recusa cada uma |
| Escrever | Também alterar páginas diretamente. O histórico marca cada edição como feita com IA |

Funciona com qualquer cliente MCP que permita definir um cabeçalho. As mesmas chaves servem para a API HTTP em `/api`.

## Qual a velocidade

Em uma máquina na nuvem de 2 núcleos com 20.000 páginas de 300 palavras cada:

| | |
| --- | --- |
| Início | Menos de 0,1 segundo |
| Busca | Cerca de 1 ms para uma palavra rara, cerca de 0,1 segundo para palavras que aparecem em quase todas as páginas |
| Memória | Cerca de 65 MB após iniciar, cerca de 185 MB em uso intenso |

## Bom saber

Esta é a versão 0.4. Ela tem um conjunto completo de testes que roda no Windows, macOS, Linux e no Docker, mas ainda não tem anos de uso nem uma revisão de segurança externa.

- Roda em um único servidor. Isso serve para uma equipe, não para uma empresa com dezenas de milhares de pessoas.
- Não há SAML. Okta, Microsoft Entra, Google Workspace e Keycloak oferecem OpenID Connect, que funciona.
- As traduções, incluindo esta página, foram feitas por uma máquina e ainda não foram revisadas por falantes nativos. Correções são muito bem-vindas: cada idioma é um arquivo em `src/client/words`.
- Os textos dos e-mails e as páginas de exemplo estão em inglês.

## Ajudar

Ideias, relatos de erros e mudanças são bem-vindos. Comece por [CONTRIBUTING.md](CONTRIBUTING.md). Obrigado a [todos que contribuem](https://github.com/uniqueopensource/wikeep/graphs/contributors).

## Licença

Licença MIT. Inclui trabalho de código aberto de outras pessoas, creditado em [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).
