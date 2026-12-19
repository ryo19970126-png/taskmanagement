# タスク管理アプリ

要件定義書は [docs/requirements.md](docs/requirements.md) を参照してください。

## バックエンドのセットアップ（macOS）

### 1. ツールの導入

```sh
brew install openjdk@25
brew install --cask docker-desktop
```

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
