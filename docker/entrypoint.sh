#!/bin/sh
set -e

git config --global --add safe.directory /app 2>/dev/null || true

LOCK_DIR="/app/node_modules/.pnpm-install.lock"

needs_install() {
  [ ! -f "/app/node_modules/.modules.yaml" ] || \
  [ ! -x "/app/apps/api/node_modules/.bin/nest" ] || \
  [ ! -x "/app/apps/web/node_modules/.bin/next" ]
}

if needs_install; then
  # Prevent concurrent pnpm install when api and web start at the same time
  while ! mkdir "$LOCK_DIR" 2>/dev/null; do
    echo "⏳ Waiting for another container to finish installing dependencies..."
    sleep 2
  done

  trap 'rmdir "$LOCK_DIR" 2>/dev/null || true' EXIT

  if needs_install; then
    echo "📦 Installing monorepo dependencies inside Docker container..."
    pnpm install --frozen-lockfile || pnpm install
  fi

  rmdir "$LOCK_DIR" 2>/dev/null || true
  trap - EXIT
fi

exec "$@"
