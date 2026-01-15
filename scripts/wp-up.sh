#!/usr/bin/env bash
set -euo pipefail

docker compose up -d

echo "Waiting for database to be ready..."
for i in {1..30}; do
  if docker compose exec -T db mysqladmin ping -uroot -proot --silent >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

if ! docker compose exec -T db mysqladmin ping -uroot -proot --silent >/dev/null 2>&1; then
  echo "Database is not ready yet. Try again in a few moments."
  exit 1
fi

ADMIN_USER=${WP_ADMIN_USER:-admin}
ADMIN_PASSWORD=${WP_ADMIN_PASSWORD:-admin123!}
ADMIN_EMAIL=${WP_ADMIN_EMAIL:-admin@example.com}
SITE_URL=${WP_SITE_URL:-http://localhost:8080}
SITE_TITLE=${WP_SITE_TITLE:-Local Elementor}

if ! docker compose run --rm wpcli core is-installed --allow-root >/dev/null 2>&1; then
  echo "Installing WordPress..."
  docker compose run --rm wpcli core install \
    --url="$SITE_URL" \
    --title="$SITE_TITLE" \
    --admin_user="$ADMIN_USER" \
    --admin_password="$ADMIN_PASSWORD" \
    --admin_email="$ADMIN_EMAIL" \
    --allow-root
fi

echo "Ensuring WordPress permissions..."
docker compose exec -T wordpress bash -c "chmod -R 777 /var/www/html"

echo "Updating WordPress core to 6.6..."
docker compose run --rm wpcli core update --version=6.6 --force --allow-root

echo "Setting local environment for app passwords..."
docker compose run --rm wpcli config set WP_ENVIRONMENT_TYPE local --allow-root

echo "Installing Elementor plugin..."
docker compose run --rm wpcli plugin install elementor --activate --allow-root

echo "Ensuring uploads directory permissions..."
docker compose exec -T wordpress bash -c "mkdir -p /var/www/html/wp-content/uploads && chown -R www-data:www-data /var/www/html/wp-content/uploads"

echo "WordPress ready: $SITE_URL/wp-admin"
