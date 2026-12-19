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

## 6-2. 選定方針

現在は TypeScript で言語を統一する構成（React / Next.js）が一般的です。フロントエンドと同じ言語で開発できるためです。  
本プロジェクトでは学習を目的として、バックエンドに Java + Spring Boot を採用します。AI を前提にしない現場や、最低限の技術知識が問われる場面で、Java と Spring Boot の経験が通りやすいと考えています。
