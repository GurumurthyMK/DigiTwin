#!/bin/sh
# Nightly Postgres backup: pg_dump into timestamped files, keep 14 days.
# Usage: DATABASE_URL=... ./scripts/backup.sh [/backup/dir]
# Cron example: 0 3 * * * cd /srv/digitwin && ./scripts/backup.sh /var/backups/digitwin
set -eu

DEST="${1:-./backups}"
mkdir -p "$DEST"
STAMP="$(date +%Y%m%d-%H%M%S)"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is required" >&2
  exit 1
fi

# Convert SQLAlchemy URL to pg_dump-compatible parts when needed.
# pg_dump cannot parse SQLAlchemy driver suffixes (+psycopg): strip them.
URL="$(printf '%s' "$DATABASE_URL" | sed 's#^postgresql+[^:]*://#postgresql://#')"
FILE="$DEST/digitwin-$STAMP.dump"
echo "Backing up to $FILE ..."
pg_dump "$URL" --format=custom --file="$FILE"

# Retention: keep the newest 14 dumps.
ls -t "$DEST"/digitwin-*.dump 2>/dev/null | tail -n +15 | xargs -r rm --
echo "Done. Newest dumps:"
ls -t "$DEST"/digitwin-*.dump 2>/dev/null | head -3
