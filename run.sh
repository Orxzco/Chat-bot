#!/bin/bash
BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BACKEND_DIR"

if [ ! -f "$BACKEND_DIR/node-env/bin/node" ]; then
    echo "❌ Node.js local no está instalado. Por favor ejecuta primero: ./setup.sh"
    exit 1
fi

echo "🚀 Iniciando el Bot de WhatsApp..."
./node-env/bin/node bot.js
