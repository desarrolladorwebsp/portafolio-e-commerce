#!/bin/zsh
set -eu
cd "${0:A:h}"
if ! command -v npm >/dev/null && [[ -f "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
if ! command -v npm >/dev/null; then
  echo "Para iniciar VYRA se necesita Node.js con npm."
  exit 1
fi
# La copia de ejecución evita las limitaciones de enlaces simbólicos de exFAT.
work="${TMPDIR:?}/cl.smartpro.vyra-demo"
mkdir -p "$work"
rsync -rt --exclude='._*' --exclude='.DS_Store' app public package.json package-lock.json tsconfig.json next.config.mjs postcss.config.mjs "$work/"
cd "$work"
if [[ ! -e node_modules/.bin/next ]] || ! cmp -s package-lock.json .installed-lock; then
  npm ci --no-audit --no-fund
  cp package-lock.json .installed-lock
fi
exec npm run dev -- -H 127.0.0.1 -p "${PORT:-3186}"
