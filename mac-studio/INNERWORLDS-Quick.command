#!/bin/zsh
cd "$(dirname "$0")" || exit 1
exec ../../local/env/bin/python -B studio.py --quick
