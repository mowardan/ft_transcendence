const fs =  require("fs");


async function readId()
{
        const secretId = (await fs.promises.readFile("/run/secrets/backend-secret-id", "utf8")).trim();
        const roleId = (await fs.promises.readFile("/run/secrets/backend-role-id", "utf8")).trim();
        return {roleId , secretId};
}


async function loginToVault()
{
        const credentials = await readId();
        const options =
        {
            method : "POST",
            headers:{
                "Content-Type" : "application/json",
                "Accept": "application/json"
            },
            body : JSON.stringify({
                role_id: credentials.roleId,
                secret_id: credentials.secretId
            })
        } 
        const respond = await fetch("https://vault:8200/v1/auth/approle/login", options);
        const data = await respond.json().catch(() => null);
        if (!respond.ok) {
            const details = Array.isArray(data?.errors) && data.errors.length > 0
                ? data.errors.join('; ')
                : `HTTP ${respond.status}`;
            throw new Error(`Vault AppRole login failed: ${details}`);
        }
        const token = data?.auth?.client_token;
        if (typeof token !== "string" || token.trim().length === 0)
            throw new Error("Vault returned an invalid client token");
        return token;
}


async function getSecret(secretName)
{
    try{
        const token = await loginToVault();
        const url = `https://vault:8200/v1/secret/data/backend/${secretName}`;
        const option = {
            method : "GET",
            headers: {
                "X-Vault-Token": token,
                "Accept" : "application/json"
            },
        }
        const respond = await fetch(url, option);
        const data = await respond.json().catch(() => null);
        if (!respond.ok) {
            const details = Array.isArray(data?.errors) && data.errors.length > 0
                ? data.errors.join('; ')
                : `HTTP ${respond.status}`;
            throw new Error(`Vault secret read failed: ${details}`);
        }
        const secret = data?.data?.data;
        if (!secret || typeof secret !== "object" || Array.isArray(secret))
            throw new Error("Secret is not valid");
        return secret;
        // the return object example 
        /*{
        "password": "...",
        "username": "..."
        }*/
    }
    catch(error){
        throw error;
    }
}

module.exports = {getSecret};
// getSecret("google-oauth");
