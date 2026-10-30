# Secure File Sharing Public API

This guide describes the current public file API and its known unfinished requirements.

## Base URL and authentication

The API base path is `/api/v1`. Send an API key with every request:

```http
X-API-Key: <your-api-key>
```

The key identifies the account that owns the files. The server gets `owner_id` from the key; clients must not choose an owner or send a storage path.

There is currently no API-key creation or revocation endpoint. Requests require an API key that has already been created and stored in the database. A future key-creation flow should require the user's normal login, return the raw key only once, and store only its hash.

Use HTTPS for deployed API requests.

## Implemented endpoints

| Method and path | What it does |
|---|---|
| `GET /api/v1/files` | Lists files owned by the API-key user. |
| `GET /api/v1/files/:id` | Gets metadata for one file owned by the API-key user. |
| `POST /api/v1/files` | Uploads one file and stores its metadata. |
| `PUT /api/v1/files/:id` | Changes the display filename of a file owned by the API-key user. |
| `DELETE /api/v1/files/:id` | Deletes the user's file and its stored data. |

### List files

```http
GET /api/v1/files
X-API-Key: <your-api-key>
```

Success response (`200`):

```json
{
  "userFiles": [
    {
      "id": 12,
      "filename": "notes.txt",
      "mime_type": "text/plain",
      "size_bytes": 120,
      "created_at": "2026-10-29T12:00:00.000Z"
    }
  ]
}
```

The response omits the server's storage path.

### Get one file

```http
GET /api/v1/files/12
X-API-Key: <your-api-key>
```

Success response (`200`) returns the file metadata in a `file` object. It includes `id`, `filename`, `mime_type`, `size_bytes`, and `created_at`. The storage path and owner ID are not returned. A file that does not exist or belongs to another user returns `404`.

### Upload a file

Send one file as `multipart/form-data` with a field named `file`:

```sh
curl -X POST 'https://<host>/api/v1/files' \
  -H 'X-API-Key: <your-api-key>' \
  -F 'file=@notes.txt;type=text/plain'
```

The server allows one file up to 100 MiB. The current MIME-type allowlist is JPEG, PNG, GIF, WebP, PDF, plain text, CSV, MP4, and WebM. The server assigns a storage name and owner, then saves the original filename and file metadata.

Success response (`201`):

```json
{
  "file": {
    "id": 12,
    "filename": "notes.txt",
    "mime_type": "text/plain",
    "size_bytes": 120,
    "created_at": "2026-10-29T12:00:00.000Z"
  }
}
```

The upload filter checks the MIME type sent with the request; it does not inspect the file contents.

### Rename a file

This updates the filename shown in the database. The file's random storage name on disk does not change.

```sh
curl -X PUT 'https://<host>/api/v1/files/12' \
  -H 'X-API-Key: <your-api-key>' \
  -H 'Content-Type: application/json' \
  -d '{"filename":"project-notes.txt"}'
```

The filename must be a non-empty string. Leading and trailing spaces are removed. The API only changes files owned by the API-key user.

Success response (`200`):

```json
{
  "msg": "file changed successfully"
}
```

The request cannot change `owner_id` or `storage_path`.

### Delete a file

Use the `id` returned by the upload response or file list:

```http
DELETE /api/v1/files/12
X-API-Key: <your-api-key>
```

The server checks both the file ID and its owner. On success it deletes the stored file and database row, then returns `204 No Content` with an empty body.

## Errors and status codes

| Status | Meaning |
|---|---|
| `201` | File uploaded. |
| `204` | File deleted; response body is empty. |
| `400` | Request is missing a required field or has invalid input. |
| `401` | API key is missing, invalid, or revoked. |
| `404` | File does not exist or is not owned by this API-key user. |
| `413` | File is larger than 100 MiB. |
| `415` | File MIME type is not on the allowlist. |
| `429` | Request rate limit reached. Rate limiting is not currently connected to the public API routes. |

## Current gaps

- Rate limiting is not connected to the public API routes yet. The existing backend limiter is configured for five requests per minute, but requests to these routes currently do not receive that limit.
- Users cannot create or revoke API keys through an application endpoint yet. A valid key must already exist in the database.
- The upload filter checks the MIME type supplied by the client; it does not inspect the actual file contents.
