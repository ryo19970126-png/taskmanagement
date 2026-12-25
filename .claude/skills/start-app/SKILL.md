---
name: start-app
description: このアプリのデータベース・バックエンド・フロントエンドを、決まったポート(5432 / 8080 / 5173)で起動して動作を確認する。「サーバーを起動して」「アプリを起動して」「再起動して」「動作確認して」、ポートが使用中で起動できないときに必ず使う。
---

# アプリの起動

| サーバー | ポート |
|---|---|
| データベース(Docker) | 5432 |
| バックエンド | 8080 |
| フロントエンド | 5173 |

**ポートは変えない。** 使用中でも、別のポート(8081 や 5174 など)で起動しない。

以下はリポジトリ直下で実行する。順に進め、失敗したら次に進まない。

## 1. ポートを空ける

```sh
python3 .claude/skills/start-app/app_server.py prepare
```

このアプリの古いサーバー(`backend/` の java、`frontend/` の node)は、スクリプトが自動で停止する。

| 終了コード | 意味 | やること |
|---|---|---|
| 0 | ポートが空いた | 次へ進む |
| 3 | 別のアプリがポートを使っている(何も停止していない) | 下の「別のアプリが使っているとき」 |
| 1 | 失敗 | 表示された内容をユーザーに伝える |

### 別のアプリが使っているとき

表示されたポート、番号(PID)、コマンドをユーザーに示し、停止してよいか確認する。**返事があるまで停止しない。** 承認されたものだけを停止する。

- プロセス: `python3 .claude/skills/start-app/app_server.py prepare --stop-pid 番号`
- Docker のコンテナ: `docker stop コンテナ名` のあと、`prepare` をやり直す
- Homebrew の PostgreSQL: `brew services stop postgresql@18` のあと、`prepare` をやり直す

Docker 本体(`com.docker` で始まるプロセス)は停止しない。

## 2. データベースを起動する

```sh
docker compose up -d --wait
```

Docker が動いていなければ、`open -a Docker` で起動して待つ。

## 3. バックエンドとフロントエンドを起動する

それぞれ Bash の `run_in_background: true` で実行する(`&` は使わない)。

```sh
cd backend && JAVA_HOME=/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home SERVER_PORT=8080 ./gradlew bootRun
```

```sh
cd frontend && source ~/.nvm/nvm.sh && npm run dev
```

`frontend/node_modules` がないときは、先に `npm install` を実行する。

## 4. 動作を確認する

```sh
python3 .claude/skills/start-app/app_server.py verify
```

失敗したら、3 で起動したコマンドの出力を読んで原因を調べる。

## 5. ユーザーに伝える

- 確認できた内容と、http://localhost:5173 を開いて画面を見てもらうこと(見た目は `verify` では確認できない)
- 停止した古いサーバーがあれば、その内容
- ここで起動したサーバーは、Claude Code を終了すると止まること
