# 6. 技術スタック

> [要件定義書トップへ戻る](requirements.md)

## 6-1. 採用技術

| レイヤー | 採用技術 | 選定理由 |
|---|---|---|
| バックエンド言語 | Java 21（LTS） | 現場での採用が多い |
| フレームワーク | Spring Boot 4 系（Spring Web MVC） | REST API を提供。3.5 系は OSS サポートが終了しているため 4 系を採用 |
| ビルドツール | Gradle（Groovy DSL、Wrapper 使用） | 参考資料が多い |
| DB アクセス | Spring Data JPA（Hibernate） | CRUD を簡潔に書ける |
| マイグレーション | Flyway | テーブル定義の変更を SQL で履歴管理できる |
| バリデーション | Jakarta Bean Validation | 画面設計の入力ルールをサーバー側でも検証できる |
| 認証（`Could`） | Spring Security（Cookie セッション、BCrypt、CSRF 対策を有効化） | ログイン実装時に追加する。非機能要件の bcrypt 保存と認可制御に対応 |
| データベース | PostgreSQL 18 | リレーショナルデータに適し本番環境で実績多数 |
| フロントエンド | React 19 + TypeScript + Vite | コンポーネント設計に適した SPA 構成（Next.js は対象外） |
| ルーティング | React Router | SPA の画面遷移 |
| API 通信 | TanStack Query + fetch | 取得状態とキャッシュを管理しやすい |
| フォーム | React Hook Form | 入力バリデーションを簡潔に実装できる |
| スタイリング | Tailwind CSS 4 | ユーティリティファーストで素早く UI を構築できる |
| ドラッグ＆ドロップ | dnd-kit | リスト・カードの移動と並び替え |
| テスト | JUnit + Testcontainers / Vitest + Testing Library | API は実際の PostgreSQL を使って検証できる |
| 開発環境 | Docker Compose（PostgreSQL）、Node.js 24 LTS | 開発環境の差をなくす |
| インフラ | 未定（公開時に決定。HTTPS 必須） | ローカル開発を優先する |
| バージョン管理 | Git + GitHub | コードレビュー・CI/CD 連携が容易 |

各ライブラリの細かいバージョンは、プロジェクト作成時に Spring Initializr などで最新の安定版を確認して固定します。

## 6-2. 選定方針

現在は TypeScript で言語を統一する構成（React / Next.js）が一般的です。フロントエンドと同じ言語で開発できるためです。  
本プロジェクトでは学習を目的として、バックエンドに Java + Spring Boot を採用します。AI を前提にしない現場や、最低限の技術知識が問われる場面で、Java と Spring Boot の経験が通りやすいと考えています。

## 6-3. 構成

- `frontend/`（React）と `backend/`（Spring Boot）を同じリポジトリに配置する
- 開発時は Vite の proxy で `/api` へのリクエストを Spring Boot に転送する（CORS 設定は不要）

## 6-4. 未決定事項

| 項目 | 内容 |
|---|---|
| 公開先 | 公開する段階で決定する（公開にはログインの実装が必要） |
| メール送信（`Could`） | パスワードリセット・メンバー招待で使う送信手段 |
| アイコン画像の保存先 | MVP ではローカル保存を想定 |
