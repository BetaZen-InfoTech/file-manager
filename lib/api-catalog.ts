// Single source of truth for the API docs page, the live test portal, and the
// downloadable Postman collection.

export type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
export type Auth = 'apikey' | 'session' | 'admin' | 'public' | 'webhook';

export interface ApiParam {
  name: string;
  desc: string;
  required?: boolean;
}

export interface ApiEndpoint {
  id: string;
  method: Method;
  path: string; // relative to /api/v1, may contain :param
  summary: string;
  description: string;
  auth: Auth;
  pathParams?: ApiParam[];
  query?: ApiParam[];
  multipart?: boolean;
  body?: Record<string, unknown>; // example JSON body
  streaming?: boolean; // long-lived SSE response (Server-Sent Events)
  websocket?: boolean; // a WebSocket (wss://) upgrade endpoint
}

export interface ApiGroup {
  name: string;
  blurb: string;
  endpoints: ApiEndpoint[];
}

export const API_BASE = '/api/v1';

export const AUTH_LABEL: Record<Auth, string> = {
  apikey: 'API key / session',
  session: 'Session',
  admin: 'Admin',
  public: 'Public',
  webhook: 'Webhook (HMAC)'
};

export const API_GROUPS: ApiGroup[] = [
  {
    name: 'Auth',
    blurb: 'Sign in to get a session cookie, or use an API key as a bearer token.',
    endpoints: [
      {
        id: 'auth-login',
        method: 'POST',
        path: '/auth/login',
        summary: 'Sign in',
        description: 'Authenticate with email + password. Sets an HTTP-only session cookie used by the UI.',
        auth: 'public',
        body: { email: 'admin@yourdomain.com', password: 'StrongPassword123' }
      },
      {
        id: 'auth-forgot',
        method: 'POST',
        path: '/auth/forgot-password',
        summary: 'Request password reset',
        description: 'Emails a single-use, 1-hour reset link. Always returns 200 (never reveals whether the email exists).',
        auth: 'public',
        body: { email: 'you@example.com' }
      },
      {
        id: 'auth-reset',
        method: 'POST',
        path: '/auth/reset-password',
        summary: 'Reset password',
        description: 'Set a new password using the token from the reset email.',
        auth: 'public',
        body: { token: '<token-from-email-link>', password: 'newStrongPassword' }
      },
      {
        id: 'auth-me',
        method: 'GET',
        path: '/auth/me',
        summary: 'Current principal',
        description: 'Returns the authenticated user/key: role, vendor, permissions.',
        auth: 'session'
      },
      {
        id: 'auth-logout',
        method: 'POST',
        path: '/auth/logout',
        summary: 'Sign out',
        description: 'Clears the session cookie.',
        auth: 'session'
      }
    ]
  },
  {
    name: 'Buckets & Folders',
    blurb: 'Containers for files. Every query is scoped to your vendor.',
    endpoints: [
      {
        id: 'buckets-list',
        method: 'GET',
        path: '/buckets',
        summary: 'List buckets',
        description: 'All buckets for the current vendor.',
        auth: 'apikey'
      },
      {
        id: 'buckets-create',
        method: 'POST',
        path: '/buckets',
        summary: 'Create bucket',
        description: 'Create a new bucket. Names are unique per vendor.',
        auth: 'apikey',
        body: { name: 'invoices', isPublic: false }
      },
      {
        id: 'buckets-get',
        method: 'GET',
        path: '/buckets/:bid',
        summary: 'Bucket details',
        description: 'Fetch one bucket by id.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }]
      },
      {
        id: 'buckets-update',
        method: 'PATCH',
        path: '/buckets/:bid',
        summary: 'Update bucket',
        description: 'Rename or change settings.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        body: { name: 'invoices-2026' }
      },
      {
        id: 'buckets-delete',
        method: 'DELETE',
        path: '/buckets/:bid',
        summary: 'Delete bucket',
        description: 'Delete a bucket. It must be empty.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }]
      },
      {
        id: 'folders-list',
        method: 'GET',
        path: '/buckets/:bid/folders',
        summary: 'List folders',
        description: 'Folders in a bucket. Pass showHidden=true to include hidden folders.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        query: [{ name: 'showHidden', desc: 'true to include hidden' }]
      },
      {
        id: 'folders-create',
        method: 'POST',
        path: '/buckets/:bid/folders',
        summary: 'Create folder',
        description: 'Create a folder (optionally nested via parentId).',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        body: { name: '2026', parentId: null }
      },
      {
        id: 'folders-rename',
        method: 'PATCH',
        path: '/folders/:id',
        summary: 'Rename folder',
        description: 'Rename a folder.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Folder id', required: true }],
        body: { name: 'archive' }
      },
      {
        id: 'folders-delete',
        method: 'DELETE',
        path: '/folders/:id',
        summary: 'Delete folder',
        description:
          'Delete a folder. By default it must be empty (no files or subfolders). With recursive=true, every file inside it and its subfolders is moved to the trash first (also needs file:delete); restoring those files rebuilds their folders.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Folder id', required: true }],
        query: [{ name: 'recursive', desc: 'true = trash the contents too' }]
      },
      {
        id: 'folders-move',
        method: 'PATCH',
        path: '/folders/:id',
        summary: 'Move folder',
        description: 'Move a folder under a new parent (same bucket). Descendant paths are updated automatically.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Folder id', required: true }],
        body: { parentId: '<targetFolderId>' }
      },
      {
        id: 'folders-hide',
        method: 'POST',
        path: '/folders/:id/hide',
        summary: 'Hide folder',
        description: 'Hide a folder (and exclude it from default listings).',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Folder id', required: true }]
      },
      {
        id: 'folders-unhide',
        method: 'POST',
        path: '/folders/:id/unhide',
        summary: 'Unhide folder',
        description: 'Reverse a previous folder hide.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Folder id', required: true }]
      }
    ]
  },
  {
    name: 'Files',
    blurb: 'Upload, fetch, update and download files. Uploads are multipart/form-data.',
    endpoints: [
      {
        id: 'files-list',
        method: 'GET',
        path: '/buckets/:bid/files',
        summary: 'List files',
        description: 'List files in a bucket. Filter by folderId or a text query q.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        query: [
          { name: 'folderId', desc: 'Limit to a folder' },
          { name: 'q', desc: 'Text search on name/tags' }
        ]
      },
      {
        id: 'files-upload',
        method: 'POST',
        path: '/buckets/:bid/files',
        summary: 'Upload file',
        description:
          'Upload a file (multipart/form-data, field "file"). Optional fields: "path" — the destination folder inside the bucket (default "/"); "folderId", "relativeDir" (e.g. "photos/2026" — recreated as folders under folderId), "tags", "metadata". The file is also written to your File Manager at /<bucket>/<path>/<filename>, so it shows up there. Returns the file id, full details, and serverPath.',
        auth: 'apikey',
        multipart: true,
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }]
      },
      {
        id: 'files-get',
        method: 'GET',
        path: '/files/:id',
        summary: 'File details',
        description: 'Full metadata for a file (size, mime, checksum, tags, …).',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-update',
        method: 'PATCH',
        path: '/files/:id',
        summary: 'Update file',
        description: 'Rename or set tags / metadata.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }],
        body: { originalName: 'invoice-final.pdf', tags: ['paid', '2026'] }
      },
      {
        id: 'files-delete',
        method: 'DELETE',
        path: '/files/:id',
        summary: 'Trash file',
        description:
          'Soft-delete (move to trash). Restore with /files/:id/restore. With permanent=true, a file already in the trash is deleted forever.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }],
        query: [{ name: 'permanent', desc: 'true = delete a trashed file forever' }]
      },
      {
        id: 'files-download',
        method: 'GET',
        path: '/files/:id/download',
        summary: 'Download file',
        description: 'Streams the file bytes as an attachment through the app (Content-Disposition: attachment). The object store is internal, so the app proxies the bytes rather than redirecting.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-restore',
        method: 'POST',
        path: '/files/:id/restore',
        summary: 'Restore from trash',
        description: 'Restore a trashed file back to "ready". Re-checks quota and suspension.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-copy',
        method: 'POST',
        path: '/files/:id/copy',
        summary: 'Copy file',
        description:
          'Duplicate a file within the same bucket (optionally into a folder, with a new name). Storage-cheap — the underlying object is shared (de-duplicated), so the copy is instant.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Source file id', required: true }],
        body: { folderId: null, name: 'Copy of report.pdf' }
      },
      {
        id: 'files-content-get',
        method: 'GET',
        path: '/files/:id/content',
        summary: 'Read text content',
        description: 'Return the UTF-8 contents of a text file (≤ 1 MB) for inline editing.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-content-put',
        method: 'PUT',
        path: '/files/:id/content',
        summary: 'Edit text content',
        description:
          'Overwrite a text file with new contents (≤ 5 MB). Writes a new version of the object and reclaims the old one. Enforces the per-file size cap.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }],
        body: { content: 'updated file contents…' }
      },
      {
        id: 'files-hide',
        method: 'POST',
        path: '/files/:id/hide',
        summary: 'Hide file',
        description: 'Hide a file from default listings (still accessible by id). Use showHidden=true to list it.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-unhide',
        method: 'POST',
        path: '/files/:id/unhide',
        summary: 'Unhide file',
        description: 'Reverse a previous hide.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'files-extract',
        method: 'POST',
        path: '/files/:id/extract',
        summary: 'Extract a .zip',
        description:
          'Unzip an uploaded archive into the bucket, recreating its folder structure. Guards against zip-bombs (≤ 2 GB uncompressed) and path traversal. Optionally extract into a target folder.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Zip file id', required: true }],
        body: { folderId: null }
      },
      {
        id: 'files-blank',
        method: 'POST',
        path: '/buckets/:bid/files/blank',
        summary: 'Create a (text) file',
        description:
          'Create a new file from inline text content (≤ 5 MB) without a multipart upload — handy for notes, configs, READMEs. Optional "path" sets the server folder inside the bucket (default "/"); the file also appears in your File Manager.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        body: { name: 'notes.txt', content: 'hello world', path: '/', folderId: null }
      },
      {
        id: 'files-archive',
        method: 'POST',
        path: '/buckets/:bid/archive',
        summary: 'Zip files into an archive',
        description:
          'Create a .zip from selected files and/or folders and store it back in the bucket. Total source ≤ 1 GB.',
        auth: 'apikey',
        pathParams: [{ name: 'bid', desc: 'Bucket id', required: true }],
        body: { name: 'export.zip', fileIds: ['<fileId>'], folderIds: [], folderId: null }
      }
    ]
  },
  {
    name: 'Large uploads (multipart)',
    blurb: 'For big files, upload in parts: init → upload each part → complete. Abort to cancel.',
    endpoints: [
      {
        id: 'mp-init',
        method: 'POST',
        path: '/files/multipart/init',
        summary: 'Start multipart upload',
        description:
          'Begin a multipart upload. Returns an uploadId + storage key. Quota and per-file/bucket size limits are checked here and again on complete.',
        auth: 'apikey',
        body: { bucketId: '<bucketId>', originalName: 'big-video.mp4', mimeType: 'video/mp4', sizeBytes: 524288000 }
      },
      {
        id: 'mp-part',
        method: 'PUT',
        path: '/files/multipart/:uploadId/part/:n',
        summary: 'Upload a part',
        description: 'Upload part number :n (1–10000) as the raw request body. Returns the part ETag — collect these for "complete".',
        auth: 'apikey',
        pathParams: [
          { name: 'uploadId', desc: 'From init', required: true },
          { name: 'n', desc: 'Part number (1-based)', required: true }
        ]
      },
      {
        id: 'mp-complete',
        method: 'POST',
        path: '/files/multipart/:uploadId/complete',
        summary: 'Complete upload',
        description:
          'Finalize the object from its uploaded parts. The server reads the authoritative stored size (HeadObject) and re-checks quota/limits before marking the file ready.',
        auth: 'apikey',
        pathParams: [{ name: 'uploadId', desc: 'From init', required: true }],
        body: { parts: [{ PartNumber: 1, ETag: '"<etag>"' }] }
      },
      {
        id: 'mp-abort',
        method: 'POST',
        path: '/files/multipart/:uploadId/abort',
        summary: 'Abort upload',
        description: 'Cancel an in-progress multipart upload and release its uploaded parts.',
        auth: 'apikey',
        pathParams: [{ name: 'uploadId', desc: 'From init', required: true }]
      }
    ]
  },
  {
    name: 'Links',
    blurb: 'Three shareable link types: public, temporary (auto-expiring), private (JWT-gated).',
    endpoints: [
      {
        id: 'links-list',
        method: 'GET',
        path: '/files/:id/links',
        summary: 'List links',
        description: 'Active links for a file.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }]
      },
      {
        id: 'links-create',
        method: 'POST',
        path: '/files/:id/links',
        summary: 'Create link',
        description:
          'Create a shareable link for a file. Three types: public (/p/), temporary (/t/, auto-expiring) and private (/d/, JWT-gated). Temporary links REQUIRE an explicit expiresIn and cannot be permanent; public/private links can be made permanent with neverExpire (otherwise, with no expiresIn, they default to 60 seconds). See the body fields below for every rule.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }],
        body: { type: 'temporary', expiresIn: 3600, maxDownloads: 5 }
      },
      {
        id: 'links-reset',
        method: 'POST',
        path: '/files/:id/links/reset',
        summary: 'Reset all links',
        description: 'Revoke every active link for the file. Optionally regenerate fresh ones.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'File id', required: true }],
        body: { regenerate: false }
      },
      {
        id: 'links-revoke',
        method: 'DELETE',
        path: '/links/:id',
        summary: 'Revoke link',
        description: 'Revoke a single link by id.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'Link id', required: true }]
      }
    ]
  },
  {
    name: 'Realtime events',
    blurb:
      'A live per-vendor activity feed (Server-Sent Events) so 3rd-party software gets pushed updates instead of polling — plus a JSON delta for fast catch-up.',
    endpoints: [
      {
        id: 'events-stream',
        method: 'GET',
        path: '/events',
        summary: 'Event stream / delta',
        streaming: true,
        description:
          'Realtime per-vendor event feed. DEFAULT: a Server-Sent Events stream (Content-Type: text/event-stream) — open it with a streaming HTTP client sending "Authorization: Bearer fmsk_…" and receive events ({id,type,vendorId,resourceType,resourceId,bucketId,at}) the instant they happen (file.upload, file.delete, link.create, bucket.*, fs.*, …). Auto-resume with the Last-Event-ID header. DELTA: add ?since=<cursor> for a one-shot JSON list of events after that cursor (poll using the returned cursor) — ideal for a fast initial load; omit ?since to get the most recent page. Bucket-scoped keys only receive events for their own buckets. Use the live "Try it" below to open the stream in your browser, or ?since for the JSON delta.',
        auth: 'apikey',
        query: [
          { name: 'since', desc: 'JSON delta: return events AFTER this cursor id. Omit for the live SSE stream.' },
          { name: 'limit', desc: 'Delta page size (1–500, default 100).' },
          { name: 'lastEventId', desc: 'SSE only: resume after this event id (or send the Last-Event-ID header).' }
        ]
      },
      {
        id: 'events-ws',
        method: 'GET',
        path: '/ws',
        summary: 'WebSocket stream',
        websocket: true,
        description:
          'WebSocket (wss://) transport for the SAME realtime feed — for 3rd-party platforms that require WebSocket instead of SSE. Connect to wss://<host>/api/v1/ws with your vendor API key. Auth (any of): the "Authorization: Bearer fmsk_…" or "x-api-key" handshake header, the key as the Sec-WebSocket-Protocol value, or "?api_key=fmsk_…" in the URL (browsers cannot set headers — note query keys can appear in logs). On connect the server sends {"type":"__connected","cursor":"…"}, then one JSON message per event (identical payload + event types as the SSE feed). Resume after a drop by reconnecting with "?since=<cursor>". The server pings every 30s (clients auto-reply). Bucket-scoped keys only receive their buckets events.',
        auth: 'apikey',
        query: [
          { name: 'since', desc: 'Resume: replay events AFTER this cursor (the id of the last event you saw).' },
          { name: 'api_key', desc: 'API key, for browser clients that cannot set the Authorization header.' }
        ]
      }
    ]
  },
  {
    name: 'File manager (your private folder)',
    blurb:
      'A private, jailed filesystem area per vendor. Every path is relative to your home folder — you can never reach a parent, the server root, or another vendor.',
    endpoints: [
      {
        id: 'fs-list',
        method: 'GET',
        path: '/fs',
        summary: 'List a directory',
        description: 'List the contents of a path inside your private folder. Defaults to the root ("/").',
        auth: 'apikey',
        query: [{ name: 'path', desc: 'Directory to list (relative, e.g. /docs)' }]
      },
      {
        id: 'fs-op',
        method: 'POST',
        path: '/fs',
        summary: 'File operation',
        description:
          'Run a filesystem action: mkdir, newfile, write, rename, delete (permanent), copy, chmod, zip, extract, hide/unhide, or the recoverable trash actions (trash, restore, trash-purge, trash-empty). All paths are confined to your folder. List the trash with GET /fs?trash=1.',
        auth: 'apikey',
        body: { action: 'mkdir', path: '/reports' }
      },
      {
        id: 'fs-read',
        method: 'GET',
        path: '/fs/read',
        summary: 'Read a text file',
        description: 'Return the UTF-8 contents of a text file (≤ 2 MB) inside your folder.',
        auth: 'apikey',
        query: [{ name: 'path', desc: 'File path (relative)', required: true }]
      },
      {
        id: 'fs-download',
        method: 'GET',
        path: '/fs/download',
        summary: 'Download a file',
        description: 'Stream any file from your folder as an attachment.',
        auth: 'apikey',
        query: [{ name: 'path', desc: 'File path (relative)', required: true }]
      },
      {
        id: 'fs-upload',
        method: 'POST',
        path: '/fs/upload',
        summary: 'Upload into a folder',
        description: 'Upload a file (multipart/form-data) into a directory of your private folder. Fields: "dir" + "file".',
        auth: 'apikey',
        multipart: true
      }
    ]
  },
  {
    name: 'Shareable download URLs',
    blurb:
      'Public-facing URLs returned by "Create link". These live at the site root (NOT under /api/v1) and need no API key — open them in a browser. Private links require a 3rd-party JWT.',
    endpoints: [
      {
        id: 'dl-public',
        method: 'GET',
        path: '/p/:token',
        summary: 'Public download',
        description: 'Open a public link. Streams the file inline through the app (so it previews in the browser). Base = site root, e.g. https://cdn.betazeninfotech.com/p/:token . Append ?raw=1 to force the raw bytes; send x-link-password if the link is password-protected.',
        auth: 'public',
        pathParams: [{ name: 'token', desc: 'Public link token', required: true }]
      },
      {
        id: 'dl-temp',
        method: 'GET',
        path: '/t/:token',
        summary: 'Temporary download',
        description: 'Open a time-limited link; streams the file inline. Returns 410 once expired or once maxDownloads is reached. Send x-link-password if the link is password-protected.',
        auth: 'public',
        pathParams: [{ name: 'token', desc: 'Temporary link token', required: true }]
      },
      {
        id: 'dl-private',
        method: 'GET',
        path: '/d/:token',
        summary: 'Private download (JWT)',
        description:
          'Open a private link. Send Authorization: Bearer <3rd-party JWT> with the matching scope (and bucket scope) for the file.',
        auth: 'apikey',
        pathParams: [{ name: 'token', desc: 'Private link token', required: true }]
      }
    ]
  },
  {
    name: 'API keys & JWT',
    blurb: 'Programmatic credentials: long-lived API keys (fmsk_…) and short-lived 3rd-party JWTs.',
    endpoints: [
      {
        id: 'keys-list',
        method: 'GET',
        path: '/api-keys',
        summary: 'List API keys',
        description: 'Lists keys with their visible prefix only (never the secret).',
        auth: 'apikey'
      },
      {
        id: 'keys-create',
        method: 'POST',
        path: '/api-keys',
        summary: 'Create API key',
        description: 'Create a key with specific permissions. The plaintext key is shown ONCE in the response.',
        auth: 'apikey',
        body: { name: 'ci-uploader', permissions: ['file:upload', 'file:read'] }
      },
      {
        id: 'keys-revoke',
        method: 'DELETE',
        path: '/api-keys/:id',
        summary: 'Revoke API key',
        description: 'Permanently revoke a key.',
        auth: 'apikey',
        pathParams: [{ name: 'id', desc: 'API key id', required: true }]
      },
      {
        id: 'jwt-issue',
        method: 'POST',
        path: '/jwt/issue',
        summary: 'Issue 3rd-party JWT',
        description: 'Mint a scoped, expiring JWT for a partner. Use it as a Bearer token on private (/d/:token) downloads.',
        auth: 'apikey',
        body: { subject: 'partner-acme', scopes: ['file:download'], expiresIn: 3600 }
      },
      {
        id: 'jwt-revoke',
        method: 'POST',
        path: '/jwt/revoke',
        summary: 'Revoke JWT',
        description: 'Revoke a previously-issued JWT by its jti.',
        auth: 'apikey',
        body: { jti: '<jti-from-issued-token>' }
      }
    ]
  },
  {
    name: 'Plans & Billing',
    blurb: 'Subscription plans paid via Razorpay or PhonePe.',
    endpoints: [
      {
        id: 'plans-list',
        method: 'GET',
        path: '/plans',
        summary: 'List plans',
        description: 'Active subscription plans and which gateways are enabled.',
        auth: 'session'
      },
      {
        id: 'billing-checkout',
        method: 'POST',
        path: '/billing/checkout',
        summary: 'Start checkout',
        description: 'Create an order for a plan. Returns Razorpay order params or a PhonePe redirect URL. Vendor owner only.',
        auth: 'session',
        body: { planCode: 'pro', gateway: 'razorpay' }
      }
    ]
  },
  {
    name: 'Admin',
    blurb: 'Platform-admin endpoints. Require a super-admin / platform-staff session.',
    endpoints: [
      { id: 'admin-vendors', method: 'GET', path: '/admin/vendors', summary: 'List vendors', description: 'All vendors on the platform.', auth: 'admin' },
      { id: 'admin-vendor-create', method: 'POST', path: '/admin/vendors', summary: 'Create vendor', description: 'Provision a new tenant.', auth: 'admin', body: { name: 'Acme Co', slug: 'acme', plan: 'free' } },
      { id: 'admin-vendor-suspend', method: 'POST', path: '/admin/vendors/:id/suspend', summary: 'Suspend vendor', description: 'Suspend a tenant (blocks uploads/downloads/links).', auth: 'admin', pathParams: [{ name: 'id', desc: 'Vendor id', required: true }] },
      { id: 'admin-vendor-activate', method: 'POST', path: '/admin/vendors/:id/activate', summary: 'Activate vendor', description: 'Re-activate a suspended tenant.', auth: 'admin', pathParams: [{ name: 'id', desc: 'Vendor id', required: true }] },
      { id: 'admin-usage', method: 'GET', path: '/admin/usage', summary: 'Usage stats', description: 'Global storage/usage stats.', auth: 'admin' },
      { id: 'admin-audit', method: 'GET', path: '/admin/audit-logs', summary: 'Audit logs', description: 'Browse the audit trail.', auth: 'admin' },
      { id: 'admin-maintenance', method: 'POST', path: '/admin/maintenance', summary: 'Toggle maintenance', description: 'Enable/disable maintenance mode.', auth: 'admin', body: { enabled: true, message: 'Back soon.' } },
      { id: 'admin-seo', method: 'POST', path: '/admin/seo', summary: 'Update SEO', description: 'Update site SEO/meta settings.', auth: 'admin', body: { siteName: 'File Manager', robotsIndex: true } },
      { id: 'admin-payments', method: 'POST', path: '/admin/payments', summary: 'Gateway config', description: 'Configure Razorpay / PhonePe credentials (encrypted at rest).', auth: 'admin', body: { razorpay: { enabled: true, keyId: 'rzp_live_xxx', keySecret: 'secret' } } },
      { id: 'admin-database', method: 'POST', path: '/admin/database', summary: 'Update Mongo URI', description: 'Test (and apply) a new MONGODB_URI.', auth: 'admin', body: { action: 'test', uri: 'mongodb+srv://user:pass@cluster.mongodb.net/filemanager' } }
    ]
  }
];

export const ALL_ENDPOINTS: ApiEndpoint[] = API_GROUPS.flatMap((g) => g.endpoints);

// The docs portal, Postman export, and OpenAPI present ONLY what an API-key
// integrator can call: vendor key endpoints + the public/JWT download URLs that
// serve the links you create. Session-only bootstrap (auth) and admin/platform
// endpoints are excluded — they aren't usable with an `fmsk_` token.
// Account / credential / billing management is NOT an API-key action — API keys
// can't create or revoke keys/JWTs or run checkout, so these are hidden from the
// key-scoped docs (and their scopes are removed from the key picker).
const ACCOUNT_ENDPOINTS = new Set(['keys-list', 'keys-create', 'keys-revoke', 'jwt-issue', 'jwt-revoke', 'billing-checkout']);
export function isVendorApiEndpoint(ep: ApiEndpoint): boolean {
  if (ep.auth === 'admin') return false;
  if (ACCOUNT_ENDPOINTS.has(ep.id)) return false;
  if (ep.auth === 'apikey') return true;
  return ['dl-public', 'dl-temp', 'dl-private'].includes(ep.id);
}
export const VENDOR_API_GROUPS: ApiGroup[] = API_GROUPS
  .map((g) => ({ ...g, endpoints: g.endpoints.filter(isVendorApiEndpoint) }))
  .filter((g) => g.endpoints.length > 0);
export const VENDOR_API_ENDPOINTS: ApiEndpoint[] = VENDOR_API_GROUPS.flatMap((g) => g.endpoints);

export const METHOD_COLORS: Record<Method, string> = {
  GET: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
  POST: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
  PATCH: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
  PUT: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
  DELETE: 'text-rose-300 border-rose-500/40 bg-rose-500/10'
};

// ---- API-key scopes -------------------------------------------------------
// The RBAC permission each endpoint enforces (mirrors the `can(p, '…')` checks
// in the route handlers). Drives BOTH the per-endpoint scope badge in the docs
// and the scope picker when creating an API key — so they can never drift.
// Endpoints not listed need only a valid key/session (e.g. the file manager and
// shareable URLs), or are admin/public.
export const ENDPOINT_SCOPE: Record<string, string> = {
  // Buckets & folders
  'buckets-list': 'bucket:read',
  'buckets-create': 'bucket:create',
  'buckets-get': 'bucket:read',
  'buckets-update': 'bucket:update',
  'buckets-delete': 'bucket:delete',
  'folders-list': 'file:list',
  'folders-create': 'folder:create',
  'folders-rename': 'folder:update',
  'folders-delete': 'folder:update',
  'folders-move': 'folder:update',
  'folders-hide': 'folder:hide',
  'folders-unhide': 'folder:hide',
  // Files
  'files-list': 'file:list',
  'files-upload': 'file:upload',
  'files-get': 'file:read',
  'files-update': 'file:upload',
  'files-delete': 'file:delete',
  'files-download': 'file:download',
  'files-restore': 'file:delete',
  'files-copy': 'file:upload',
  'files-content-get': 'file:read',
  'files-content-put': 'file:upload',
  'files-hide': 'folder:hide',
  'files-unhide': 'folder:hide',
  'files-extract': 'file:upload',
  'files-blank': 'file:upload',
  'files-archive': 'file:read',
  // Multipart
  'mp-init': 'file:upload',
  'mp-part': 'file:upload',
  'mp-complete': 'file:upload',
  'mp-abort': 'file:upload',
  // Links
  'links-list': 'file:read',
  'links-create': 'publicurl:create',
  'links-reset': 'publicurl:revoke',
  'links-revoke': 'publicurl:revoke',
  // Realtime events
  'events-stream': 'events:subscribe',
  'events-ws': 'events:subscribe',
  // API keys & JWT (account)
  'keys-create': 'apikey:create',
  'keys-revoke': 'apikey:revoke',
  'jwt-issue': 'apikey:create',
  'jwt-revoke': 'apikey:revoke',
  // Billing
  'billing-checkout': 'settings:update'
};

export interface ScopeDef {
  id: string;
  label: string;
}
export interface ScopeGroup {
  group: string;
  scopes: ScopeDef[];
}

// Grouped, human-labelled scopes for the API-key creation UI. Covers every
// vendor permission an endpoint can require (see ENDPOINT_SCOPE).
export const SCOPE_GROUPS: ScopeGroup[] = [
  {
    group: 'Buckets',
    scopes: [
      { id: 'bucket:read', label: 'List & view buckets' },
      { id: 'bucket:create', label: 'Create buckets' },
      { id: 'bucket:update', label: 'Rename / change settings' },
      { id: 'bucket:delete', label: 'Delete buckets' }
    ]
  },
  {
    group: 'Files',
    scopes: [
      { id: 'file:list', label: 'List files & folders' },
      { id: 'file:read', label: 'View details / read text / list links' },
      { id: 'file:download', label: 'Download files' },
      { id: 'file:upload', label: 'Upload, edit, copy, extract, multipart' },
      { id: 'file:delete', label: 'Trash & restore files' }
    ]
  },
  {
    group: 'Folders',
    scopes: [
      { id: 'folder:create', label: 'Create folders' },
      { id: 'folder:update', label: 'Rename / move / delete folders' },
      { id: 'folder:hide', label: 'Hide / unhide files & folders' }
    ]
  },
  {
    group: 'Share links',
    scopes: [
      { id: 'publicurl:create', label: 'Create share links' },
      { id: 'publicurl:revoke', label: 'Reset / revoke links' }
    ]
  },
  {
    group: 'Realtime',
    scopes: [{ id: 'events:subscribe', label: 'Subscribe to the realtime event feed' }]
  }
];

export const ALL_SCOPES: string[] = SCOPE_GROUPS.flatMap((g) => g.scopes.map((s) => s.id));

// ---- per-endpoint body / form-field reference -----------------------------
// Documents every field an endpoint accepts and the exact rule for each:
// required, optional, or *conditional* (a short note). Drives the parameter
// table in the docs page, the Postman request descriptions, and the OpenAPI
// requestBody schema — one source so they can never drift from the validators.
export interface ApiBodyParam {
  name: string;
  type: string;
  /** true = always required · false/undefined = optional · string = conditional note */
  required?: boolean | string;
  desc: string;
  /** true for multipart/form-data fields (vs a JSON body field) */
  form?: boolean;
}

export const ENDPOINT_BODY_PARAMS: Record<string, ApiBodyParam[]> = {
  // ---- Buckets & folders ----
  'buckets-create': [
    { name: 'name', type: 'string', required: true, desc: 'Bucket name, unique per vendor. Lowercase letters/digits/hyphens, must start with a letter or digit (^[a-z0-9][a-z0-9-]{0,62}$). A matching folder is created at /var/www/vendors/<username>/<name>/.' },
    { name: 'description', type: 'string', desc: 'Optional, ≤ 500 chars.' },
    { name: 'isPublic', type: 'boolean', desc: 'Optional. Marks the bucket public. Default false.' },
    { name: 'settings.allowedMimeTypes', type: 'string[]', desc: 'Optional allow-list of MIME types. Empty/omitted = any type allowed.' },
    { name: 'settings.maxFileSizeBytes', type: 'integer', desc: 'Optional per-file size cap in bytes. 0 or omitted = no per-bucket cap (the plan/global cap still applies).' }
  ],
  'buckets-update': [
    { name: 'name', type: 'string', desc: 'New name (same rules as create). All fields are optional — send only what you want to change.' },
    { name: 'description', type: 'string', desc: 'Optional, ≤ 500 chars.' },
    { name: 'isPublic', type: 'boolean', desc: 'Optional.' },
    { name: 'settings.allowedMimeTypes', type: 'string[]', desc: 'Optional. Replaces the existing allow-list.' },
    { name: 'settings.maxFileSizeBytes', type: 'integer', desc: 'Optional. 0 = no cap.' }
  ],
  'folders-create': [
    { name: 'name', type: 'string', required: true, desc: 'Folder name, 1–255 chars. Unique within its parent.' },
    { name: 'parentId', type: 'string | null', desc: 'Parent folder id to nest under. null or omitted = bucket root.' }
  ],
  'folders-rename': [
    { name: 'name', type: 'string', required: true, desc: 'New folder name, 1–255 chars.' }
  ],
  'folders-move': [
    { name: 'parentId', type: 'string | null', required: true, desc: 'Target parent folder id (must be in the SAME bucket). null = move to the bucket root. Descendant paths re-compute automatically.' }
  ],
  // ---- Files ----
  'files-upload': [
    { name: 'file', type: 'file', required: true, form: true, desc: 'The file bytes (multipart/form-data field name "file").' },
    { name: 'path', type: 'string', form: true, desc: 'Server sub-folder inside the bucket for the File Manager mirror. Default "/". The file is written to /<bucket>/<path>/<filename> so it appears in the File Manager.' },
    { name: 'folderId', type: 'string | null', form: true, desc: 'Object-storage folder to file it under. null/omitted = bucket root. Independent of "path".' },
    { name: 'tags', type: 'string', form: true, desc: 'Optional comma-separated tags.' },
    { name: 'metadata', type: 'json string', form: true, desc: 'Optional JSON object (as a string) of custom metadata.' }
  ],
  'files-update': [
    { name: 'originalName', type: 'string', desc: 'Rename the file (1–255). All fields optional — send only what changes.' },
    { name: 'tags', type: 'string[]', desc: 'Replace the tag list.' },
    { name: 'metadata', type: 'object', desc: 'Replace custom metadata.' },
    { name: 'folderId', type: 'string | null', desc: 'Move the file to a folder in the SAME bucket. null = bucket root.' }
  ],
  'files-copy': [
    { name: 'folderId', type: 'string | null', desc: 'Destination folder (same bucket). null/omitted = bucket root.' },
    { name: 'name', type: 'string', desc: 'Name for the copy. Default "Copy of <original>".' }
  ],
  'files-content-put': [
    { name: 'content', type: 'string', required: true, desc: 'New UTF-8 text content, ≤ 5 MB. The file must be textual; the per-file size cap is enforced.' }
  ],
  'files-extract': [
    { name: 'folderId', type: 'string | null', desc: 'Folder to extract the archive into. null/omitted = bucket root. Guards: ≤ 500 MB zip, ≤ 2 GB uncompressed, no path traversal.' }
  ],
  'files-blank': [
    { name: 'name', type: 'string', required: true, desc: 'File name, 1–255 chars.' },
    { name: 'content', type: 'string', desc: 'Inline UTF-8 text, ≤ 5 MB. Default empty.' },
    { name: 'path', type: 'string', desc: 'Server sub-folder inside the bucket for the File Manager mirror. Default "/".' },
    { name: 'mimeType', type: 'string', desc: 'Optional content type. Inferred from the name when omitted.' },
    { name: 'folderId', type: 'string | null', desc: 'Object-storage folder. null/omitted = bucket root.' }
  ],
  'files-archive': [
    { name: 'name', type: 'string', desc: 'Name for the produced .zip. Default auto-generated.' },
    { name: 'fileIds', type: 'string[]', required: 'at least one of fileIds / folderIds', desc: 'Files to include (≤ 2000).' },
    { name: 'folderIds', type: 'string[]', required: 'at least one of fileIds / folderIds', desc: 'Folders to include recursively (≤ 200).' },
    { name: 'folderId', type: 'string | null', desc: 'Where to store the resulting .zip. null = bucket root. Total source ≤ 1 GB.' }
  ],
  // ---- Large uploads (multipart) ----
  'mp-init': [
    { name: 'bucketId', type: 'string', required: true, desc: '24-hex id of the destination bucket.' },
    { name: 'originalName', type: 'string', required: true, desc: 'File name, 1–255 chars.' },
    { name: 'mimeType', type: 'string', required: true, desc: 'Content type of the file.' },
    { name: 'sizeBytes', type: 'integer', desc: 'Optional declared size — quota and per-file/bucket caps are checked here (and authoritatively again on complete).' },
    { name: 'folderId', type: 'string | null', desc: 'Optional destination folder. null = bucket root.' }
  ],
  'mp-complete': [
    { name: 'parts', type: '{ PartNumber, ETag }[]', required: true, desc: 'Every uploaded part, from each "Upload a part" response. Order matters.' },
    { name: 'sizeBytes', type: 'integer', desc: 'Ignored if sent — the server reads the authoritative size from storage (HeadObject).' }
  ],
  // ---- Links ----
  'links-create': [
    { name: 'type', type: "'public' | 'temporary' | 'private'", required: true, desc: 'public → /p/<token> (anyone with the URL). temporary → /t/<token> (auto-expires). private → /d/<token> (needs a 3rd-party JWT).' },
    { name: 'expiresIn', type: 'integer (seconds)', required: 'required for temporary', desc: 'Lifetime, 60 … 315,360,000 (10 years). TEMPORARY links must set it. For public/private it is optional — but a link with NO expiresIn and NO neverExpire defaults to just 60 seconds.' },
    { name: 'neverExpire', type: 'boolean', required: 'not allowed for temporary', desc: 'Make a public/private link permanent. Rejected (400) for temporary links.' },
    { name: 'maxDownloads', type: 'integer | null', desc: 'Cap the total number of downloads; returns 410 once reached. Default unlimited.' },
    { name: 'password', type: 'string', desc: 'Optional, 4–100 chars. The downloader must send it via the x-link-password header (never the query string).' },
    { name: 'requiredScope', type: 'string', desc: 'PRIVATE links only — the JWT scope the caller must hold. Default "file:download".' }
  ],
  'links-reset': [
    { name: 'types', type: "('public'|'temporary'|'private')[]", desc: 'Only revoke these link types. Omit = revoke all active links for the file.' },
    { name: 'regenerate', type: 'boolean', desc: 'If true, create fresh links of the revoked types after revoking. Default false.' }
  ],
  // ---- File manager (jailed FS) ----
  'fs-op': [
    { name: 'action', type: "'mkdir'|'newfile'|'write'|'rename'|'delete'|'copy'|'chmod'|'zip'|'extract'|'hide'|'unhide'|'trash'|'restore'|'trash-purge'|'trash-empty'", required: true, desc: 'The filesystem operation. delete = permanent; trash = recoverable (moves to .trash); restore/trash-purge target a trash id; hide/unhide toggle a leading-dot name.' },
    { name: 'path', type: 'string', required: 'most actions (not restore/trash-purge/trash-empty)', desc: 'Target path, relative to your private folder (cannot escape it). Defaults to "/".' },
    { name: 'to', type: 'string', required: 'rename · copy · zip · extract', desc: 'Destination path for move/copy/zip/extract.' },
    { name: 'content', type: 'string', required: 'write · newfile', desc: 'File contents for write/newfile (≤ 2 MB).' },
    { name: 'mode', type: 'string', required: 'chmod', desc: 'Octal permission string, e.g. "644".' },
    { name: 'paths', type: 'string[]', required: 'zip', desc: 'Items to include in the archive (≤ 2000).' },
    { name: 'id', type: 'string', required: 'restore · trash-purge', desc: 'A trash entry id (from GET /fs?trash=1) to restore or permanently purge.' }
  ],
  'fs-upload': [
    { name: 'file', type: 'file', required: true, form: true, desc: 'The upload (multipart/form-data field "file").' },
    { name: 'path', type: 'string', form: true, desc: 'Full destination path (relative; may include sub-folders). Takes precedence over "dir".' },
    { name: 'dir', type: 'string', form: true, desc: 'Destination directory (relative). Default "/".' }
  ]
};

// ---- realtime event-type reference (GET /events) --------------------------
// The `type` field of every streamed / delta event is one of these audit
// actions. Drives the docs event-type table + the Postman/OpenAPI descriptions.
export interface EventTypeDef {
  type: string;
  desc: string;
}
export const EVENT_TYPE_GROUPS: { group: string; types: EventTypeDef[] }[] = [
  {
    group: 'Files',
    types: [
      { type: 'file.upload', desc: 'A file was uploaded to a bucket.' },
      { type: 'file.create', desc: 'A file was created from inline text (blank file).' },
      { type: 'file.update', desc: 'File metadata changed (rename, tags, move…).' },
      { type: 'file.edit', desc: 'A text file’s contents were overwritten.' },
      { type: 'file.copy', desc: 'A file was duplicated.' },
      { type: 'file.delete', desc: 'A file was moved to trash.' },
      { type: 'file.restore', desc: 'A trashed file was restored.' },
      { type: 'file.download', desc: 'A file was downloaded via the API.' },
      { type: 'file.hide', desc: 'A file was hidden.' },
      { type: 'file.unhide', desc: 'A file was un-hidden.' },
      { type: 'file.zip', desc: 'Files/folders were archived into a .zip.' },
      { type: 'file.extract', desc: 'A .zip was extracted into the bucket.' },
      { type: 'file.multipart.init', desc: 'A large (multipart) upload started.' },
      { type: 'file.multipart.complete', desc: 'A multipart upload finished — file is ready.' },
      { type: 'file.multipart.abort', desc: 'A multipart upload was aborted.' }
    ]
  },
  {
    group: 'Buckets',
    types: [
      { type: 'bucket.create', desc: 'A bucket was created.' },
      { type: 'bucket.update', desc: 'A bucket was renamed or reconfigured.' },
      { type: 'bucket.delete', desc: 'A bucket was deleted.' }
    ]
  },
  {
    group: 'Folders',
    types: [
      { type: 'folder.create', desc: 'A folder was created.' },
      { type: 'folder.update', desc: 'A folder was renamed or moved.' },
      { type: 'folder.delete', desc: 'A folder was deleted.' },
      { type: 'folder.hide', desc: 'A folder was hidden.' },
      { type: 'folder.unhide', desc: 'A folder was un-hidden.' }
    ]
  },
  {
    group: 'Share links',
    types: [
      { type: 'link.create', desc: 'A share link was created.' },
      { type: 'link.reset', desc: 'A file’s links were reset / regenerated.' },
      { type: 'link.revoke', desc: 'A share link was revoked.' },
      { type: 'link.download.public', desc: 'A public link was opened / downloaded.' },
      { type: 'link.download.temporary', desc: 'A temporary link was opened / downloaded.' },
      { type: 'link.download.private', desc: 'A private (JWT) link was opened / downloaded.' }
    ]
  },
  {
    group: 'File manager (jailed FS)',
    types: [
      { type: 'fs.mkdir', desc: 'A directory was created.' },
      { type: 'fs.newfile', desc: 'An empty file was created.' },
      { type: 'fs.write', desc: 'A file was written / edited.' },
      { type: 'fs.upload', desc: 'A file was uploaded into the file manager.' },
      { type: 'fs.rename', desc: 'An item was renamed / moved.' },
      { type: 'fs.copy', desc: 'An item was copied.' },
      { type: 'fs.delete', desc: 'An item was permanently deleted.' },
      { type: 'fs.trash', desc: 'An item was moved to the trash.' },
      { type: 'fs.restore', desc: 'An item was restored from the trash.' },
      { type: 'fs.chmod', desc: 'Permissions were changed.' },
      { type: 'fs.zip', desc: 'Items were compressed.' },
      { type: 'fs.extract', desc: 'A zip was extracted.' },
      { type: 'fs.hide', desc: 'An item was hidden.' },
      { type: 'fs.unhide', desc: 'An item was un-hidden.' }
    ]
  }
];

export const ALL_EVENT_TYPES: string[] = EVENT_TYPE_GROUPS.flatMap((g) => g.types.map((t) => t.type));

export const EVENT_SAMPLE = {
  id: '6a2e7012c12f65f87232a1f3',
  type: 'file.upload',
  vendorId: '6a2d7e0a626116c181d92a71',
  resourceType: 'file',
  resourceId: '6a2e70b4c12f65f87232a201',
  bucketId: '6a2e6fc6c12f65f87232a172',
  actorType: 'apikey',
  at: '2026-06-14T09:10:42.615Z'
};

/** Reference text appended to the Postman/OpenAPI description of the feed. */
export function eventsReferenceText(): string {
  const lines = EVENT_TYPE_GROUPS.map((g) => `• ${g.group}: ${g.types.map((t) => t.type).join(', ')}`);
  return (
    `\n\nAlso available over WebSocket (same events, same API key): wss://<host>/api/v1/ws — see the Integration Guide.` +
    `\n\nEvent payload example:\n${JSON.stringify(EVENT_SAMPLE, null, 2)}\n\nEvent types (the \`type\` field):\n${lines.join('\n')}`
  );
}

// ---- generators -----------------------------------------------------------

/** Human label for a param's requirement: required · optional · or a note. */
export function paramRequirement(p: ApiBodyParam): string {
  if (p.required === true) return 'required';
  if (typeof p.required === 'string') return p.required;
  return 'optional';
}

/** Markdown bullet list of an endpoint's body/form fields (for Postman/OpenAPI text). */
function bodyParamMarkdown(id: string): string {
  const fields = ENDPOINT_BODY_PARAMS[id];
  if (!fields || !fields.length) return '';
  const heading = fields[0].form ? 'Form fields (multipart/form-data):' : 'Body fields:';
  const lines = fields.map((f) => `- \`${f.name}\` (${f.type}, ${paramRequirement(f)}) — ${f.desc}`);
  return `\n\n${heading}\n${lines.join('\n')}`;
}

/** Map a catalog type string to a loose OpenAPI schema for a property. */
function oaPropSchema(p: ApiBodyParam): Record<string, unknown> {
  const base = p.type.replace(/\s*\|\s*null\s*$/, '').trim();
  let schema: Record<string, unknown>;
  if (base.endsWith('[]')) schema = { type: 'array', items: { type: 'string' } };
  else if (base.startsWith('{')) schema = { type: 'array', items: { type: 'object' } };
  else if (/^integer/.test(base)) schema = { type: 'integer' };
  else if (base === 'boolean') schema = { type: 'boolean' };
  else if (base === 'object' || base === 'json string') schema = { type: 'object' };
  else if (base === 'file') schema = { type: 'string', format: 'binary' };
  else schema = { type: 'string' };
  const note = typeof p.required === 'string' ? `${p.desc} (${p.required})` : p.desc;
  return { ...schema, description: note };
}

export function curlFor(ep: ApiEndpoint, baseUrl: string, token: string): string {
  const url = `${baseUrl}${ep.path}`;
  // WebSocket endpoints aren't curl-able — show a wscat example instead.
  if (ep.websocket) {
    const wssUrl = url.replace(/^http/i, 'ws');
    return [`wscat -c "${wssUrl}" \\`, `  -H "Authorization: Bearer ${token || '<TOKEN>'}"`].join('\n');
  }
  // -N (no buffering) for an SSE stream so frames print as they arrive.
  const lines = [`curl -X ${ep.method}${ep.streaming ? ' -N' : ''} "${url}"`];
  if (ep.auth !== 'public' && ep.auth !== 'webhook') {
    lines.push(`  -H "Authorization: Bearer ${token || '<TOKEN>'}"`);
  }
  if (ep.streaming) {
    lines.push('  -H "Accept: text/event-stream"');
  }
  if (ep.multipart) {
    lines.push('  -F "file=@/path/to/file.pdf"');
  } else if (ep.body) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${JSON.stringify(ep.body)}'`);
  }
  return lines.join(' \\\n');
}

/** Build a Postman v2.1 collection from the catalog (descriptions + path vars). */
export function postmanCollection(baseUrl: string, token: string) {
  return {
    info: {
      name: 'BetaZen CDN — File Manager API',
      description:
        'Multi-tenant file manager API. Auth: send `Authorization: Bearer {{token}}` (an API key `fmsk_…` or a session/3rd-party JWT). Set the `baseUrl` and `token` collection variables, then run any request. Generated from the live API catalog.',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] },
    variable: [
      { key: 'baseUrl', value: baseUrl, type: 'string' },
      { key: 'token', value: token || 'fmsk_xxx', type: 'string' }
    ],
    item: VENDOR_API_GROUPS.map((g) => ({
      name: g.name,
      description: g.blurb,
      // WebSocket endpoints can't be modelled as HTTP requests — they're
      // documented in the guide and the docs explorer instead.
      item: g.endpoints.filter((ep) => !ep.websocket).map((ep) => {
        const segments = ep.path.replace(/^\//, '').split('/');
        const headers: Array<Record<string, string>> = [];
        if (ep.auth !== 'public' && ep.auth !== 'webhook') {
          headers.push({ key: 'Authorization', value: 'Bearer {{token}}' });
        }
        if (ep.body && !ep.multipart) headers.push({ key: 'Content-Type', value: 'application/json' });
        if (ep.streaming) headers.push({ key: 'Accept', value: 'text/event-stream' });
        const req: Record<string, unknown> = {
          method: ep.method,
          description:
            ep.description +
            (ENDPOINT_SCOPE[ep.id] ? `\n\nAPI-key scope required: ${ENDPOINT_SCOPE[ep.id]}` : '') +
            bodyParamMarkdown(ep.id) +
            (ep.streaming ? eventsReferenceText() : ''),
          header: headers,
          url: {
            raw: `{{baseUrl}}${ep.path}`,
            host: ['{{baseUrl}}'],
            path: segments,
            ...(ep.pathParams && ep.pathParams.length
              ? {
                  variable: ep.pathParams.map((pp) => ({
                    key: pp.name,
                    value: `<${pp.name}>`,
                    description: pp.desc
                  }))
                }
              : {}),
            ...(ep.query && ep.query.length
              ? { query: ep.query.map((q) => ({ key: q.name, value: '', description: q.desc, disabled: true })) }
              : {})
          }
        };
        if (ep.multipart) {
          const fields = ENDPOINT_BODY_PARAMS[ep.id];
          const formdata: Record<string, unknown>[] =
            fields && fields.length
              ? fields.map((f) =>
                  f.type === 'file'
                    ? { key: f.name, type: 'file', src: [], description: f.desc }
                    : {
                        key: f.name,
                        value: '',
                        type: 'text',
                        description: `${f.desc} [${paramRequirement(f)}]`,
                        disabled: f.required !== true
                      }
                )
              : [{ key: 'file', type: 'file', src: [] }];
          req.body = { mode: 'formdata', formdata };
        } else if (ep.body) {
          req.body = {
            mode: 'raw',
            raw: JSON.stringify(ep.body, null, 2),
            options: { raw: { language: 'json' } }
          };
        }
        return { name: `${ep.method} ${ep.summary}`, request: req };
      })
    }))
  };
}

/** Build an OpenAPI 3.0.3 document from the same catalog. */
export function openApiSpec(appUrl: string, sessionCookieName: string) {
  const paths: Record<string, any> = {};
  for (const ep of VENDOR_API_ENDPOINTS) {
    // Convert ":param" → "{param}" for OpenAPI path templating.
    const oaPath = ep.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    paths[oaPath] = paths[oaPath] || {};
    const op: any = {
      tags: [API_GROUPS.find((g) => g.endpoints.includes(ep))?.name || 'API'],
      summary: ep.summary,
      description:
        ep.description +
        (ENDPOINT_SCOPE[ep.id] ? ` (API-key scope: ${ENDPOINT_SCOPE[ep.id]})` : '') +
        (ep.streaming ? eventsReferenceText() : ''),
      operationId: ep.id,
      security: ep.auth === 'public' || ep.auth === 'webhook' ? [] : [{ bearer: [] }, { cookie: [] }]
    };
    if (ENDPOINT_SCOPE[ep.id]) op['x-required-scope'] = ENDPOINT_SCOPE[ep.id];
    const params: any[] = [];
    for (const pp of ep.pathParams || []) {
      params.push({ name: pp.name, in: 'path', required: true, description: pp.desc, schema: { type: 'string' } });
    }
    for (const q of ep.query || []) {
      params.push({ name: q.name, in: 'query', required: !!q.required, description: q.desc, schema: { type: 'string' } });
    }
    if (params.length) op.parameters = params;
    const fields = ENDPOINT_BODY_PARAMS[ep.id];
    if (ep.multipart) {
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      for (const f of fields || []) {
        properties[f.name] = oaPropSchema(f);
        if (f.required === true) required.push(f.name);
      }
      if (!properties.file) properties.file = { type: 'string', format: 'binary' };
      const schema: Record<string, unknown> = { type: 'object', properties };
      if (required.length) schema.required = required;
      op.requestBody = { required: true, content: { 'multipart/form-data': { schema } } };
    } else if (ep.body || fields) {
      const properties: Record<string, unknown> = {};
      const required: string[] = [];
      for (const f of fields || []) {
        properties[f.name] = oaPropSchema(f);
        if (f.required === true) required.push(f.name);
      }
      const schema: Record<string, unknown> = { type: 'object' };
      if (Object.keys(properties).length) schema.properties = properties;
      if (required.length) schema.required = required;
      if (ep.body) schema.example = ep.body;
      op.requestBody = { required: ep.method !== 'GET', content: { 'application/json': { schema } } };
    }
    op.responses = { '200': { description: 'OK' }, '400': { description: 'Bad request' }, '401': { description: 'Unauthorized' } };
    if (ep.websocket) {
      // A WebSocket upgrade — not a normal HTTP operation. Document it as such.
      op['x-websocket'] = true;
      op['x-websocket-url'] = `${appUrl.replace(/^http/i, 'ws')}${API_BASE}${ep.path}`;
      delete op.requestBody;
      op.responses = {
        '101': { description: 'Switching Protocols — WebSocket established. Server then pushes JSON event messages.' },
        '401': { description: 'Unauthorized — missing/invalid API key or events:subscribe scope.' }
      };
    } else if (ep.streaming) {
      // SSE stream by default; JSON delta when ?since is set.
      op.responses['200'] = {
        description: 'SSE stream (text/event-stream) of events — or a JSON delta when ?since is set.',
        content: {
          'text/event-stream': {
            schema: { type: 'string' },
            example: `retry: 5000\n: connected\n\nid: ${EVENT_SAMPLE.id}\nevent: ${EVENT_SAMPLE.type}\ndata: ${JSON.stringify(EVENT_SAMPLE)}\n\n`
          },
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                events: { type: 'array', items: { $ref: '#/components/schemas/Event' } },
                cursor: { type: 'string', nullable: true },
                count: { type: 'integer' }
              }
            }
          }
        }
      };
    }
    paths[oaPath][ep.method.toLowerCase()] = op;
  }
  return {
    openapi: '3.0.3',
    info: {
      title: 'BetaZen CDN — File Manager API',
      version: '1.1.0',
      description:
        'Multi-tenant file manager. Authenticate with `Authorization: Bearer fmsk_…` (API key), a session cookie (UI), or a 3rd-party JWT for private downloads.'
    },
    servers: [{ url: appUrl + API_BASE }, { url: appUrl, description: 'Site root (shareable /p /t /d URLs)' }],
    components: {
      securitySchemes: {
        bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'fmsk_xxx | jwt' },
        cookie: { type: 'apiKey', in: 'cookie', name: sessionCookieName }
      },
      schemas: {
        Event: {
          type: 'object',
          description: 'A realtime feed event (GET /events).',
          properties: {
            id: { type: 'string', description: 'Event id — also the resume/?since cursor.' },
            type: { type: 'string', enum: ALL_EVENT_TYPES, description: 'The kind of event.' },
            vendorId: { type: 'string' },
            resourceType: { type: 'string', nullable: true },
            resourceId: { type: 'string', nullable: true },
            bucketId: { type: 'string', nullable: true },
            actorType: { type: 'string', enum: ['apikey', 'user', 'system'] },
            at: { type: 'string', format: 'date-time' }
          },
          example: EVENT_SAMPLE
        }
      }
    },
    security: [{ bearer: [] }, { cookie: [] }],
    tags: VENDOR_API_GROUPS.map((g) => ({ name: g.name, description: g.blurb })),
    paths
  };
}
