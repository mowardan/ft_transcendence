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
<<<<<<< HEAD
        const data = await respond.json();
        if (!respond.ok)
            throw new Error("vault login faild");
=======
        const data = await respond.json().catch(() => null);
        if (!respond.ok) {
            const details = Array.isArray(data?.errors) && data.errors.length > 0
                ? data.errors.join('; ')
                : `HTTP ${respond.status}`;
            throw new Error(`Vault AppRole login failed: ${details}`);
        }
>>>>>>> be50f1581bed277ec1336cfb65a1b1f3a39af5d6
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
<<<<<<< HEAD
        const data = await respond.json();
        if(!respond.ok)
            throw new Error("vault fetch data faild");
=======
        const data = await respond.json().catch(() => null);
        if (!respond.ok) {
            const details = Array.isArray(data?.errors) && data.errors.length > 0
                ? data.errors.join('; ')
                : `HTTP ${respond.status}`;
            throw new Error(`Vault secret read failed: ${details}`);
        }
>>>>>>> be50f1581bed277ec1336cfb65a1b1f3a39af5d6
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
<<<<<<< HEAD
// getSecret("google-oauth");
=======
// getSecret("google-oauth");
>>>>>>> be50f1581bed277ec1336cfb65a1b1f3a39af5d6
