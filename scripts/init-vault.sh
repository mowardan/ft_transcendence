#!/usr/bin/env bash
  
set -euo pipefail
umask 077

mkdir -p runtime-secrets
chmod 700 runtime-secrets
mkdir -p vault/policies
init_file="runtime-secrets/vault-init.json"
initialized=""
sealed=""

check_vault_status()
{
    local status_json=""
    local status_fields=""

    for attempt in {1..30}; do
        status_json="$(docker compose exec -T vault sh -c \
            'VAULT_ADDR=https://127.0.0.1:8200 VAULT_SKIP_VERIFY=true vault status -format=json' \
            2>/dev/null || true
        )"

        if [[ -n "$status_json" ]]; then
            break
        fi

        sleep 1
    done

    if [[ -z "$status_json" ]]; then
        echo "vault status is unavailable." >&2
        exit 1
    fi

    status_fields="$(python3 -c '
import json, sys

status = json.load(sys.stdin)

print(
    str(status["initialized"]).lower(),
    str(status["sealed"]).lower()
)
' <<< "$status_json")"

    read -r initialized sealed <<< "$status_fields"
}

check_vault_status

if [[ "$initialized" == "false" ]]; then

    echo "initializing Vault..."

    if [[ -e "$init_file" ]]; then
        echo "the file $init_file already exists" >&2
        exit 1
    fi
    temp_file="$(mktemp runtime-secrets/vault-init.XXXXXX)"

    if docker compose exec -T vault sh -c \
        'VAULT_ADDR=https://127.0.0.1:8200 VAULT_SKIP_VERIFY=true vault operator init -key-shares=5 -key-threshold=3 -format=json' \
        > "$temp_file"; then

        chmod 600 "$temp_file"
        mv -- "$temp_file" "$init_file"

        echo "vault initialized"

    else
        rm -f -- "$temp_file"
        echo "vault initialization failed" >&2
        exit 1
    fi
fi

check_vault_status

if [[ "$initialized" != "true" ]]; then
    echo "vault is not initialized" >&2
    exit 1
fi
if [[ "$sealed" == "true" ]]; then

    echo "unsealing Vault..."
    if [[ ! -s "$init_file" ]]; then
        echo "unseal keys are unavailable" >&2
        exit 1
    fi

    three_shares="$(python3 -c '
import json

with open("runtime-secrets/vault-init.json", "r", encoding="utf-8") as file:
    shares_json = json.load(file)
    shares = shares_json["unseal_keys_b64"]

    if len(shares) < 3:
        raise SystemExit("Not enough unseal shares")

    print(" ".join(shares[:3]))
')"

    read -r share1 share2 share3 <<< "$three_shares"

    for share in "$share1" "$share2" "$share3"; do

        docker compose exec -T \
            -e VAULT_ADDR=https://127.0.0.1:8200 \
            -e VAULT_SKIP_VERIFY=true \
            vault vault operator unseal "$share"

    done

    check_vault_status

    if [[ "$sealed" != "false" ]]; then
        echo "vault is still sealed" >&2
        exit 1
    fi

    echo "vault is unsealed"
fi

if [[ ! -s "$init_file" ]]; then
    echo "vault is initialized, but $init_file is missing" >&2
    exit 1
fi

chmod 600 "$init_file"

root_token="$(python3 -c '
import json

with open("runtime-secrets/vault-init.json", "r", encoding="utf-8") as file:
    init_data = json.load(file)
    print(init_data["root_token"])
')"

if [[ -z "$root_token" ]]; then
    echo "Root token is empty." >&2
    exit 1
fi

vault_cli()
{
    docker compose exec -T \
        -e VAULT_ADDR=https://127.0.0.1:8200 \
        -e VAULT_SKIP_VERIFY=true \
        -e "VAULT_TOKEN=$root_token" \
        vault vault "$@"
}

auth_methods="$(vault_cli auth list -format=json)"

if ! python3 -c '
import json, sys

mounts = json.load(sys.stdin)

sys.exit(0 if "approle/" in mounts else 1)
' <<< "$auth_methods"; then

    echo "enabling AppRole authentication..."
    vault_cli auth enable approle

else
    echo "AppRole authentication is already enabled."
fi

secrets="$(vault_cli secrets list -format=json)"

kv_state="$(python3 -c '
import json, sys

mounts = json.load(sys.stdin)
mount = mounts.get("secret/")

if mount is None:
    print("missing")
elif mount.get("type") != "kv":
    print("wrong-type")
elif str(mount.get("options", {}).get("version", "1")) != "2":
    print("wrong-version")
else:
    print("ok")
' <<< "$secrets")"

case "$kv_state" in

    ok)
        echo "KV v2 is already enabled at secret/."
        ;;

    missing)
        echo "enabling kv v2 at secret/..."
        vault_cli secrets enable -path=secret kv-v2
        ;;

    wrong-type)
        echo "secret/ is occupied by a different secrets engine" >&2
        exit 1
        ;;

    wrong-version)
        echo "secret/ is not kv v2" >&2
        exit 1
        ;;

esac

policy_file="vault/policies/backend.hcl"

if [[ ! -s "$policy_file" ]]; then
    echo "backend policy file is missing or empty" >&2
    exit 1
fi

vault_cli policy write backend - < "$policy_file"

echo "backend policy configured."

backendRoleIdPath="runtime-secrets/backend-role-id"
backendSecretPath="runtime-secrets/backend-secret-id"


work_dir="$(mktemp -d runtime-secrets/.vault-setup.XXXXXX)"

trap 'rm -rf -- "$work_dir"' EXIT

vault_cli write auth/approle/role/backend \
    token_policies=backend \
    token_ttl=1h \
    token_type=batch \
    secret_id_ttl=8760h \
    secret_id_num_uses=0 \
    bind_secret_id=true


tmp_role_id="$work_dir/backend-role-id"

vault_cli read -field=role_id \
    auth/approle/role/backend/role-id > "$tmp_role_id"

if [[ ! -s "$tmp_role_id" ]]; then
    echo "vault returned an empty role id" >&2
    exit 1
fi


if [[ ! -s "$backendRoleIdPath" || ! -s "$backendSecretPath" ]] \
    || ! cmp -s "$tmp_role_id" "$backendRoleIdPath"; then

    tmp_secret_id="$work_dir/backend-secret-id"
    vault_cli write -field=secret_id -f \
        auth/approle/role/backend/secret-id > "$tmp_secret_id"
    if [[ ! -s "$tmp_secret_id" ]]; then
        echo "vault returned an empty decret id" >&2
        exit 1
    fi

    chmod 600 "$tmp_secret_id"
    mv -- "$tmp_secret_id" "$backendSecretPath"
fi

chmod 600 "$tmp_role_id"
mv -- "$tmp_role_id" "$backendRoleIdPath"

chmod 600 "$backendRoleIdPath" "$backendSecretPath"


required_secrets=(
    database
    google-oauth
    jwt
    mfa
    password-reset
    smtp
)

seed_file="runtime-secrets/vault-seed.env"

if [[ ! -s "$seed_file" ]]; then
    echo "runtime-secrets/vault-seed.env is missing or empty" >&2
    exit 1
fi

source "$seed_file"

for name in "${required_secrets[@]}"; do


    if vault_cli kv get "secret/backend/$name" >/dev/null 2>&1; then
        continue
    fi
case "$name" in

    database)
        if [[ -z "${POSTGRES_PASSWORD:-}" ]]; then
            echo "POSTGRES_PASSWORD is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/database \
            POSTGRES_PASSWORD="$POSTGRES_PASSWORD"
        ;;

    google-oauth)
        if [[ -z "${GOOGLE_CLIENT_SECRET:-}" ]]; then
            echo "GOOGLE_CLIENT_SECRET is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/google-oauth \
            client_secret="$GOOGLE_CLIENT_SECRET"
        ;;

    jwt)
        if [[ -z "${JWT_SECRET_KEY:-}" ]]; then
            echo "JWT_SECRET_KEY is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/jwt \
            JWT_SECRET_KEY="$JWT_SECRET_KEY"
        ;;

    mfa)
        if [[ -z "${TOTP_ENCRYPTION_KEY:-}" ]]; then
            echo "TOTP_ENCRYPTION_KEY is missing" >&2
            exit 1
        fi

        if [[ -z "${MFA_CHALLENGE_SECRET:-}" ]]; then
            echo "MFA_CHALLENGE_SECRET is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/mfa \
            TOTP_ENCRYPTION_KEY="$TOTP_ENCRYPTION_KEY" \
            MFA_CHALLENGE_SECRET="$MFA_CHALLENGE_SECRET"
        ;;

    password-reset)
        if [[ -z "${PASSWORD_RESET_KEY:-}" ]]; then
            echo "PASSWORD_RESET_KEY is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/password-reset \
            PASSWORD_RESET_KEY="$PASSWORD_RESET_KEY"
        ;;

    smtp)
        if [[ -z "${SMTP_APP_PASSWORD:-}" ]]; then
            echo "SMTP_APP_PASSWORD is missing" >&2
            exit 1
        fi

        vault_cli kv put secret/backend/smtp \
            SMTP_APP_PASSWORD="$SMTP_APP_PASSWORD"
        ;;

    *)
        echo "Unknown secret: $name" >&2
        exit 1
        ;;

esac
done
echo "vault provisioning completed"
