# Secure File Sharing Public API

This document describes the implemented API-key and file endpoints, plus the current rate-limiting status.

## API keys

API keys are created and revoked through the authenticated application API. These routes require the user's normal login cookie; the `X-API-Key` header is not used for them.

### Generate a key

```http
POST /api/auth/api-key/generate
Content-Type: application/json
Cookie: token=<login-token>
```

The request may include a display name:

```json
{
  "name": "My file API key"
}
```

The name is optional; if omitted, the username is used. Success returns `201 Created`:

```json
{
  "randomKey": "<show-this-to-the-user-once>",
  "apiId": 12
}
```

The server stores a SHA-256 hash of the key, not the raw key. Save `randomKey` when it is returned; it cannot be retrieved later. Use `apiId` to revoke that key.

### Revoke a key

```http
DELETE /api/auth/api-key/revoke/12
Cookie: token=<login-token>
```

Only the logged-in owner can revoke the key. Success returns `200`; an unknown key or a key belonging to another user returns `400`. A revoked key can no longer call the public file API and receives `401 Unauthorized`.

There is no endpoint to list existing API keys. The generation response is the source of the key's `apiId`.

## Public file API

The public API base path is `/api/v1`. Include the API key with every request:

```http
X-API-Key: <your-api-key>
```

The key identifies the owner. The server sets `owner_id` from the key; clients cannot choose an owner or send a storage path. Use HTTPS for deployed requests.

| Method and path | What it does |
|---|---|
| `GET /api/v1/files` | Lists files owned by the API-key user. |
| `GET /api/v1/files/:id` | Gets metadata for one owned file. |
| `POST /api/v1/files` | Uploads one file and stores its metadata. |
| `PUT /api/v1/files/:id` | Changes the display filename of one owned file. |
| `DELETE /api/v1/files/:id` | Deletes one owned file and its stored data. |

### List files

```http
GET /api/v1/files
X-API-Key: <your-api-key>
```

Success returns `200 OK`:

```json
{
  "message": "Files retrieved successfully.",
  "files": [
    {
      "id": 12,
      "filename": "image.png",
      "mime_type": "image/png",
      "size_bytes": 120,
      "createdAt": "2026-10-29T12:00:00.000Z"
    }
  ],
  "total_items": 1
}
```

The response omits the storage path and owner ID. It returns all files for the key owner in one response; pagination is not implemented.

### Get one file

```http
GET /api/v1/files/12
X-API-Key: <your-api-key>
```

Success returns `200 OK` with metadata in a `files` object:

```json
{
  "files": {
    "id": 12,
    "filename": "image.png",
    "mime_type": "image/png",
    "size_bytes": 120,
    "created_at": "2026-10-29T12:00:00.000Z"
  }
}
```

The response property is named `files`, even though it contains one file. A missing file or a file not owned by the API-key user returns `404 Not Found`.

### Upload a file

Send one file as `multipart/form-data` using the field name `file`:

```sh
curl -X POST 'https://<host>/api/v1/files' \
  -H 'X-API-Key: <your-api-key>' \
  -F 'file=@image.png;type=image/png'
```

The server accepts one file up to 512 MiB. Allowed MIME types are JPEG, PNG, GIF, WebP, PDF, MP4, WebM, and plain text (`text/plain`). Multer checks the submitted MIME type. For non-text files, `file-type` checks the file signature and the detected MIME type must match the submitted one; plain-text files must contain valid UTF-8. Rejected uploads are removed from disk.

Success returns `201 Created`:

```json
{
  "file": {
    "id": 12,
    "filename": "image.png",
    "mime_type": "image/png",
    "size_bytes": 120
  }
}
```

The server assigns the storage name and owner. It uses the original filename's basename as display metadata, truncated to 255 characters; clients cannot select the disk storage path. The upload response currently omits the creation timestamp because the handler reads `created_at`, while the model stores it as `createdAt`.

### Rename a file

This changes the filename shown to users. It does not rename the random storage name on disk.

```sh
curl -X PUT 'https://<host>/api/v1/files/12' \
  -H 'X-API-Key: <your-api-key>' \
  -H 'Content-Type: application/json' \
  -d '{"filename":"project-image.png"}'
```

The ID must be a positive integer. The filename must be a non-empty string of at most 255 characters and cannot contain path separators or control characters; leading and trailing spaces are removed. Only the file owner can rename the file. Success returns `200 OK`:

```json
{
  "msg": "file changed successfully"
}
```

If the requested filename is already the current filename, the server also returns `200 OK`, with `{"msg":"Filename is unchanged."}`.

### Delete a file

Use the `id` returned by the upload response or file list:

```http
DELETE /api/v1/files/12
X-API-Key: <your-api-key>
```

The server checks the file ID and owner, deletes the database row, attempts to remove the disk file, and returns `204 No Content` with an empty response body. A missing disk file is treated as already removed. Other disk-removal errors are logged but do not change the `204` response.

## Errors and rate limiting

| Status | Meaning |
|---|---|
| `200` | Request succeeded. |
| `201` | File uploaded or API key generated. |
| `204` | File deleted; response body is empty. |
| `400` | Required input is missing or invalid; revocation target was not found for this user. |
| `401` | API key is missing, invalid, or revoked. |
| `404` | File does not exist or is not owned by this API-key user. |
| `409` | A file with the same display filename already exists for this owner. |
| `413` | File is larger than 512 MiB. |
| `415` | File MIME type is not allowed, is not recognized, or does not match its contents. |
| `429` | A rate limit was exceeded. |

The `/api/v1` routes share a limit of 100 requests per 15 minutes. Upload requests also pass through a separate limit of 10 uploads per 15 minutes. These limits use the client IP address by default, rather than the API key. The server returns `429` when a limit is exceeded.
