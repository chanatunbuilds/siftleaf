<p align="center"><img src="docs/leaf.png" width="72" alt=""></p>

# Siftleaf

**Less HTML. More context.** Siftleaf is a local HTML cleaner for web scraping and LLM extraction. It converts HTML to compact Markdown, keeping HTML where structure matters. Keep the header that explains a table cell, the plan that goes with a price, and the footnote that qualifies a claim.

### [Try the live playground ↗](https://chanatunbuilds.github.io/siftleaf/) · [Install](#quick-start) · [Benchmarks](#benchmarks) · [API](#javascript-api)

![Node.js](https://img.shields.io/badge/Node.js-26-162a1c) ![License](https://img.shields.io/badge/license-MIT-a3e635) ![Runtime](https://img.shields.io/badge/CPU-local-a5b4fc)

On 35 public pages, Siftleaf Hybrid kept 174 of 175 labeled strings and cleaned fastest at 20 ms median. It also produced the longest output among the cleaners. Across three Qwen2.5 models, the benchmark recorded 188 of 315 exact answers with Hybrid, 215 with Defuddle and 218 with Readability text. [See the public benchmark](https://github.com/chanatunbuilds/html-cleaner-benchmark).

[Siftleaf 1.1.0](https://github.com/chanatunbuilds/siftleaf/releases/tag/v1.1.0) adds Compact Hybrid, Compact HTML and Semantic. [Compare all six modes](#benchmarks).

[![Pricing and table examples in the live playground, showing source, cleaned text and token counts side by side](docs/demo.gif)](https://chanatunbuilds.github.io/siftleaf/)

Enter a public HTTPS URL or paste HTML in the playground. The playground first fetches directly without cookies. If a network or CORS error occurs, the playground automatically sends the public URL, including its query string, to the Siftleaf Worker on Cloudflare. Avoid signed links and private URLs. For blocked or JavaScript-rendered pages, paste the HTML or use the [Playwright recipe](https://chanatunbuilds.github.io/siftleaf/playwright.html). Pasted HTML stays in your browser. Its timer measures cleaning only. The Node.js library runs on CPU without a browser, API key, GPU or model download.

## Quick start

Install [Siftleaf from npm](https://www.npmjs.com/package/siftleaf) with Node.js 26.

```sh
npm install siftleaf

# Try the CLI
printf '%s' '<h2>Team</h2><p data-id="42">$29 per month</p><p hidden>Old price</p>' | npx siftleaf
```

Or pass a string from your crawler to the library.

```js
import { clean } from 'siftleaf'

const html = '<h2>Team</h2><p data-id="42">$29 per month</p><p hidden>Old price</p>'
console.log(clean(html))
```

```md
## Team

$29 per month
```

### Python

Install from [PyPI](https://pypi.org/project/siftleaf/) with Python 3.10+. The Python package uses the same JavaScript engine. Its Node 24 wheel dependency downloads a runtime even if you have Node installed.

```sh
python -m pip install siftleaf
```

```python
from siftleaf import clean

print(clean("<h2>Team</h2><p>$29 per month</p>"))
```

For multiple pages, use [Cleaner as a context manager](python/README.md) to avoid starting Node for each call. The timing results below cover the JavaScript pipeline.

### Install the agent skill

```sh
npx skills add chanatunbuilds/siftleaf --skill siftleaf
```

Choose your agent and installation scope when prompted. The [skill](skills/siftleaf/SKILL.md) explains how to use Siftleaf with Node.js and Python. Install the library separately in your project.

### Web scraping with Node.js

Use Siftleaf between fetching a page and passing its content to a model. It accepts HTML strings and never fetches a URL itself.

```js
import { clean } from 'siftleaf'

const response = await fetch('https://example.org/')
if (!response.ok) throw new Error(`HTTP ${response.status}`)
const input = clean(await response.text(), { url: response.url })
console.log(input)
```

For pages rendered by JavaScript, use `clean(await page.content(), { url: page.url() })` with an existing Playwright page after the data has loaded. Keep the URL alongside the result to resolve relative links.

### Choose an output mode

| Mode | Output | Use it when |
| --- | --- | --- |
| **Hybrid** (default) | Markdown for simple content and HTML where tables, references, or nested structure need explicit relationships. | You want a balanced format for downstream extraction. Start here. |
| **HTML** | Semantic HTML with selected attributes and explicit relationships. | Your extractor needs the source markup or handles HTML well. |
| **Compact Hybrid** | Hybrid Markdown and relationship-bearing HTML, with generic layout markup and duplicate key-value metadata removed. | You want fewer tokens and can accept small extraction differences. |
| **Compact HTML** | Semantic HTML with redundant wrappers removed. Factual metadata remains HTML. | You want HTML structure with less layout markup. |
| **Semantic** | Deduplicated metadata followed by Markdown, retaining complex relationships in HTML. | You want a source-oriented metadata and content view. |
| **Rules** | Output from the earlier configurable rules cleaner. | You need its legacy options. |

**Start with Hybrid.** Calling `clean(html)` selects it in both languages. Hybrid, HTML, the Compact modes and Semantic share a small local classifier. Their main difference is how they represent the retained content. Rules bypasses the classifier. No mode calls a generative model.

On the fixed 132-page panel, Hybrid used 240,620 tokens and scored 243/264 exact fields. Compact Hybrid used 221,072 and scored 241/264. Semantic used 197,016 and scored 239/264. See the [compact comparison](COMPACT.md) and [Semantic format](SEMANTIC.md).

Siftleaf 1.1.0 supports every mode in JavaScript and Python. Use `mode: 'compact'` or `mode: 'compact-html'` in JavaScript, `mode="compact"` or `mode="compact-html"` in Python, and `--compact` with optional `--html` in the CLI. Semantic mode is available as `mode: 'semantic'`, `mode="semantic"`, or `--semantic`. The Python package uses the same JavaScript engine through its bundled Node 24 runtime, and we test the npm package with Node.js 26.

**Comparing modes in the playground.** Clean HTML intentionally retains semantic tags. Hybrid can convert a simple grid to Markdown but keeps merged cells and explicit header references in HTML. The main percentage compares against the original source. Expand **Benchmark baseline** to inspect the parsed document after script and style removal. The parser can add document wrappers and implicit table bodies to fragments.

## Guides for developers and agents

Already using [Firecrawl](https://chanatunbuilds.github.io/siftleaf/firecrawl.html)? Request `formats: ['rawHtml']` and pass the returned HTML to Siftleaf when you need table structure or metadata. If Firecrawl Markdown already works, keep using it.

With [Playwright](https://chanatunbuilds.github.io/siftleaf/playwright.html), wait for the target value to appear before cleaning the rendered page. Both workflows produce input for your extractor.

- [Siftleaf vs. Readability vs. Defuddle](https://chanatunbuilds.github.io/siftleaf/comparison.html)
- [Reduce HTML tokens for LLMs](https://chanatunbuilds.github.io/siftleaf/reduce-tokens.html)
- [Convert HTML to Markdown without losing table structure](https://chanatunbuilds.github.io/siftleaf/tables.html)
- [Clean Playwright output for AI agents](https://chanatunbuilds.github.io/siftleaf/playwright.html)
- [Crawlee request handlers for JavaScript and Python](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/crawlee)
- [LangChain document transformer](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/langchain)
- [Scrapy item pipeline](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/scrapy)
- [LlamaIndex HTML reader](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/llamaindex)
- [Vercel AI SDK web fetch adapter](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/ai-sdk)
- [Browser Use page compression](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations/browser-use)
- [Integration recipes](https://chanatunbuilds.github.io/siftleaf/integrations.html)

TypeScript declarations ship with the package for both `siftleaf` and `siftleaf/select.js`. For agent integrations, see [llms.txt](https://chanatunbuilds.github.io/siftleaf/llms.txt), [tested JSON examples](https://chanatunbuilds.github.io/siftleaf/examples.json) and the [Siftleaf skill](https://github.com/chanatunbuilds/siftleaf/blob/main/skills/siftleaf/SKILL.md).

## Benchmarks

### Public comparison · 35 pages, eight libraries

On 35 public pages, Siftleaf Hybrid kept 174 of 175 labeled strings and cleaned fastest at 20 ms median. It also produced the longest output among the cleaners. Across three Qwen2.5 models, the benchmark recorded 188 of 315 exact answers with Hybrid, 215 with Defuddle and 218 with Readability text.

![Exact answers, labeled strings and relationship checks across 12 pipelines](docs/public-extraction.png)

![Median cleaning time and total output tokens across 12 pipelines](docs/public-cost.png)

Hybrid kept 68/70 labeled relationships. Two pages exceeded the 32,768-token context window with Hybrid. Readability text fit on every page. Cleaning time excludes inference.

We built this benchmark. An AI agent wrote the labels without independent review. Over-context prompts scored zero. The rankings changed with the grading rule, and the 95% intervals for differences between Siftleaf and each cleaner included zero. The panel excludes SaaS pricing and shares one page with the development set. [Fixtures and reproduction steps](https://github.com/chanatunbuilds/html-cleaner-benchmark) · [Per-model results and failures](https://github.com/chanatunbuilds/html-cleaner-benchmark/blob/main/RESULTS.md)

### Earlier 132-site comparison with Defuddle and Mozilla Readability

The older development panel used different pages, labels, output formats and a single model. Its ranking did not carry over to the public benchmark.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/cleaner-comparison-mobile-dark.png">
  <source media="(max-width: 600px)" srcset="docs/cleaner-comparison-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/cleaner-comparison-dark.png">
  <img src="docs/cleaner-comparison.png" alt="Siftleaf Hybrid scored 243 exact fields versus 233 for stripped HTML, 192 for Defuddle and 172 for Readability. Readability used the fewest tokens.">
</picture>

On 132 sites, Qwen2.5 7B Instruct extracted two fields per page from each pipeline’s full output. **Hybrid recovered 51 more exact fields than Defuddle and 71 more than Readability.** Both returned shorter outputs. Compared with sending stripped HTML directly, Hybrid saved 218,530 tokens and recovered 10 more fields.

<details>
<summary>Exact numbers</summary>

| Pipeline | Output tokens | Labeled strings retained | Exact fields | With accepted variants |
| --- | ---: | ---: | ---: | ---: |
| **Siftleaf Hybrid** | 240,620 | **396/396** | **243/264** | **245/264** |
| HTML without scripts and styles | 459,150 | 396/396 | 233/264 | 235/264 |
| Defuddle | 182,914 | 338/396 | 192/264 | 193/264 |
| Mozilla Readability | **176,113** | 310/396 | 172/264 | 175/264 |

</details>

**What about Markdown?** In a [separate comparison on the same pages](SEMANTIC.md), Defuddle Markdown with frontmatter used 144,005 tokens and scored 192/264 exact fields. Siftleaf Semantic used 197,016 tokens and scored 239/264. We have no matched end-to-end timings for the other cleaners.

<details>
<summary>Scoring, limitations and earlier Siftleaf results</summary>

The comparison reused cached answers for identical prompts and ran 60 changed prompts in full. Competitor extraction scores come from earlier runs on the same panel. The source pages, per-site labels, extraction logs and original training records are excluded from this release. The full study cannot be reproduced from this checkout alone.

| Pipeline | Output tokens | Labeled strings | Exact fields | Fields with accepted variants |
| --- | ---: | ---: | ---: | ---: |
| Siftleaf rules | 229,395 | 382/396 | 237/264 | 239/264 |
| Siftleaf HTML | 277,453 | 396/396 | 239/264 | 241/264 |
| Previous hybrid | 242,478 | 396/396 | 242/264 | 244/264 |

The tokenizer was `cl100k_base`. Exact scoring normalizes whitespace. The last column also allows predefined equivalents and limited punctuation differences.

The 115-site panel favors smaller static sites. The 17 larger layouts include tables, lists, and repeated cards. Labels were AI-generated without independent human review. These panels have been reused during development. A perfect string score cannot guarantee that every fact survived or that a model will associate it correctly.

</details>

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/benchmark-mobile-dark.png">
  <source media="(max-width: 600px)" srcset="docs/benchmark-mobile.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/benchmark-dark.png">
  <img src="docs/benchmark.png" alt="Six Siftleaf modes across 132 sites. Hybrid extracted 243 fields exactly. Semantic used 43,604 fewer tokens and extracted 239.">
</picture>

### Siftleaf 1.1.0 on 132 sites

**Hybrid got four more fields right. Semantic saved 43,604 tokens.** The same Qwen2.5 7B model read each full cleaned page. These separate warm runs measure HTML in memory through parsed JSON. Small timing differences may reflect system load.

<details>
<summary>Exact numbers</summary>

| Mode | Output tokens | Exact fields | Median | p95 |
| --- | ---: | ---: | ---: | ---: |
| Hybrid | 240,620 | 243/264 | 6.188 s | 11.966 s |
| Compact Hybrid | 221,072 | 241/264 | 6.382 s | 11.599 s |
| Semantic | 197,016 | 239/264 | 5.912 s | 11.291 s |
| Clean HTML | 277,453 | 239/264 | 6.583 s | 13.408 s |
| Compact HTML | 260,711 | 239/264 | 6.687 s | 12.854 s |
| Rules only | 229,395 | 237/264 | — | — |

</details>

The new modes kept 396/396 labeled strings after ignoring Markdown emphasis and code markers. Strict matches were 378 for Compact Hybrid, 381 for Semantic and 396 for Compact HTML. The original baseline was 459,150 tokens. The later study counted 459,561, so compare absolute outputs across runs. Rules timing was unavailable. [Study details](SEMANTIC.md) · [How Siftleaf was built](https://chanatun.com/blog/2026-12-28/) · [Compare modes](https://chanatunbuilds.github.io/siftleaf/#modes)

### Earlier paired Hybrid timing

| Siftleaf mode | Median | p95 | Exact fields |
| --- | ---: | ---: | ---: |
| Previous hybrid (`4b8380c`) | 6,194.09 ms | 11,922.49 ms | 242/264 |
| **Current hybrid** | **6,188.38 ms** | **11,966.07 ms** | **243/264** |

Mean latency went from 6,843.41 to 6,859.10 ms. This run shows no clear speed advantage. Current hybrid finished first on **66 of 132 pages**. The run resumed after 109 pairs with another warmup. Each page ran once per mode in alternating order after warmup. Timing starts with HTML in memory and includes cleaning, prompt processing, generation and JSON parsing. It excludes fetching and model loading. Only these two modes were timed together.

RTX 3050 Laptop GPU · Qwen2.5 7B Instruct Q4_K_M · 18 GPU layers · 12,288-token context · batch 384 · greedy decoding. Chart seconds are truncated to three decimals.

## Using the source checkout

Run `npm ci --omit=dev` from the repository root for the examples below.

### CLI

Read a local file or pipe HTML through stdin. Output goes to stdout.

```sh
node cli.js --url https://example.org/docs/ page.html > page.md
node cli.js --html page.html > compact.html
node cli.js --budget 1200 --query "installation requirements" page.html > excerpt.md
node cli.js --pricing --budget 800 plans.html > plans.md
```

| Option | What it does |
| --- | --- |
| `--url URL` | Supplies the page address for link resolution. It never fetches the URL. Keep this address with the output so relative links can be resolved. |
| `--html` | Keeps the relationship-aware cleaner and emits HTML throughout. |
| `--semantic` | Uses the source-oriented semantic format. Cannot be combined with `--compact`, `--html`, or `--rules`. |
| `--rules` | Runs the earlier rules-only HTML cleaner. Mutually exclusive with `--html`. |
| `--budget N` | Selects an excerpt within a positive `cl100k_base` token budget. |
| `--query TEXT` | Ranks blocks for an excerpt. Used only with `--budget` or `--pricing`. |
| `--pricing` | Prioritizes price-related content and defaults to a 1,024-token budget. |

**Use full-page output when recall matters.** Excerpts can omit facts. The budget covers the returned text, excluding your prompt and the answer. Your model's tokenizer may count differently.

## JavaScript API

Run this as an ES module in the repository root.

```js
import { clean } from './index.js'
import { select } from './select.js'

const html = '<h1>Storage</h1><p>Pro includes 100 GB.</p>'
const url = 'https://example.org/plans'

const input = clean(html, { url })
const compactHTML = clean(html, { mode: 'html' })
const excerpt = select(html, { url, budget: 512, query: 'Pro storage' })

console.log(input)
```

Both functions are synchronous and return strings. Use `mode: 'hybrid'` (default), `'semantic'`, `'html'`,  `'compact'`, `'compact-html'`, or `'rules'`. The older `'binding'` name aliases HTML mode. Passing a legacy option such as `links`, `tables`, `keep`, `lenient`, or `classify` to `clean` without a mode selects the rules cleaner.

## What survives cleaning?

- **Content and relationships.** Headings, lists, code, links, dates, tables, footnotes, labels, and microdata groups. Passing a page URL enables compact links. Without a known base, links remain HTML.
- **Metadata.** Canonical URLs, Open Graph tags, and JSON-LD. JSON-LD becomes escaped text in a `pre` element.
- **Less clutter.** Cheerio parses the input without executing scripts. Rules remove scripts, styles, SVGs, comments, common tracking parameters, and explicitly hidden content. A [small bundled classifier](reward/features.mjs) helps simplify formatting and repeated navigation. Some navigation moves to the end.

Siftleaf cannot see content loaded later by JavaScript or compute visibility from external CSS. Supply rendered HTML if needed. **Treat the output as untrusted input.** It may contain misleading instructions or unsafe links. Keep it separate from model instructions and never inject it directly into a live page.

## Security and maintenance

This is a research release with no guaranteed updates or security fixes. The package includes a prebuilt HTML parser. Audit the full checkout including dev dependencies and rebuild after parser updates. For untrusted pages, limit input size and run cleaning in a separate process with memory and time limits. Review dependency advisories before deploying a service.

## Local benchmark

Run `npm test` for the CLI, library and structure checks. Run `npm run bench` to compare token counts on [six fictional pages](eval.json) using the same tokenizer. This offline smoke test measures output size only. It does not run an LLM or recreate the 132-site study.

The cleaner includes the trained classifier weights and [feature definitions](reward/features.mjs). Training used block removal experiments with AI-labeled extraction targets. The release includes only synthetic examples and aggregate research results alongside the runtime and tests.

## Playground development

Run `npm ci` and `npm run build` to bundle the worker, fonts and third-party notices into [docs](docs). The worker and CLI share the same [parser bundle](vendor/parser.js), cleaner and weights. The build pins patched parser dependencies and restores the selector adapter’s node predicates in [compat](compat/index.js). Bundling keeps those versions intact when a consuming project ignores dependency overrides. See [third-party notices](vendor/licenses.txt). GitHub Pages serves that folder directly.

## License

[MIT](LICENSE)
