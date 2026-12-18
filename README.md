# タスク管理アプリ

要件定義書は [docs/requirements.md](docs/requirements.md) を参照してください。

## バックエンドのセットアップ（macOS）

### 1. ツールの導入

```sh
brew install openjdk@25 postgresql@18
```

`~/.zshrc` に次を追記し、ターミナルを開き直します。

```sh
export JAVA_HOME="/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:/opt/homebrew/opt/postgresql@18/bin:$PATH"
```

### 2. データベースの作成

```sh
brew services start postgresql@18
createdb taskmanagement
```

今はバックエンド単体で確認するため、DB への接続は無効にしています。使い始めるときは、`backend/build.gradle.kts` のコメントアウトを戻し、`application.yml` に接続設定を追加します。

### 3. 起動とテスト

PostgreSQL が起動していなくても実行できます。

```sh
cd backend
./gradlew test      # テスト
./gradlew bootRun   # 起動（停止は Ctrl+C）
```

起動後、`http://localhost:8080/actuator/health` が `UP` を返せば成功です。
