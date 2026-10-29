# Public API Module

This document describes a planned public API for Secure File Sharing. The Web public API module is worth **2 points** when it is fully implemented and demonstrated.

## Goal

Allow external tools to manage a user's files through a secured API key. Every file action must be limited to the user who owns that key.

The API uses the existing `Files` fields: `filename`, `mime_type`, `size_bytes`, and `storage_path`. The server sets `owner_id`; clients must never choose it.

## API keys

Add an API-key table with:

- `user_id`: the account that owns the key.
- `key_hash`: a hash of the key. Never store the raw key.
- `name` and `created_at`.
- Optional `revoked_at`.

Generate keys with a cryptographically secure random value. Show the raw key once when it is created. A key-creation route should require the user's normal login session. Revoke a key by marking it revoked so it stops working.

Send the key with each API request:

```http
X-API-Key: <your-key>
```

## Endpoints

Base path: `/api/v1`

| Method and path | Purpose |
|---|---|
| `GET /files` | List the key owner's files. |
| `GET /files/:fileId` | Get one of the owner's files. |
| `POST /files` | Upload a file and save its metadata. |
| `PUT /files/:fileId` | Rename one of the owner's files. |
| `DELETE /files/:fileId` | Delete the owner's file and its stored data. |

The key-creation route is additional; these five file endpoints cover the required GET, POST, PUT, and DELETE methods.

For `POST /files`, accept a file upload, validate its size and type, generate the storage name on the server, and create the database row. Do not accept `owner_id` or `storage_path` from the client.

## Protections

- Reject missing, invalid, and revoked keys.
- Check file ownership on every request.
- Validate all request data on the server.
- Rate-limit requests per API key.
- Document the endpoints, request formats, and error responses.
- Use HTTPS for requests from browsers and external clients.

Useful status codes:

| Status | Meaning |
|---|---|
| `400` | Invalid input. |
| `401` | Missing, invalid, or revoked API key. |
| `404` | File not found or not owned by the API-key user. |
| `429` | Rate limit reached. |

## Suggested build order

1. Add the API-key model and database migration.
2. Add middleware that checks `X-API-Key` and attaches its user to the request.
3. Implement the five file routes with ownership checks.
4. Add rate limiting.
5. Document the API in this file or an OpenAPI file.
6. Test valid and invalid keys, file ownership, CRUD operations, and rate limits.
