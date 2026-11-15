#!/usr/bin/env bash
set -euo pipefail

# SGC MinIO S3 Storage Backup Script (Dokploy / Production)
# Schedule: Weekly
# Method: mc mirror

BACKUP_DIR="${BACKUP_DIR:-/backups/minio}"
MINIO_ENDPOINT="${S3_ENDPOINT:-http://minio:9000}"
MINIO_ACCESS_KEY="${S3_ACCESS_KEY:-sgc-admin}"
MINIO_SECRET_KEY="${S3_SECRET_KEY:-super-secret-password}"
BUCKET_NAME="${S3_BUCKET:-sgc-local}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
TARGET_DIR="${BACKUP_DIR}/${BUCKET_NAME}_${TIMESTAMP}"

echo "=========================================="
echo " Starting MinIO Bucket Backup: ${TIMESTAMP}"
echo " Source: ${MINIO_ENDPOINT}/${BUCKET_NAME}"
echo " Destination: ${TARGET_DIR}"
echo "=========================================="

mkdir -p "${TARGET_DIR}"

# Check if mc (MinIO Client) is available or execute via docker
if command -v mc &> /dev/null; then
  mc alias set sgc-source "${MINIO_ENDPOINT}" "${MINIO_ACCESS_KEY}" "${MINIO_SECRET_KEY}" --api S3v4
  mc mirror --overwrite sgc-source/"${BUCKET_NAME}" "${TARGET_DIR}"
else
  echo "MinIO Client (mc) not found in PATH, running via docker container..."
  docker run --rm --network host \
    -v "${BACKUP_DIR}:/backups" \
    minio/mc:latest \
    sh -c "mc alias set sgc-source '${MINIO_ENDPOINT}' '${MINIO_ACCESS_KEY}' '${MINIO_SECRET_KEY}' --api S3v4 && mc mirror --overwrite sgc-source/'${BUCKET_NAME}' /backups/'${BUCKET_NAME}_${TIMESTAMP}'"
fi

echo " MinIO backup completed successfully: ${TARGET_DIR}"
