$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $PSScriptRoot "..\.backups\$timestamp"
$storageRoot = Join-Path $backupRoot "entry-images"

New-Item -ItemType Directory -Force $storageRoot | Out-Null

Write-Host "Backing up the public database schema..."
npx supabase db dump --remote --schema public --file (Join-Path $backupRoot "schema.sql")

Write-Host "Backing up portfolio data..."
npx supabase db dump --remote --data-only --use-copy --schema public --file (Join-Path $backupRoot "data.sql")

Write-Host "Backing up portfolio images..."
npx supabase storage cp --remote --recursive "ss:///entry-images" $storageRoot

Write-Host "Backup completed: $backupRoot"
Write-Host "Copy this folder to a private off-site destination. Never commit it to Git."
