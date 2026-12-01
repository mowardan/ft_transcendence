const fs =  require("fs");


async function readId()
{
    try
    {
        const roleId = (await fs.promises.readFile("/run/secrets/backend-role-id", "utf8")).trim();
        const secretId = (await fs.promises.readFile("/run/secrets/backend-secret-id", "utf8")).trim();
    }
    catch(error)
    {
        throw error;
    }
    return {roleId , secretId};
}


async function loginToVault()
{
    try
    {
        const credentials = await readId();
        const options =
        {
            method : "POST",
            headers:{
                "Content-Type" : "application/json",
                "Accept": "aaplication/json"
            },
            body : JSON.stringify(credentials)
        } 
        const respond = fetch("https://vault:8200/v1/auth/approle/login", options);
        const data = await respond.json();
        if (!data.response.ok)
            throw Error("vault login faild");
        const token = data?.auth?.client_token;
        if(!token)
            throw Error("vault did not return a client token");
    }
    catch(error)
    {
        throw error;
    }
}


async function getSecret(secretName)
{
    try{
        const token = await loginToVault();
        const url = `https://vault:8200/v1/secret/data/backend/${secretName}`;
        const option = {
            method : "GET",
            headers: {
                "Content-Type" : "application/json",
                "X-Vault-Token": token,
                "Accept" : "application/json"
            },
        }
        const respond = await fetch(url, option);
        const data = await respond.json();
        if(!data.response.ok)
            throw new Error("vault fetch data faild");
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