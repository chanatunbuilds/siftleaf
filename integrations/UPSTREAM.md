# Upstream status and next steps

Checked 2026-12-31. No package or pull request has been submitted upstream.
Recheck each policy before acting.

| Project | Contribution route | Recommendation |
| --- | --- | --- |
| Vercel AI SDK | [Issue first](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md); community integrations are welcome. [Tool registry](https://github.com/vercel/ai/blob/main/contributing/add-new-tool-to-registry.md) needs a published npm package and docs. | [Commented](https://github.com/vercel/ai/issues/25738#issuecomment-8263285441) on #25738; wait for a maintainer. Publish a package only if people ask. |
| LlamaIndex | [No new integration packages](https://github.com/run-llama/llama_index/blob/main/CONTRIBUTING.md) in the repository; publish your own on PyPI. AI use must be disclosed. | Package as `llama-index-readers-siftleaf` if wanted. No upstream PR. |
| LangChain | [Standalone package, then a docs listing issue](https://docs.langchain.com/oss/python/contributing/publish-langchain). Document transformers are listed as [not wanted](https://docs.langchain.com/oss/python/contributing/integrations-langchain). | Do not submit. Keep the example here. |
| Browser Use | [Pull requests](https://docs.browser-use.com/development/contribution-guide). The system prompt is benchmarked. The repository's integration examples link no longer resolves. | Do not submit until a live-model run shows a benefit. |
| Scrapy | [Patches to Scrapy itself](https://docs.scrapy.org/en/master/contributing.html). A third-party cleaner pipeline belongs in its own package. | No submission. |
| Crawlee | Core pull requests; this recipe changes nothing in Crawlee. | No submission. |

Searches of each repository's issues and pull requests found no mention of
Siftleaf.
