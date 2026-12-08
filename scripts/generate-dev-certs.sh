#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CERT_DIR="$ROOT/certs"
mkdir -p "$CERT_DIR"
umask 077

generate_cert()
{
    local key_name="$1"
    local cert_name="$2"
    local common_name="$3"
    local san="$4"
    local key="$CERT_DIR/$key_name.key"
    local cert="$CERT_DIR/$cert_name.crt"

    if [[ -e "$key" || -e "$cert" ]]; then
        if [[ -s "$key" && -s "$cert" ]]; then
            echo "[SKIP] $cert_name certificate already exists"
            return
        fi
        echo "[ERROR] Incomplete certificate pair: $key / $cert"
        exit 1
    fi
    echo "[GENERATING] $cert_name"
    openssl req -x509 -newkey rsa:3072 -sha256 \
        -days 365 -nodes \
        -keyout "$key" \
        -out "$cert" \
        -subj "/CN=$common_name" \
        -addext "subjectAltName=$san" \
        -addext "basicConstraints=critical,CA:FALSE" \
        -addext "keyUsage=critical,digitalSignature,keyEncipherment" \
        -addext "extendedKeyUsage=serverAuth"
    chmod 600 "$key"
    chmod 644 "$cert"
}
generate_cert server server localhost "DNS:localhost,IP:127.0.0.1"
generate_cert backend backend backend "DNS:backend"
generate_cert vault vault-server vault "DNS:vault"
echo "Development certificates generated successfully."