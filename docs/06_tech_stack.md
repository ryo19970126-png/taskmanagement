# 6. 技術スタック

> [要件定義書トップへ戻る](requirements.md)

| レイヤー | 技術候補 | 選定理由 |
|---|---|---|
| フロントエンド | React + TypeScript | コンポーネント設計に適しており DnD ライブラリが豊富 |
| スタイリング | Tailwind CSS | ユーティリティファーストで素早く UI を構築できる |
| バックエンド | Ruby on Rails / Node.js (Express) | REST API を提供 |
| データベース | PostgreSQL | リレーショナルデータに適し本番環境で実績多数 |
| 認証 | JWT / セッション認証 | ステートレスな API 認証に適している |
| インフラ | Render / Railway / Heroku | 個人・学習用途に手軽でコスト低 |
| バージョン管理 | Git + GitHub | コードレビュー・CI/CD 連携が容易 |
