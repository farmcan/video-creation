#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tooling="${GARDEN_MODULES:-$PWD/../xianyu/.local/three-d-tooling/node_modules}"
NODE_PATH="$tooling" "$tooling/esbuild/bin/esbuild" site/garden/scene.js --bundle --minify --supported:template-literal=false --legal-comments=none --banner:js="/*! Three.js r180, MIT. See three-LICENSE.txt */" --outfile=site/garden/scene.min.js
