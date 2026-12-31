# Upstream status and next steps

Checked 2026-12-31. **Nothing has been submitted or published.** Recheck each
policy before acting.

| Project | Contribution route | Recommendation |
| --- | --- | --- |
| Vercel AI SDK | [Issue first](https://github.com/vercel/ai/blob/main/CONTRIBUTING.md); community integrations are welcome. [Tool registry](https://github.com/vercel/ai/blob/main/contributing/add-new-tool-to-registry.md) needs a published npm package and docs. | Comment on [#25738](https://github.com/vercel/ai/issues/25738) (draft below). Publish a package only if people ask. |
| LlamaIndex | [No new integration packages](https://github.com/run-llama/llama_index/blob/main/CONTRIBUTING.md) in the repository; publish your own on PyPI. AI use must be disclosed. | Package as `llama-index-readers-siftleaf` if wanted. No upstream PR. |
| LangChain | [Standalone package, then a docs listing issue](https://docs.langchain.com/oss/python/contributing/publish-langchain). Document transformers are listed as [not wanted](https://docs.langchain.com/oss/python/contributing/integrations-langchain). | Do not submit. Keep the example here. |
| Browser Use | [Pull requests](https://docs.browser-use.com/development/contribution-guide). The system prompt is benchmarked. The repository's integration examples link no longer resolves. | Do not submit until a live-model run shows a benefit. |
| Scrapy | [Patches to Scrapy itself](https://docs.scrapy.org/en/master/contributing.html). A third-party cleaner pipeline belongs in its own package. | No submission. |
| Crawlee | Core pull requests; this recipe changes nothing in Crawlee. | No submission. |

Searches of each repository's issues and pull requests found no mention of
Siftleaf.

## Draft comment for vercel/ai#25738

Not posted.

> Another data point for Path B, from the maintainer of Siftleaf (an MIT HTML
> cleaner), so weigh it with that in mind. Today a converter can be swapped in
> by wrapping `fetch` and relabelling HTML responses as `text/markdown`. It
> works, but the result loses the `title` field, reports the wrong
> `contentType`, and has to re-implement charset decoding and size limiting. An
> `htmlToMarkdown({ html, url })` option returning `{ title?, content }` would
> remove all of that without choosing a converter for everyone. Example:
> https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/ai-sdk
>
> (Written with AI assistance and checked against `@ai-sdk/tool-web-fetch`
> 2.0.23.)

The example link works only after this branch is on `main`.
