#!/usr/bin/env bash
set -euo pipefail

# SGC PostgreSQL Automated Backup Script (Dokploy / Production)
# Retention: 30 days
# Schedule: Daily 03:00 UTC

BACKUP_DIR="${BACKUP_DIR:-/backups/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"
DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${POSTGRES_USER:-postgres}"
DB_NAME="${POSTGRES_DB:-sgc}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/sgc_${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "=========================================="
echo " Starting SGC Database Backup: ${TIMESTAMP}"
echo " Host: ${DB_HOST}:${DB_PORT} | Database: ${DB_NAME}"
echo "=========================================="

mkdir -p "${BACKUP_DIR}"

# Execute dump with compression
export PGPASSWORD="${POSTGRES_PASSWORD:-postgres}"
pg_dump -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists --no-owner --no-privileges | gzip -9 > "${BACKUP_FILE}"

FILESIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
echo " Backup completed successfully: ${BACKUP_FILE} (${FILESIZE})"

# Enforce 30-day retention policy
echo " Enforcing retention policy: deleting backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -type f -name "sgc_${DB_NAME}_*.sql.gz" -mtime +"${RETENTION_DAYS}" -exec rm -f {} \; -print
echo " Retention cleanup finished."
