# Siftleaf

**Turn HTML into compact input for an LLM.** Siftleaf removes page clutter while keeping the context that tells a model which price belongs to which plan, which header describes a table cell, or which footnote qualifies a claim.

It runs locally on a CPU using Node.js. No browser, API key, GPU, or model download is needed for cleaning. You supply the HTML and send the cleaned text to your own extractor.

[Quick start](#quick-start) · [JavaScript API](#javascript-api) · [Benchmarks](#benchmarks) · [Local benchmark](#local-benchmark)

## Quick start

From a checkout of this repository, using Node.js 26 and npm:

```sh
npm ci --omit=dev
printf '%s' \
  '<h2 class="title">Team</h2>' \
  '<p data-id="42">$29 per month</p>' \
  '<ul><li>5 seats</li><li>Unlimited exports</li></ul>' \
  '<p hidden>Old price $19</p>' \
  '<a href="https://example.org/terms?utm_source=ad">Billing terms</a>' \
  '<script>track()</script>' | node cli.js --url https://example.org/plans
```

Siftleaf returns this text.

```md
## Team

$29 per month

- 5 seats
- Unlimited exports
[Billing terms](/terms)
```

The **hybrid** default uses Markdown for simple blocks and keeps HTML when structure carries meaning. A table can still have `rowspan`, `colspan`, and explicit header references. A footnote can still point to its target. The downstream model decides which fields to extract.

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

Both functions are synchronous and return strings. Use `mode: 'hybrid'` (default), `'html'`, or `'rules'`. The older `'binding'` name aliases HTML mode. Passing a legacy option such as `links`, `tables`, `keep`, `lenient`, or `classify` to `clean` without a mode selects the rules cleaner.

## What survives cleaning?

- **Content and relationships.** Headings, lists, code, links, dates, tables, footnotes, labels, and microdata groups. Passing a page URL enables compact links. Without a known base, links remain HTML.
- **Metadata.** Canonical URLs, Open Graph tags, and JSON-LD. JSON-LD becomes escaped text in a `pre` element.
- **Less clutter.** Cheerio parses the input without executing scripts. Rules remove scripts, styles, SVGs, comments, common tracking parameters, and explicitly hidden content. A [small bundled classifier](reward/features.mjs) helps simplify formatting and repeated navigation. Some navigation moves to the end.

Siftleaf cannot see content loaded later by JavaScript or compute visibility from external CSS. Supply rendered HTML if needed. **Treat the output as untrusted input.** It may contain misleading instructions or unsafe links. Keep it separate from model instructions and never inject it directly into a live page.

## Security and maintenance

This is a research release with no guaranteed updates or security fixes. The locked HTML parsing dependencies have [known denial-of-service risks](https://github.com/advisories/GHSA-wp8c-jm64-5g84). For untrusted pages, limit input size and run cleaning in a separate process with memory and time limits. Review dependency advisories before deploying a service.

## Benchmarks

These are historical aggregate results. The source pages, per-site labels, extraction logs and original training records are excluded from this release. The full study cannot be reproduced from this checkout alone.

On **132 real sites**, the default used **47.18% fewer tokens** than HTML already stripped of scripts and styles. It retained **396 of 396 labeled strings**. That measures presence, so we also asked Qwen2.5 7B Instruct to extract two fields per page from each pipeline's full output.

| Pipeline | Output tokens | Labeled strings | Exact fields | Fields with accepted variants |
| --- | ---: | ---: | ---: | ---: |
| HTML without scripts and styles | 459,150 | 396/396 | 233/264 | 235/264 |
| Mozilla Readability | 176,113 | 310/396 | 172/264 | 175/264 |
| Defuddle | 182,914 | 338/396 | 192/264 | 193/264 |
| Siftleaf rules | 229,395 | 382/396 | 237/264 | 239/264 |
| Siftleaf HTML | 277,453 | 396/396 | 239/264 | 241/264 |
| **Siftleaf hybrid** | **242,478** | **396/396** | **242/264** | **244/264** |

Readability and Defuddle produced shorter outputs. Siftleaf retained more of the checked facts on these pages. The tokenizer was `cl100k_base`. Exact scoring normalizes whitespace. The last column also allows predefined equivalents and limited punctuation differences.

The 115-site panel favors smaller static sites. The 17 larger layouts include tables, lists, and repeated cards. Labels were AI-generated without independent human review. These panels have been reused during development. A perfect string score cannot guarantee that every fact survived or that a model will associate it correctly.

## Local benchmark

Run `npm test` for the CLI, library and structure checks. Run `npm run bench` to compare token counts on [six fictional pages](eval.json) using the same tokenizer. This offline smoke test measures output size only. It does not run an LLM or recreate the 132-site study.

The cleaner includes the trained classifier weights and [feature definitions](reward/features.mjs). Training used block removal experiments with AI-labeled extraction targets. The release includes only synthetic examples and aggregate research results alongside the runtime and tests.

## License

[MIT](LICENSE)
