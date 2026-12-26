#!/usr/bin/env bash
# Build and deploy static site to grouper.samsunclub.com.tr.
# Web server only accepts the bastion's key, so the bastion runs its own ssh
# to the target (nested remote shell) instead of using ProxyJump.
# Usage: npm run deploy [-- --dry-run] [-- --force]
set -euo pipefail

BASTION="kingOf0@213.14.147.154"
BASTION_PORT=15222
TARGET="kingOf0@45.131.3.101"
REMOTE_DIR="/var/www/grouper.samsunclub.com.tr/"
URL="https://grouper.samsunclub.com.tr"
OPTS="-o ConnectTimeout=10 -o BatchMode=yes"
# rsync appends "<host> <command>"; bastion receives "ssh <opts> <target> <command>".
SSH="ssh $OPTS -p $BASTION_PORT $BASTION ssh $OPTS"

DRY=""
FORCE=0
for a in "$@"; do
  case $a in
    -n|--dry-run) DRY="-n" ;;
    -f|--force)   FORCE=1 ;;
    *) echo "Unknown arg: $a" >&2; exit 2 ;;
  esac
done

cd "$(dirname "$0")/.."

if [[ $FORCE -eq 0 && -n "$(git status --porcelain)" ]]; then
  echo "Working tree dirty. Commit or use --force." >&2
  exit 1
fi

echo "==> Checking remote access"
# Single command only: the bastion's shell would split "a && b" and run b itself.
if ! $SSH "$TARGET" "test -w '$REMOTE_DIR'"; then
  echo "Cannot reach or write $REMOTE_DIR on $TARGET" >&2
  [[ -n $DRY ]] || exit 1
  echo "(continuing because --dry-run)" >&2
fi

echo "==> Building"
npm run build

echo "==> Syncing dist/ -> $TARGET:$REMOTE_DIR ${DRY:+(dry run)}"
rsync -az --delete --delay-updates $DRY --info=stats1 \
  -e "$SSH" dist/ "$TARGET:$REMOTE_DIR"

if [[ -z $DRY ]]; then
  echo "==> Verifying $URL"
  curl -fsSI "$URL" | head -1
fi
