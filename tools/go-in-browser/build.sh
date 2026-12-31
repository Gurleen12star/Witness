#!/usr/bin/env bash
# Builds apps/web/public/engines/go.wasm.gz: Yaegi, a Go interpreter (Apache 2.0), with the parts of
# the standard library that a student's program may use, and a small harness round it. Only needed
# after a change in this folder. Needs Go 1.24 or later.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
git clone -q --depth 1 --branch "${YAEGI:-v0.16.1}" https://github.com/traefik/yaegi "$work/yaegi"
mkdir -p "$work/go/std"
cp "$here"/*.go "$work/go/"
packages="bufio bytes context crypto crypto_hmac crypto_md5 crypto_rand crypto_sha1 crypto_sha256
  crypto_subtle encoding encoding_base64 encoding_binary encoding_csv encoding_hex encoding_json
  errors fmt hash html io io_fs log log_slog maps math math_bits math_rand net_http
  net_http_httptest net_url os path path_filepath reflect regexp runtime slices sort strconv
  strings sync sync_atomic text_template time unicode unicode_utf8 cmp container_heap
  container_list"
for name in $packages; do cp "$work/yaegi/stdlib/go1_22_$name.go" "$work/go/std/"; done
cp "$work/yaegi/stdlib/restricted.go" "$work/go/std/"
sed -i 's/^package stdlib/package std/; s/^\/\/go:build.*//; s/^\/\/ +build.*//' "$work"/go/std/*.go
cat > "$work/go/std/std.go" <<'GO'
// Package std is the part of Go's standard library that a student's program can use.
package std

import "reflect"

// Symbols holds the packages.
var Symbols = map[string]map[string]reflect.Value{}
GO
cat > "$work/go/go.mod" <<'GO'
module witness/gorun

go 1.24

require github.com/traefik/yaegi v0.16.1

replace github.com/traefik/yaegi => ../yaegi
GO
cd "$work/go"
GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" -o go.wasm .
gzip -9 -n -c go.wasm > "$here/../../apps/web/public/engines/go.wasm.gz"
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" "$here/../../apps/web/src/features/backends/vendor/"
ls -la "$here/../../apps/web/public/engines/go.wasm.gz"
