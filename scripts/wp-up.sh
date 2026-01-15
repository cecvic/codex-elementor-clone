#!/usr/bin/env bash
set -euo pipefail

docker compose up -d

echo "Waiting for WordPress to be ready..."
for i in {1..30}; do
  if docker compose run --rm wpcli db check >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

if ! docker compose run --rm wpcli db check >/dev/null 2>&1; then
  echo "WordPress database is not ready yet. Try again in a few moments."
  exit 1
fi

ADMIN_USER=${WP_ADMIN_USER:-admin}
ADMIN_PASSWORD=${WP_ADMIN_PASSWORD:-admin123!}
ADMIN_EMAIL=${WP_ADMIN_EMAIL:-admin@example.com}
SITE_URL=${WP_SITE_URL:-http://localhost:8080}
SITE_TITLE=${WP_SITE_TITLE:-Local Elementor}

if ! docker compose run --rm wpcli core is-installed >/dev/null 2>&1; then
  echo "Installing WordPress..."
  docker compose run --rm wpcli core install \
    --url="$SITE_URL" \
    --title="$SITE_TITLE" \
    --admin_user="$ADMIN_USER" \
    --admin_password="$ADMIN_PASSWORD" \
    --admin_email="$ADMIN_EMAIL"
fi

echo "Installing Elementor plugin..."
docker compose run --rm wpcli plugin install elementor --activate

echo "WordPress ready: $SITE_URL/wp-admin"
