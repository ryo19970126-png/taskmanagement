-- 開発用のテストデータ。何度流しても重複しない（ID を固定し、既にあれば入れない）
-- 先に一度アプリを起動して、テーブルを作っておくこと
-- 使い方（リポジトリ直下で）:
--   docker compose exec -T db psql -U taskmanagement -d taskmanagement -v ON_ERROR_STOP=1 < backend/db/testdata.sql

BEGIN;

INSERT INTO users (id, name, email, created_at, updated_at) VALUES
  ('00000000-0000-0000-0000-000000000001', 'テストユーザー', 'testdata@example.com', now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO boards (id, title, background_color, owner_id, is_archived, created_at, updated_at) VALUES
  ('00000000-0000-0000-0000-000000000010', 'テストボード', '#0079BF', '00000000-0000-0000-0000-000000000001', false, now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO board_members (board_id, user_id, role, joined_at) VALUES
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'owner', now())
ON CONFLICT DO NOTHING;

INSERT INTO lists (id, board_id, title, position, is_archived, created_at, updated_at) VALUES
  ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000010', 'To Do', 1, false, now(), now()),
  ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000010', 'Doing', 2, false, now(), now()),
  ('00000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000010', 'Done',  3, false, now(), now())
ON CONFLICT DO NOTHING;

INSERT INTO cards (id, list_id, title, description, due_date, position, priority, created_at, updated_at) VALUES
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000021', '要件を整理する', '機能要件と画面を読み直す', '2026-12-31', 1, 'high',   now(), now()),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000021', '画面を設計する', NULL,                     '2027-01-15', 2, 'medium', now(), now()),
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000021', 'メモを書く',     NULL,                     NULL,         3, NULL,     now(), now()),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-000000000022', 'API を作る',     'カードの READ API を実装する', '2026-12-25', 1, 'high',   now(), now()),
  ('00000000-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-000000000023', '環境を整える',   'Docker と PostgreSQL を用意する', '2026-12-18', 1, 'low',    now(), now())
ON CONFLICT DO NOTHING;

COMMIT;
