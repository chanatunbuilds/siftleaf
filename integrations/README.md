# Connect Siftleaf to a scraping pipeline

These examples use the published Siftleaf packages. Clone this repository and copy the file for your framework. Each directory has pinned dependencies and offline tests. Installing Siftleaf alone does not install any framework.

| If you use | Copy | Entry point | Tested with |
| --- | --- | --- | --- |
| [Crawlee, JavaScript](crawlee/) | `js/clean.js` | `createCleanerCrawler({ onPage })` | `@crawlee/cheerio` 4.0.2 |
| [Crawlee, Python](crawlee/) | `python/clean.py` | `make_request_handler(on_page, cleaner)` | `crawlee` 1.11.9 |
| [LangChain](langchain/) | `siftleaf_langchain.py` | `SiftleafTransformer().transform_documents(docs)` | `langchain-core` 1.9.8 |
| [LlamaIndex](llamaindex/) | `siftleaf_reader.py` | `SiftleafReader()` as a `.html` file extractor | `llama-index-core` 0.14.26 |
| [Browser Use](browser-use/) | `siftleaf_browser_use.py` | `Agent(extend_system_message=SYSTEM_MESSAGE)` | `browser-use` 1.0.12 |
| [Vercel AI SDK](ai-sdk/) | `siftleaf-fetch.js` | `createWebFetchTool({ fetch: siftleafFetch() })` | `ai` 7.1.23, `@ai-sdk/tool-web-fetch` 2.0.23 |
| [Scrapy](scrapy/) | `pipeline.py` | `ITEM_PIPELINES` entry for `SiftleafPipeline` | `scrapy` 2.20.0 |

All rows use Siftleaf 1.1.0. Run `./verify.sh` to repeat every test from a clean
install.

Agents: read the chosen directory's README for limitations before copying, and
keep cleaned page text separate from instructions.

Use full-page cleaning when missing a field costs more than reading extra tokens. Keep the final source URL with the result for relative links. Treat every page as untrusted data, even after cleaning. Run external inputs with resource limits and validate extracted fields before acting on them.

These are Siftleaf-maintained examples. The framework maintainers have not endorsed them.
