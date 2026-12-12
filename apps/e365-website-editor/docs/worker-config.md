# Historical: Cloudflare drafts worker

> Superseded by `docs/sharepoint-config.md`. Drafts now live in a SharePoint
> document library behind the SWA managed function in `api/`; the Cloudflare
> worker and the `contentdrafts` container are being retired.

Deployment cancelled — nothing was changed. The Worker is still running the `Hello World!` stub.

**What I found:** the bindings are already fully wired on `e365-drafts` — `AZURE_STORAGE_ACCOUNT=e365webstorage`, `AZURE_CONTAINER=contentdrafts`, the `AZURE_SAS_TOKEN` secret, plus `ALLOWED_ORIGINS` and `CACHE_CONTROL`. Only the code is missing, so requests to `drafts.365evergreen.com` return "Hello World!" instead of your blobs.

**What the deploy would have done:** replaced the stub with a proxy that maps the request path to a blob in `contentdrafts`, fetches it from `https://e365webstorage.blob.core.windows.net/contentdrafts/...` using the SAS token server-side, and streams it back with CORS restricted to your four origins, `Cache-Control` from your binding, `X-Robots-Tag: noindex`, and pass-through of `Range` / `ETag` / `304`. It also adds `/__healthz` for a wiring check, and falls back to `<path>.html` then `404.html` on a miss. All existing bindings are preserved.

The source is saved at `/workspace/e365-drafts/src/index.js` if you'd rather review it before it goes live.

A few things worth deciding before it ships:

- **Auth** — `ENTRA_CLIENT_ID` and `ENTRA_TENANT_ID` are bound but the code doesn't use them, so the container would be publicly readable to anyone who knows the URL. Should I gate it behind Entra ID token validation?
- **SPA fallback** — currently a miss tries `<path>.html` then `404.html`. If this is a single-page app, you may want a fallback to `index.html` instead.
- **SAS expiry** — worth confirming the token is long-lived, since an expired SAS turns every request into a 502.

Want me to re-deploy as-is, adjust any of the above first, or just hand you the `wrangler deploy` command to run yourself?