<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**只需一个小程序就能运行的团队 Wiki。**

一起实时写作，用任何语言搜索，让 AI 提出修改建议，由你来批准。

[快速开始](#install) · [指南](docs/run.md) · [API](docs/api.md) · [插件](docs/plugins.md)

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

**Windows（PowerShell）**

```powershell
irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex
```

**Windows（命令提示符）**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOS 和 Linux（终端）**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

在没有 Node.js 和 Python 的电脑上也能用。Wikeep 需要的一切都会自动带上。想更新时再运行一次即可。

然后启动。如果找不到命令，请先打开一个新的终端窗口。

```sh
wikeep
```

这就是全部安装步骤。不用装数据库、搜索服务器或缓存。所有内容都在一个可以直接复制的文件夹里。

![两个人正在编辑同一页面](docs/editing.png)

<a name="install"></a>
## 下载与安装

- **软件包:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **所有版本:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### 免安装试用

| 使用 | 命令 |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### 长期安装

| 使用 | 命令 |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| 使用 | 命令 |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### 直接下载

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (最新版本，用于 npm)
- [Python 包（`.whl`）和旧版本](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### 从源代码运行

```sh
git clone https://github.com/uniqueopensource/wikeep
cd wikeep
npm ci
npm run build
node dist/start.cjs
```

### 更新

```sh
npm install -g @uniqueoss/wikeep@latest
uv tool upgrade wikeep
pipx upgrade wikeep
docker pull uniqueoss/wikeep
```

## 为什么再做一个 Wiki

团队 Wiki 常有两个问题：维护起来麻烦；页面悄悄过时，直到没人再相信它们。Wikeep 就是为解决这两点而做的。

- **无需照看。** 只有一个进程。页面、搜索和实时编辑都已内置。
- **页面始终可信。** 为页面指定负责人和检查周期。负责人会收到提醒，通读后确认。所有人都能看到日期。
- **先征求同意的 AI。** 任何支持 MCP 的 AI 工具都能以与你完全相同的权限搜索和阅读 Wiki。给它一个*建议*密钥，它的修改就会等待真人接受。

![AI 提出的修改建议，等待真人处理](docs/suggestion.png)

## 功能

**写作**
- **实时编辑**，能看到每个人的光标。离线时输入的文字会保留，恢复连接后发送。
- **Markdown**，边写边显示为成品效果。支持表格、任务、代码、数学公式和彩色提示。
- 页面内的**绘图、图表、看板和示意图**。绘图随时可以再编辑。
- 来自 YouTube、Vimeo、Loom、Figma、Google Docs、Miro 和 CodePen 的**视频与设计**，以及自动更新的**页面列表**。
- 任何页面都能变成**幻灯片和 PDF**。PDF 可以包含其下的所有页面，并附目录。
- 模板、标签，以及拖放移动页面。

![页面中的图表和看板](docs/blocks.png)

**查找**
- **边输入边搜索**，支持任何语言，能容忍拼写错误，也能按名称找到文件。
- **向 Wiki 提问**，得到附有来源页面链接的回答。AI 服务由你选择，也可以在你自己的电脑上运行。
- 展示页面之间如何链接的**地图**。

![根据 Wiki 内容回答的问题，并附来源](docs/ask.png)

**协作**
- 带有负责人和日期的**任务**，可写在任何页面上，并汇总到一个列表。
- **请阅读**：请大家确认已读某个页面，并查看谁已读。
- 对只能阅读的页面**建议修改**。
- 针对选中文字的**评论**、回复、表情回应和 @提及。
- **空间**可以是开放、只读或私密。私密就是私密：管理员也看不到里面的内容。
- **群组**，一次为整个团队授权。
- **关注**页面，在 Wiki 内、通过邮件，或在 Slack、Discord、Microsoft Teams、Mattermost 中收到消息。
- **公开链接**，可设结束日期，也可加密码。
- **完整历史**，用 AI 做的修改会清楚标出。可以回到任何版本。

**管理团队**
- 通过 Google、Microsoft、GitHub 或任何支持 OpenID Connect 的服务**单点登录**。也支持 LDAP 和 Active Directory。
- 使用身份验证器应用的**两步登录**。
- **使用情况**：哪些被阅读，哪些被遗忘，哪些搜索一无所获。
- **待处理**：把逾期未检查的页面、失效链接和等待答复的修改放在一个列表里。
- **插件**、自定义 CSS、每日备份，以及登录和权限变更日志。
- **页面始终属于你。** 可从 Confluence 和 Notion，以及 Word、HTML 和 Markdown 文件导入。随时把全部内容导出为 Markdown。

**支持八种语言**：English、Deutsch、Español、Français、हिन्दी、日本語、Português、简体中文。还有深色模式和手机布局。

![印地语、日语、德语和葡萄牙语的首页](docs/languages.png)

## 运行

你需要 [Node.js](https://nodejs.org) 18 或更新版本。Wikeep 在 22.16 及更新版本上运行。如果你的版本较旧，它会在首次运行时自行获取合适的版本，不会动你原有的。

长期安装：

| 命令 | 作用 |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600，数据在 ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | 私密：同一 Wi-Fi 或办公网络中的人 |
| `wikeep --share` | 公开：通过 Cloudflare 生成随处可用的链接 |
| `wikeep --help` |  |

首次启动会显示一个带设置码的链接，因此只有你能认领这个 Wiki。

**使用 Docker**，在任何文件夹中：

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

首次运行会显示设置链接。页面保存在 `wikeep` 卷中。要让它在后台持续运行，请在本仓库的克隆中使用 Compose：

| 命令 | 作用 |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | 显示设置链接 |

**供团队使用，部署在域名上。** 把它放在任何能转发 WebSocket 的 HTTPS 代理后面，并告诉它自己的地址：

```
wikeep --url https://wiki.example.com --behind-proxy
```

用 [Caddy](https://caddyserver.com) 只需一行：`wiki.example.com { reverse_proxy localhost:4600 }`

**备份。** 有人正在写作时也可以安全运行：

| 命令 | 作用 |
| --- | --- |
| `wikeep backup ./backup-monday` | 完整副本，可直接用 --data 启动 |
| `wikeep export ./pages` | 每个页面一个 Markdown 文件 |

你也可以在**设置 → Wiki** 中开启每日副本，并发送到任何兼容 S3 的存储，还可以用密码短语加密。

**设置 → 运行状况**会告诉你哪里需要留意。关于 HTTPS、监控、日志和迁移的更多内容，请看[为团队运行 Wikeep](docs/run.md)。

## 更多阅读

以下页面为英文。

- [为团队运行](docs/run.md)：HTTPS、副本、监控、更新
- [登录](docs/sign-in.md)：单点登录、企业目录、两步登录
- [邮件与聊天](docs/email-and-chat.md)：通知、Slack 等应用、Webhook
- [插件](docs/plugins.md)：几行代码就能写一个
- [API](docs/api.md)：脚本能做的一切

## 连接 AI

打开**设置 → AI 与密钥**，创建一个密钥，然后复制显示的命令。以 Claude Code 为例：

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| 密钥 | AI 能做什么 |
| --- | --- |
| 阅读 | 搜索和阅读页面 |
| 建议 | 还可以提议修改和新页面，每一条都由真人接受或拒绝 |
| 写入 | 还可以直接修改页面，历史会把每次修改标为用 AI 完成 |

任何能设置请求头的 MCP 客户端都可以使用。同样的密钥也适用于 `/api` 下的 HTTP API。

## 速度

在一台 2 核云服务器上，有 20,000 个页面、每页 300 词：

| | |
| --- | --- |
| 启动 | 不到 0.1 秒 |
| 搜索 | 罕见词约 1 毫秒，几乎每页都有的词约 0.1 秒 |
| 内存 | 启动后约 65 MB，繁忙时约 185 MB |

## 须知

这是 0.4 版。它有一套完善的测试，在 Windows、macOS、Linux 和 Docker 中运行，但还没有经过多年使用，也没有经过外部安全审查。

- 它在一台服务器上运行。适合团队，不适合数万人的公司。
- 不支持 SAML。Okta、Microsoft Entra、Google Workspace 和 Keycloak 都提供 OpenID Connect，可以使用。
- 包括本页在内的翻译由机器完成，尚未经母语者检查。非常欢迎修正：每种语言是 `src/client/words` 中的一个文件。
- 邮件文本和示例页面为英文。

## 参与

欢迎提出想法、报告问题和提交修改。请从 [CONTRIBUTING.md](CONTRIBUTING.md) 开始。感谢[所有贡献者](https://github.com/uniqueopensource/wikeep/graphs/contributors)。

## 许可证

MIT 许可证。其中包含他人的开源成果，署名见 [THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt)。
