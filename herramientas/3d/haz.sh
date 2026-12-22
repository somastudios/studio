#!/bin/bash
# Hace un set completo: lo renderiza, le saca su profundidad y lo empaca para la app.
#   ./haz.sh cocina [barra …]
# BLENDER es un Python con bpy y pillow; SOMA_3D, dónde van quedando los cuadros.
cd "$(dirname "$0")" || exit 1
PY=${BLENDER:-python3}
export SOMA_3D=${SOMA_3D:-/tmp/soma-3d}
for s in "$@"; do
  nice -n 8 "$PY" "$s.py" 2>&1 | grep -E --line-buffered '^\[|Error|error' || exit 1
  nice -n 8 "$PY" "$s.py" --profundidad 2>&1 | grep -E 'Error|error'
  "$PY" empaca.py "$s"
done
