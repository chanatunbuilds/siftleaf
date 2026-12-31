# Siftleaf for the Vercel AI SDK

The AI SDK already has a first-party web fetch tool,
[`@ai-sdk/tool-web-fetch`](https://www.npmjs.com/package/@ai-sdk/tool-web-fetch),
which extracts the main content with Defuddle. Use it. Add `siftleafFetch` when
you need table relationships, footnotes and metadata that main-content
extraction can drop, and can spend more tokens on the rest of the page.

```sh
npm install
npm test
npm run example   # offline tool loop with a scripted model
```

```js
import { createWebFetchTool } from '@ai-sdk/tool-web-fetch'
import { siftleafFetch } from './siftleaf-fetch.js'

const webFetch = createWebFetchTool({ fetch: siftleafFetch() })
```

The wrapper cleans successful HTML responses and labels them `text/markdown`,
which the tool returns unchanged. URL validation, domain filters, redirects,
timeouts and pagination remain the tool's. On a server, wrap your guarded
transport: `siftleafFetch(guardedFetch)`.

Tested with `ai` 7.1.23, `@ai-sdk/tool-web-fetch` 2.0.23, Siftleaf 1.1.0 and
Node.js 26.

`package.json` overrides `domutils` and `css-what`. Without the override,
`npm audit` reports advisories in the tool's `linkedom` dependency tree. Copy
it into your project if that matters to you.

## Limitations

- `defuddleOptions` has no effect on wrapped pages.
- The result has no separate `title` field, and `contentType` reads
  `text/markdown`. A `<title>` element stays in the content.
- Cleaning is synchronous and runs on the CPU in your process. Lower
  `maxBytes` for untrusted pages. Pages over it skip Siftleaf.
- Pages without a `Content-Type` header skip Siftleaf.
- Siftleaf keeps navigation and boilerplate that Defuddle removes. In the
  [132-page comparison](../../README.md#benchmarks) it returned more tokens and
  more correct fields. That study did not test this tool, so measure your pages.
- JavaScript is not run. Output is untrusted data.
