CREATE TABLE rooms (
    scope TEXT PRIMARY KEY NOT NULL,
    room TEXT NOT NULL UNIQUE,
    expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE devices (
    room TEXT NOT NULL REFERENCES rooms(room) ON DELETE CASCADE,
    role INTEGER NOT NULL CHECK (role IN (0,1)),
    device TEXT NOT NULL,
    pub TEXT NOT NULL,
    confirmed INTEGER NOT NULL DEFAULT 0,
    seen INTEGER NOT NULL,
    PRIMARY KEY (room, role),
    UNIQUE (room, device),
    UNIQUE (room, pub)
);
--> statement-breakpoint
CREATE TABLE records (
    version INTEGER PRIMARY KEY AUTOINCREMENT,
    room TEXT NOT NULL REFERENCES rooms(room) ON DELETE CASCADE,
    name TEXT NOT NULL,
    inline_data TEXT,
    object_key TEXT UNIQUE,
    bytes INTEGER NOT NULL,
    UNIQUE (room, name),
    CHECK ((inline_data IS NULL) <> (object_key IS NULL))
);
--> statement-breakpoint
CREATE INDEX records_cursor ON records (room,version);
--> statement-breakpoint
CREATE TABLE cleanup (
    object_key TEXT PRIMARY KEY NOT NULL,
    due INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX cleanup_due ON cleanup (due);
