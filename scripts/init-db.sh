#!/bin/bash
# Railway post-deploy script: initialize the database + create default settings
# Run this after the first deploy to set up the database schema + seed data

set -e

echo "=== Initializing database ==="
bun run db:push

echo "=== Database ready ==="
echo "=== Academy is live! ==="
