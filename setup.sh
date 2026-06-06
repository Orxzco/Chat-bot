#!/bin/bash

# Exit immediately if a command exits with a non-zero status
set -e

echo "=== Iniciando configuración del entorno de Node.js local ==="

# Check OS and Architecture
OS=$(uname -s)
ARCH=$(uname -m)

echo "Sistema Detectado: $OS ($ARCH)"

if [ "$OS" != "Darwin" ] || [ "$ARCH" != "arm64" ]; then
    echo "⚠️ Advertencia: Este script está diseñado para macOS Apple Silicon (arm64)."
    echo "Si estás usando otro sistema, es posible que el enlace de Node.js no sea el correcto."
fi

# Define paths
BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NODE_ENV_DIR="$BACKEND_DIR/node-env"
NODE_VERSION="v20.12.2"
NODE_TAR_NAME="node-$NODE_VERSION-darwin-arm64.tar.gz"
NODE_URL="https://nodejs.org/dist/$NODE_VERSION/$NODE_TAR_NAME"

cd "$BACKEND_DIR"

# Check if Node is already installed locally
if [ -f "$NODE_ENV_DIR/bin/node" ]; then
    echo "✅ Node.js local ya se encuentra instalado en: $NODE_ENV_DIR"
else
    echo "📥 Descargando Node.js $NODE_VERSION de nodejs.org..."
    curl -L "$NODE_URL" -o "$NODE_TAR_NAME"
    
    echo "📦 Creando directorio y extrayendo Node.js..."
    mkdir -p "$NODE_ENV_DIR"
    tar -xzf "$NODE_TAR_NAME" --strip-components=1 -C "$NODE_ENV_DIR"
    
    echo "🧹 Limpiando archivos temporales..."
    rm "$NODE_TAR_NAME"
    
    echo "✅ Descarga y extracción completadas con éxito."
fi

# Verify installation
LOCAL_NODE="$NODE_ENV_DIR/bin/node"
LOCAL_NPM="$NODE_ENV_DIR/bin/npm"

if [ -f "$LOCAL_NODE" ]; then
    NODE_VER=$("$LOCAL_NODE" -v)
    echo "✅ Node.js local verificado: $NODE_VER"
else
    echo "❌ Error: No se pudo verificar la instalación local de Node.js."
    exit 1
fi

# Install NPM dependencies
echo "📦 Instalando dependencias de Node.js..."
PATH="$NODE_ENV_DIR/bin:$PATH" "$LOCAL_NPM" install

echo ""
echo "====================================================="
echo "🎉 ¡Configuración completada con éxito!"
echo "Para iniciar el bot de WhatsApp, ejecuta el script:"
echo "   ./run.sh"
echo "====================================================="
