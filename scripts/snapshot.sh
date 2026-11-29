#!/usr/bin/env bash
# Usage: ./scripts/snapshot.sh "why"   -> commits everything and tags it so you can roll back.
set -e
[ -d .git ] || git init -q
git add -A
git commit -q -m "snapshot: ${1:-manual}" || echo "Nothing new to commit."
TAG="snapshot-$(date +%Y%m%d-%H%M%S)"
git tag "$TAG"
echo "Saved restore point: $TAG"
echo "Roll back files with: git checkout $TAG -- ."
