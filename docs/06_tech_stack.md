# 6. 技術スタック

> [要件定義書トップへ戻る](requirements.md)

## 6-1. 採用技術

| 分類 | 採用技術 |
|---|---|
| フロントエンド | React + TypeScript（Vite、dnd-kit） |
| バックエンド | Java 25 + Spring Boot 4.2（Gradle、Spring Data JPA） |
| データベース | PostgreSQL 18（開発環境は Docker） |
| バージョン管理 | Git + GitHub |

上記以外の技術は、必要になった段階で決めます。

## 6-2. 使用バージョン

2026-12-25 時点の版です(dnd-kit は 2026-12-27)。版を上げたときは、この表も直します。

### フロントエンド

| 技術 | バージョン | 用途 |
|---|---|---|
| Node.js | 24.19.0（24 系） | 開発用の実行環境 |
| npm | 11.17.0 | パッケージ管理 |
| React / React DOM | 19.3.1 | 画面の作成 |
| TypeScript | 6.0.3 | 型チェック |
| @dnd-kit/core | 6.3.1 | ドラッグ＆ドロップ |
| @dnd-kit/sortable | 10.0.0 | 並び替え |
| @dnd-kit/utilities | 3.2.2 | dnd-kit の補助 |
| Vite | 8.4.6 | 開発用サーバー、ビルド |
| @vitejs/plugin-react | 6.4.0 | Vite で React を使う |
| ESLint | 10.17.0 | コードのチェック |
| typescript-eslint | 8.77.0 | ESLint で TypeScript を調べる |

TypeScript は最新の 7 系ではなく 6.0 系を使います。typescript-eslint が 7 系にまだ対応していないためで、対応したら 7 系に戻します。

正確な版は [frontend/package-lock.json](../frontend/package-lock.json) に記録されています。

### バックエンド

| 技術 | バージョン | 用途 |
|---|---|---|
| Java（OpenJDK） | 25 | 開発言語 |
| Spring Boot | 4.2.1 | アプリの土台 |
| Spring Framework | 7.1.1 | Spring Boot の中核 |
| Spring Data JPA | 4.2.1 | DB の操作 |
| Hibernate ORM | 7.4.18 | entity とテーブルの対応づけ |
| Gradle | 9.9.4 | ビルド、テスト |
| PostgreSQL JDBC ドライバー | 42.7.15 | DB への接続 |

Spring Boot の版は [backend/build.gradle.kts](../backend/build.gradle.kts)、Gradle の版は [gradle-wrapper.properties](../backend/gradle/wrapper/gradle-wrapper.properties) で指定しています。Spring のライブラリなどの版は Spring Boot が決めます。

### データベース

| 技術 | バージョン |
|---|---|
| PostgreSQL | 18（確認した版は 18.7） |

## 6-3. 選定方針

現在は TypeScript で言語を統一する構成（React / Next.js）が一般的です。フロントエンドと同じ言語で開発できるためです。  
本プロジェクトでは学習を目的として、バックエンドに Java + Spring Boot を採用します。AI を前提にしない現場や、最低限の技術知識が問われる場面で、Java と Spring Boot の経験が通りやすいと考えています。
