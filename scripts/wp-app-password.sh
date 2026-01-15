#!/usr/bin/env bash
set -euo pipefail

ADMIN_USER=${WP_ADMIN_USER:-admin}
APP_NAME=${WP_APP_NAME:-importer}

if ! docker compose run --rm wpcli core is-installed --allow-root >/dev/null 2>&1; then
  echo "WordPress is not installed. Run npm run wp:up first."
  exit 1
fi

echo "Creating application password for ${ADMIN_USER}..."
OUTPUT=$(docker compose run --rm wpcli user application-password create "$ADMIN_USER" "$APP_NAME" --porcelain --allow-root)

echo "WP_USER=${ADMIN_USER}"
echo "WP_APP_PASSWORD=${OUTPUT}"
