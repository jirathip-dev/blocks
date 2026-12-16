#!/bin/sh
set -eu
want=$1
name=$(sed -n 's/^  "name": "\(.*\)",$/\1/p' package.json)
if [ "$(npm view "$name@$want" version 2>/dev/null || true)" = "$want" ]; then
  echo "publish: $name@$want is on npm already"
else
  npm publish --access public
fi
