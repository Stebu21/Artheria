#!/bin/sh
# fai_art.sh nomi... : costruisce e alleggerisce i personaggi di Artheria
cd "$(dirname "$0")"; printf '%s\n' "$@" | xargs -P4 -n3 python3 artheria.py 2>&1 | grep -v " ossa "; for n in "$@"; do node lod_art.mjs gioco/$n.bin; done
