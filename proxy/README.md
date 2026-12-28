# Optional playground fetch Worker

Run `npx wrangler deploy` in this directory on a Workers Free account with a workers.dev subdomain. Set `endpoint` in `docs/app.js` to the deployed HTTPS URL ending in `/fetch`. Leave it empty for direct requests only. Test with `node --test proxy/worker.test.mjs` from the repository root.

The browser tries the target directly first. After a network or CORS failure, users can opt into sending the public URL (including query parameters) to the Worker. Never submit signed or private URLs. Pasted HTML, cleaning and token counts stay in the browser.

Only the playground origin may read responses. Origin checks are not authentication. The Worker limits requests per IP per Cloudflare location, accepts HTTPS domain names on port 443, follows up to three validated redirects and caps HTML at 2 MB and ten seconds. Keep it on Cloudflare public fetch without private network bindings. Hostname validation alone cannot prevent private DNS resolution on arbitrary servers. Do not run this proxy on a trusted network. The Worker returns bytes with no-store and nosniff, without upstream cookies or executable HTML. It does not render JavaScript.
