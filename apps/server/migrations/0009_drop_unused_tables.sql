-- Drops the tables from migration 0001 that no code uses (ARCH-010, ADR 0001). The question and word banks live in code,
-- so these were never written. Their remote row counts were zero (features held three seeded flags nothing read).
DROP TABLE IF EXISTS packs;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS lists;
DROP TABLE IF EXISTS locations;
DROP TABLE IF EXISTS presets;
DROP TABLE IF EXISTS custom_games;
DROP TABLE IF EXISTS game_history;
DROP TABLE IF EXISTS admin_attempts;
DROP TABLE IF EXISTS features;
