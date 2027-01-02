# 5. データモデル

> [要件定義書トップへ戻る](requirements.md)

## 5-1. テーブル定義

### users（ユーザー）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| id | UUID | PK | |
| name | string | NOT NULL | 表示名 |
| email | string | NOT NULL, UNIQUE | |
| password_digest | string | | bcrypt ハッシュ。ログイン実装までは NULL |
| avatar_url | string | | nullable |
| created_at | datetime | NOT NULL | |
| updated_at | datetime | NOT NULL | |

ログインを実装するまでは固定の1ユーザーを初期データとして登録し、`owner_id` などはそのユーザーを指す。テーブル構成は、後からログイン・招待を追加できるようにそのままにする。

### boards（ボード）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| id | UUID | PK | |
| title | string | NOT NULL | |
| background_color | string | NOT NULL | デフォルト `#0079BF` |
| owner_id | UUID | FK → users, NOT NULL | |
| is_archived | boolean | NOT NULL | デフォルト false。アーカイブ（将来実装）用 |
| created_at | datetime | NOT NULL | |
| updated_at | datetime | NOT NULL | |

### lists（リスト）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| id | UUID | PK | |
| board_id | UUID | FK → boards, NOT NULL | |
| title | string | NOT NULL | |
| position | integer | NOT NULL | 並び順（昇順） |
| is_archived | boolean | NOT NULL | デフォルト false。アーカイブ（将来実装）用 |
| created_at | datetime | NOT NULL | |
| updated_at | datetime | NOT NULL | |

### cards（カード）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| id | UUID | PK | |
| list_id | UUID | FK → lists, NOT NULL | |
| assigned_user_id | UUID | FK → users | nullable |
| title | string | NOT NULL | |
| description | text | | nullable |
| due_date | date | | nullable |
| position | integer | NOT NULL | 並び順（昇順） |
| priority | enum | | nullable。`high` / `medium` / `low` |
| created_at | datetime | NOT NULL | |
| updated_at | datetime | NOT NULL | |

カードの削除は物理削除（行そのものを消す）にする。コメント機能を作るときは、コメントがあるカードも削除できるようにする（今のままでは `comments.card_id` の外部キーにより削除が失敗する）。

### board_members（ボードメンバー）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| board_id | UUID | FK → boards, NOT NULL | 複合 PK |
| user_id | UUID | FK → users, NOT NULL | 複合 PK |
| role | enum | NOT NULL | `owner` / `member` |
| joined_at | datetime | NOT NULL | |

### comments（コメント）

| カラム名 | 型 | 制約 | 備考 |
|---|---|---|---|
| id | UUID | PK | |
| card_id | UUID | FK → cards, NOT NULL | |
| user_id | UUID | FK → users, NOT NULL | |
| body | text | NOT NULL | |
| created_at | datetime | NOT NULL | |

## 5-2. ER 図

```
+----------------+  1:N  +------------------+  N:1  +------------------+
|     users      |-------| board_members    |-------|     boards       |
+----------------+       +------------------+       +------------------+
| id (PK)        |       | board_id (FK)    |       | id (PK)          |
| name           |       | user_id  (FK)    |       | title            |
| email          |       | role             |       | background_color |
| password_digest|       | joined_at        |       | owner_id (FK)    |
| avatar_url     |       +------------------+       | is_archived      |
| created_at     |                                   | created_at       |
| updated_at     |                                   | updated_at       |
+----------------+                                   +------------------+
   |  |                                                      | 1:N
   |  | 1:N (user_id)                               +------------------+
   |  |                                             |      lists       |
   |  +--------+                                    +------------------+
   |           |                                    | id (PK)          |
   | 1:N       |   +------------------+             | board_id (FK)    |
   | (assigned |   |    comments      |             | title            |
   |  _user_id)|   +------------------+             | position         |
   |           |   | id (PK)          |             | is_archived      |
   |           |   | card_id (FK) --+ |             | created_at       |
   |           |   | user_id (FK)   | |             | updated_at       |
   |           |   | body           | |             +------------------+
   |           |   | created_at     | |                    | 1:N
   |           |   +------------------+             +------------------+
   |           |                 N:1 |              |      cards       |
   +-----------+-------------------->|--------------+------------------+
               |                     |              | id (PK)          |
               |                     +------------->| list_id (FK)     |
               |                                    | assigned_user_id |
               +----------------------------------->| title            |
                                                    | description      |
                                                    | due_date         |
                                                    | position         |
                                                    | priority         |
                                                    | created_at       |
                                                    | updated_at       |
                                                    +------------------+
```
