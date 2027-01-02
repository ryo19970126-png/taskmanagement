# タスク管理アプリ

要件定義書は [docs/requirements.md](docs/requirements.md) を参照してください。

## 今できること

- DB に登録されたリストとカードを、ボード画面に表示する
- カードの優先度（高・中・低）と期限日を表示する（期限を過ぎた日付は赤字）
- 各リストの「+ カードを追加」から、モーダルを開き、タイトル・説明・期限日・優先度を入力してカードを登録する(タイトル以外は省略可)
- カードの追加と優先度の変更では、優先度に合った位置(高 → 中 → 低 → なし)に自動で入る。その後は自由に並び替えられる
- カードを押すと詳細画面が開き、タイトル・説明・期限日・優先度を読んで直せる
- カードをドラッグ＆ドロップで、別のリストへ移動したり並び替えたりできる(指では長押し。キーボードは Space で持ち上げて矢印キー)。詳細画面の「所属リスト」からも移動できる
- カード右上の `✕`(カードに重ねると表示)か、詳細画面の「このカードを削除」から、確認のうえカードを削除できる(データベースからも消える)
- カードとリストを取得する API と、カードを作成・更新・移動・削除する API

リストの作成・編集・削除・並び替え、ログインは未実装です。

## 構成

| 場所 | 内容 |
|---|---|
| [frontend/](frontend/) | 画面（React + TypeScript） |
| [backend/](backend/) | API（Java + Spring Boot） |
| [compose.yaml](compose.yaml) | 開発用のデータベース（PostgreSQL） |
| [docs/](docs/) | 要件定義書 |
| [prototype/](prototype/) | 画面の試作 |

使っている技術と版は [技術スタック](docs/06_tech_stack.md) を参照してください。

```
ブラウザ → 画面（5173 番） → API（8080 番） → PostgreSQL（5432 番）
```

初めて動かすときは、「バックエンドのセットアップ」の 1〜4、「フロントエンドのセットアップ」の順に進めます。

## バックエンドのセットアップ（macOS）

### 1. ツールの導入

```sh
brew install openjdk@25
brew install --cask docker-desktop
```

Gradle は、リポジトリに含まれる `./gradlew` が自動で取得するので、導入は不要です。

インストール後に Docker アプリを起動します。

`~/.zshrc` に次を追記し、ターミナルを開き直します。

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

### 2. データベースの起動

PostgreSQL は Docker で動かします（設定は [compose.yaml](compose.yaml)）。リポジトリ直下で実行します。

```sh
docker compose up -d --wait   # 起動（初回はデータベースも作られる）
docker compose down           # 停止（データは残る）
```

`docker compose down -v` はデータも削除するので注意してください。

Homebrew などで別の PostgreSQL が 5432 番ポートを使っている場合は、先に停止します（例: `brew services stop postgresql@18`）。

データベースの中を見るには、次を実行します。

```sh
docker compose exec db psql -U taskmanagement -d taskmanagement
```

### 3. 起動とテスト

テストと起動の前に、データベースを起動しておきます。

```sh
cd backend
./gradlew test      # テスト
./gradlew bootRun   # 起動（停止は Ctrl+C）
```

テーブルは、`entity` のクラスをもとに起動時（テスト実行時を含む）に自動で作られます。

起動後、`http://localhost:8080/actuator/health` の `status` と `components.db.status` が `UP` なら成功です。

### 4. テストデータと API の確認

アプリを一度起動してテーブルを作ってから、リポジトリ直下でテストデータを入れます。何度流しても重複しません。

```sh
docker compose exec -T db psql -U taskmanagement -d taskmanagement -v ON_ERROR_STOP=1 < backend/db/testdata.sql
```

アプリを起動した状態で、カードとリストの API を呼びます。

```sh
curl http://localhost:8080/api/cards                 # 全カード（リストの順、カードの順）
curl "http://localhost:8080/api/cards?listId=00000000-0000-0000-0000-000000000021"   # To Do のカードだけ
curl http://localhost:8080/api/cards/00000000-0000-0000-0000-0000000000a1            # 1件
curl http://localhost:8080/api/lists                 # 全リスト（並び順。アーカイブ済みは除く）
curl "http://localhost:8080/api/lists?boardId=00000000-0000-0000-0000-000000000010"  # テストボードのリストだけ
```

存在しない ID は 404、UUID の形でない ID は 400 が返ります。

カードの作成は POST で呼びます。作成したカードは、自分より低い優先度の最初のカードの上(なければ末尾)に入り、201 が返ります。`description`・`dueDate`・`priority`(`high` / `medium` / `low`)は省略できます。タイトルが空か 256 文字以上、日付や優先度の値が不正なら 400、リストがなければ 404 です。

```sh
curl -X POST http://localhost:8080/api/cards \
  -H "Content-Type: application/json" \
  -d '{"listId": "00000000-0000-0000-0000-000000000021", "title": "新しいカード", "description": "説明", "dueDate": "2027-01-31", "priority": "high"}'
```

カードの更新は PUT で呼びます。`title`・`description`・`dueDate`・`priority` をまとめて置き換えるので、省略した項目は空になります。成功は 200、入力の誤りは 400、カードがなければ 404 です。所属リストは変わりません。並び順は、優先度を変えたときだけ、作成と同じ決め方で変わります。

```sh
curl -X PUT http://localhost:8080/api/cards/00000000-0000-0000-0000-0000000000a1 \
  -H "Content-Type: application/json" \
  -d '{"title": "直したタイトル", "description": "説明", "dueDate": "2027-01-31", "priority": "high"}'
```

カードの移動は PATCH で呼びます。`listId` は移動先のリスト、`position` はそのリストで上から何番目か(1 始まり。末尾より大きければ末尾)です。移動元と移動先の番号は 1 から振り直されます。移動先がない・アーカイブ済み・別のボード、またはカードがなければ 404、`position` が 1 未満なら 400 です。

```sh
curl -X PATCH http://localhost:8080/api/cards/00000000-0000-0000-0000-0000000000a1/move \
  -H "Content-Type: application/json" \
  -d '{"listId": "00000000-0000-0000-0000-000000000022", "position": 1}'
```

カードの削除は DELETE で呼びます。データベースから行そのものを消し(物理削除)、同じリストの残りのカードの番号を 1 から詰めます。成功は 204(返す中身はありません)、カードがなければ 404 です。

```sh
curl -i -X DELETE http://localhost:8080/api/cards/00000000-0000-0000-0000-0000000000a1
```

ポートは固定です（バックエンド 8080、フロントエンド 5173、データベース 5432）。使用中の場合は別のポートにせず、使っているアプリを止めてから起動します。次のコマンドで確認できます。

```sh
lsof -nP -iTCP:8080 -sTCP:LISTEN
```

Claude Code では `/start-app` で、起動と動作確認までまとめて実行できます（手順は [SKILL.md](.claude/skills/start-app/SKILL.md)）。

## フロントエンドのセットアップ（macOS）

### 1. Node.js の準備

Node.js 24 を nvm で使います。nvm を[公式の手順](https://github.com/nvm-sh/nvm#installing-and-updating)で導入し、`~/.zshrc` に次がなければ追記して、ターミナルを開き直します。

```sh
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
```

```sh
nvm install 24
node -v   # v24 で始まれば OK
```

### 2. 起動と確認

```sh
cd frontend
npm install      # 初回と、package.json が変わったとき
npm run dev      # 起動（停止は Ctrl+C）
```

画面のデータはバックエンドから取得するので、先にデータベースとバックエンドを起動し、テストデータを入れておきます（上の「バックエンドのセットアップ」）。バックエンドと `npm run dev` は、別々のターミナルで実行します。

起動後、`http://localhost:5173` を開き、「To Do」「Doing」「Done」の列とカードが表示されれば成功です。`/api` への依頼は、Vite がバックエンド（`http://127.0.0.1:8080`）へ取り次ぎます。

```sh
npm run build    # 型チェックとビルド
npm run lint     # ESLint によるコードのチェック（警告があっても失敗）
```

ESLint の設定は [frontend/eslint.config.js](frontend/eslint.config.js) にあります。TypeScript は 6.0 系を使います。ESLint 用の typescript-eslint が 7 系にまだ対応していないためで、対応したら 7 系に戻します。

### 3. コミット前の自動チェック

リポジトリを取得したら、直下で一度だけ次を実行して、Git フックを有効にします。

```sh
git config core.hooksPath .githooks
```

`frontend/` の変更を含むコミットの直前に `npm run lint` が実行され、失敗するとコミットされません（設定は [.githooks/pre-commit](.githooks/pre-commit)）。先に `frontend/` で `npm install` を済ませておきます。調べるのはステージした内容ではなく、手元のファイルです。`git commit --no-verify` を使うとチェックは実行されません。
