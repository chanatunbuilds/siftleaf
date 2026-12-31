# Crawlee integration

These recipes clean each fetched page locally with the published Siftleaf 1.1.0 package. They do not change Crawlee's crawl or browser behavior. Use `CheerioCrawler` for HTTP pages and `BeautifulSoupCrawler` for Python; for rendered pages, pass the final rendered HTML to Siftleaf in your own handler.

## JavaScript

Use Node.js 24 or newer. The example pins patched versions of domutils, css-what and parse5 through npm overrides. From this directory, install the isolated dependencies with `npm ci`. The helper requires an `onPage` callback:

```js
import { createCleanerCrawler } from './js/clean.js'

const crawler = createCleanerCrawler({
  async onPage({ url, input }) {
    console.log(url, input)
  },
})
await crawler.run(['https://example.org/'])
```

`input` is Siftleaf's hybrid Markdown/HTML output, with links resolved against the final response URL. Non-HTML responses that Crawlee accepts, such as JSON, are passed through unchanged. The helper's callback runs once for each successful Crawlee request.

## Python

Create an environment and install pinned dependencies:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r python/requirements.txt
```

Reuse one Siftleaf worker for the crawl:

```python
import asyncio
from crawlee.crawlers import BeautifulSoupCrawler
from siftleaf import Cleaner
from python.clean import make_request_handler

async def main():
    with Cleaner() as cleaner:
        crawler = BeautifulSoupCrawler(
            request_handler=make_request_handler(
                lambda page: print(page['url'], page['input']), cleaner
            )
        )
        await crawler.run(['https://example.org/'])

asyncio.run(main())
```

## Offline fixture tests

The tests start loopback-only fixture servers and run actual Crawlee crawlers. They make no external requests.

```sh
npm test
.venv/bin/python -m unittest discover -s python -p 'test_*.py'
```
