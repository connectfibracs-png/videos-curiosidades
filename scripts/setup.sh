#!/usr/bin/env bash
# Prepara o ambiente: dependências + Playwright pré-instalado do container.
set -e
cd "$(dirname "$0")/.."
npm install --silent
PW=$(node -e "console.log(require.resolve('playwright').replace(/\/index\.js$/,''))" 2>/dev/null || true)
if [ -n "$PW" ] && [ ! -e node_modules/playwright ]; then
  ln -sfn "$PW" node_modules/playwright
  ln -sfn "$(dirname "$PW")/playwright-core" node_modules/playwright-core
fi
echo "ok"
