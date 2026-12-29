CREATE TABLE contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  sender TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  client_tag TEXT NOT NULL,
  delivery TEXT NOT NULL DEFAULT 'inbox'
);
--> statement-breakpoint
CREATE INDEX contact_time ON contact_messages(created_at);
