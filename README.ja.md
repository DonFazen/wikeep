<div align="center">

<h1><img src="src/client/static/icon.svg" width="34" alt=""> Wikeep</h1>

**小さなプログラムひとつで動く、チームのためのWiki。**

いっしょにリアルタイムで書き、どの言語でも検索でき、AIの編集案は人が承認します。

[はじめる](#install) · [ガイド](docs/run.md) · [API](docs/api.md) · [プラグイン](docs/plugins.md)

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

**Windows（コマンドプロンプト）**

```bat
powershell -ExecutionPolicy ByPass -c "irm https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.ps1 | iex"
```

**macOSとLinux（ターミナル）**

```sh
curl -fsSL https://raw.githubusercontent.com/uniqueopensource/wikeep/main/install.sh | sh
```

Node.jsもPythonも入っていないコンピューターで動きます。必要なものはすべて付いてきます。更新するときは、もう一度実行してください。

続いて起動します。コマンドが見つからない場合は、先に新しいターミナルを開いてください。

```sh
wikeep
```

セットアップはこれだけです。データベースも検索サーバーもキャッシュも入れる必要はありません。すべてがひとつのフォルダーに収まり、そのままコピーできます。

![2人で編集中のページ](docs/editing.png)

<a name="install"></a>
## ダウンロードとインストール

- **パッケージ:** [npm](https://www.npmjs.com/package/@uniqueoss/wikeep) · [PyPI](https://pypi.org/project/wikeep/) · [Docker Hub](https://hub.docker.com/r/uniqueoss/wikeep) · [GitHub Container Registry](https://github.com/uniqueopensource/wikeep/pkgs/container/wikeep)
- **すべてのリリース:** [GitHub Releases](https://github.com/uniqueopensource/wikeep/releases)

### インストールせずに試す

| 使うもの | コマンド |
| --- | --- |
| npm | `npx @uniqueoss/wikeep` |
| pnpm | `pnpm dlx @uniqueoss/wikeep` |
| Bun | `bun x @uniqueoss/wikeep` |
| uv | `uvx wikeep` |
| pipx | `pipx run wikeep` |

### インストールして使う

| 使うもの | コマンド |
| --- | --- |
| npm | `npm install -g @uniqueoss/wikeep` |
| uv | `uv tool install wikeep` |
| pipx | `pipx install wikeep` |
| pip | `pip install wikeep` |

### Docker

| 使うもの | コマンド |
| --- | --- |
| Docker Hub | `docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep` |
| GitHub | `docker run -p 4600:4600 -v wikeep:/data ghcr.io/uniqueopensource/wikeep` |

### 直接ダウンロード

- [`wikeep.tgz`](https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz) (最新版、npm用)
- [Pythonパッケージ（`.whl`）と以前の版](https://github.com/uniqueopensource/wikeep/releases)

```sh
npm install -g https://github.com/uniqueopensource/wikeep/releases/latest/download/wikeep.tgz
```

### ソースから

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

## なぜ新しいWikiなのか

チームのWikiがうまくいかなくなる理由は2つあります。運用が面倒なこと、そしてページがいつのまにか古くなり、誰も信用しなくなることです。Wikeepはその両方を解決するために作られました。

- **手入れがいらない。** プロセスはひとつ。ページ、検索、同時編集が最初から入っています。
- **正しさが続くページ。** ページごとに担当者と確認の間隔を決められます。担当者には通知が届き、読み直して確認済みにします。日付は全員に見えます。
- **先に確認するAI。** MCPに対応したAIツールなら、あなたとまったく同じ権限でWikiを検索して読めます。*提案*用のキーを渡せば、AIの編集は人が承認するまで保留されます。

![人の確認を待つ、AIによる編集の提案](docs/suggestion.png)

## できること

**書く**
- 全員のカーソルが見える**リアルタイム編集**。オフラインで書いた内容も残り、つながったときに送られます。
- 書きながら仕上がりの見た目で表示される**Markdown**。表、タスク、コード、数式、色付きのメモ。
- ページの中に置ける**図、グラフ、ボード、ダイアグラム**。図はあとから編集できます。
- YouTube、Vimeo、Loom、Figma、Google Docs、Miro、CodePenの**動画やデザイン**と、自動で更新される**ページの一覧**。
- どのページからでも**スライドとPDF**。PDFには配下のページすべてと目次を入れられます。
- テンプレート、タグ、ドラッグ＆ドロップでのページ移動。

![ページの中のグラフとボード](docs/blocks.png)

**見つける**
- **入力しながら検索**。どの言語でも使え、打ち間違いにも強く、ファイルも名前で見つかります。
- **Wikiに質問**すると、もとになったページへのリンク付きで答えが返ります。AIサービスは自分で選べ、自分のコンピューターで動かすこともできます。
- ページどうしのつながりを示す**マップ**。

![Wikiの内容から、出典付きで答えた質問](docs/ask.png)

**いっしょに働く**
- 担当者と日付の付いた**タスク**。どのページにも書け、ひとつの一覧に集まります。
- **読んでください**：ページを読んだことの確認を頼み、誰が読んだかを見られます。
- 閲覧しかできないページにも**変更を提案**できます。
- 選択した言葉への**コメント**、返信、リアクション、@メンション。
- 公開、閲覧のみ、非公開を選べる**スペース**。非公開は本当に非公開で、管理者も中を見られません。
- チーム全体にまとめて権限を渡せる**グループ**。
- ページを**フォロー**すると、Wiki内、メール、Slack、Discord、Microsoft Teams、Mattermostで知らせが届きます。
- 終了日を決められる**公開リンク**。必要ならパスワードも付けられます。
- AIを使った編集がはっきりわかる**完全な履歴**。どの版にも戻せます。

**チームを運営する**
- Google、Microsoft、GitHub、またはOpenID Connect対応サービスでの**シングルサインオン**。LDAPとActive Directoryにも対応。
- 認証アプリを使う**2段階ログイン**。
- **利用状況**：読まれているページ、忘れられたページ、見つからなかった検索。
- **要対応**：確認期限を過ぎたページ、切れたリンク、返答待ちの編集をひとつの一覧に。
- **プラグイン**、独自のCSS、毎日のバックアップ、ログインと権限変更の記録。
- **ページはずっとあなたのもの。** ConfluenceとNotion、Word・HTML・Markdownファイルから取り込めます。いつでもすべてをMarkdownで書き出せます。

**8つの言語に対応**：English、Deutsch、Español、Français、हिन्दी、日本語、Português、简体中文。ダークモードとスマートフォン向けの表示もあります。

![ヒンディー語、日本語、ドイツ語、ポルトガル語のホーム画面](docs/languages.png)

## 動かす

[Node.js](https://nodejs.org) 18以降が必要です。Wikeepは22.16以降で動きます。お使いの版が古い場合は、初回に適切な版を自分で用意し、元の版には触れません。

インストールして使い続けるには：

| コマンド | 内容 |
| --- | --- |
| `npm install -g @uniqueoss/wikeep` |  |
| `wikeep` | http://localhost:4600、データは ~/.wikeep |
| `wikeep --port 8080 --data ./wiki` |  |
| `wikeep --wifi` | 非公開：同じWi-Fiや社内ネットワークの人だけ |
| `wikeep --share` | 公開：どこからでも開けるリンク（Cloudflare経由） |
| `wikeep --help` |  |

初回起動時にセットアップコード付きのリンクが表示されるので、Wikiの所有者になれるのはあなただけです。

**Dockerなら**、どのフォルダーからでも：

```
docker run -p 4600:4600 -v wikeep:/data uniqueoss/wikeep
```

初回にセットアップ用のリンクが表示されます。ページは`wikeep`ボリュームに残ります。バックグラウンドで動かし続けるには、このリポジトリのクローンからComposeを使います：

| コマンド | 内容 |
| --- | --- |
| `docker compose up -d` |  |
| `docker compose logs wikeep` | セットアップ用のリンクを表示 |

**チーム向けにドメインで使う。** WebSocketを通すHTTPSプロキシの後ろに置き、アドレスを伝えます：

```
wikeep --url https://wiki.example.com --behind-proxy
```

[Caddy](https://caddyserver.com)なら1行です：`wiki.example.com { reverse_proxy localhost:4600 }`

**バックアップ。** 誰かが書いている最中でも安全です：

| コマンド | 内容 |
| --- | --- |
| `wikeep backup ./backup-monday` | 完全なコピー。--data でそのまま起動できる |
| `wikeep export ./pages` | 全ページをMarkdownファイルに |

**設定 → Wiki**で毎日のコピーを有効にし、S3対応のストレージへ送ることもできます。パスフレーズでの暗号化も選べます。

**設定 → 状態**は、確認が必要なことがあると知らせます。HTTPS、監視、ログ、引っ越しについては[チームでWikeepを動かす](docs/run.md)をご覧ください。

## もっと読む

以下のページは英語です。

- [チームで動かす](docs/run.md)：HTTPS、コピー、監視、更新
- [ログイン](docs/sign-in.md)：シングルサインオン、社内ディレクトリ、2段階ログイン
- [メールとチャット](docs/email-and-chat.md)：通知、Slackなどのアプリ、Webhook
- [プラグイン](docs/plugins.md)：数行で自作できます
- [API](docs/api.md)：スクリプトからできることすべて

## AIをつなぐ

**設定 → AIとキー**を開き、キーを作って、表示されたコマンドをコピーします。Claude Codeの場合：

```
claude mcp add --transport http wiki https://wiki.example.com/mcp --header "Authorization: Bearer wk_…"
```

| キー | AIにできること |
| --- | --- |
| 読む | ページの検索と閲覧 |
| 提案 | 加えて、編集と新しいページの提案。ひとつずつ人が承認または却下します |
| 書く | 加えて、ページの直接変更。履歴にはAIによる編集と記録されます |

ヘッダーを設定できるMCPクライアントならどれでも使えます。同じキーで`/api`のHTTP APIも使えます。

## 速さ

2コアのクラウドマシンで、300語のページが20,000ある場合：

| | |
| --- | --- |
| 起動 | 0.1秒未満 |
| 検索 | 珍しい語で約1ミリ秒、ほぼ全ページにある語で約0.1秒 |
| メモリ | 起動直後で約65 MB、負荷時で約185 MB |

## 知っておいてほしいこと

これはバージョン0.4です。Windows、macOS、Linux、Dockerで動く入念なテストがありますが、長年の利用実績や外部のセキュリティ監査はまだありません。

- 1台のサーバーで動きます。チームには向いていますが、数万人規模の会社には向きません。
- SAMLはありません。Okta、Microsoft Entra、Google Workspace、KeycloakはどれもOpenID Connectを提供しており、そちらで使えます。
- このページを含む翻訳は機械によるもので、母語話者の確認はまだです。修正を歓迎します。各言語は`src/client/words`の1ファイルです。
- メールの文面とサンプルページは英語です。

## 手伝う

アイデア、不具合の報告、変更を歓迎します。まず[CONTRIBUTING.md](CONTRIBUTING.md)をご覧ください。[貢献してくださった皆さん](https://github.com/uniqueopensource/wikeep/graphs/contributors)に感謝します。

## ライセンス

MITライセンス。ほかの方々のオープンソースの成果を含み、[THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt)に記載しています。
