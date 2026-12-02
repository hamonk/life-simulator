#!/usr/bin/env bash
# Regenerates every character GLB into public/models/people/. Needs Blender + MPFB (see NOTES.md).
set -euo pipefail
cd "$(dirname "$0")"
BLENDER=${BLENDER:-~/tools/blender-4.2.3-linux-x64/blender}
OUT=$(realpath -m ../../public/models/people)
GLTF=${GLTF:-npx -y @gltf-transform/cli}
mkdir -p "$OUT" build
python3 cast_specs.py
for spec in specs/${1:-*}.json; do
  id=$(basename "$spec" .json)
  rm -f "build/$id.glb"
  "$BLENDER" -b -P gen_char.py -- "$spec" "build/$id.glb" 2>&1 | grep -E "EXPORTED|Error|Traceback" || true
  [ -s "build/$id.glb" ] || { echo "Blender export failed for $id" >&2; exit 1; }
  $GLTF optimize "$PWD/build/$id.glb" "$OUT/$id.glb" --texture-compress webp --texture-size 512 --compress meshopt >/dev/null
done
ls -la "$OUT"
