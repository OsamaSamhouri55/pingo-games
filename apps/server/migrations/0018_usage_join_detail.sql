-- Usage detail for joins: how the phone reached the join page (qr, link or code), and how long the page was open first (ms).
-- Both are NULL for events that do not have them, and for joins from older phones.
ALTER TABLE usage_events ADD COLUMN method TEXT;
ALTER TABLE usage_events ADD COLUMN since_open_ms INTEGER;
