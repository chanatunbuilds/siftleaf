# Semantic mode

Use `clean(html, { mode: 'semantic', url })`, Python `clean(html, mode="semantic", url=url)`, or `npx siftleaf --semantic --url https://example.org/ page.html` from this checkout. Try **Semantic** in the [playground](https://chanatunbuilds.github.io/siftleaf/). Available in npm and PyPI packages starting with 1.1.0.

The existing relationship-aware cleaner filters the page first. A second parse builds metadata, headings, paragraphs, records, lists, key-value pairs, grids and literal blocks. Contextual rules remove utility links and short menus in page chrome while retaining meaningful links. No new classifier was trained. Metadata aliases with identical values collapse into one field. Distinct values survive as arrays. The serializer uses Markdown for simple structures and falls back to HTML for complex tables, nested articles and explicit references. The output is untrusted extraction input. It cannot tell whether a server-rendered number is an uninitialized placeholder.

## Regression panel

On a single capture of chanatun.com, Hybrid used 1,125 tokens, Compact Hybrid 863, Semantic 557 and Defuddle Markdown 299. Semantic removed all 13 opening div tags and kept the LinkedIn, Google Scholar and gearbox details. Defuddle omitted those details.

| Pipeline | Tokens | Strict / adjusted facts of 396 | Exact / alias fields of 264 | Clean median / p95 ms | End-to-end median / p95 s |
|---|---:|---:|---:|---:|---:|
| Hybrid | 240,620 | 396 / 396 | 243 / 245 | 4.79 / 12.16 | 6.188 / 11.966 |
| Compact Hybrid | 221,072 | 378 / 396 | 241 / 243 | 3.83 / 11.09 | 6.382 / 11.599 |
| Semantic | 197,016 | 381 / 396 | 239 / 241 | 7.70 / 16.38 | 5.912 / 11.291 |
| Defuddle Markdown with frontmatter | 144,005 | 317 / 333 | 192 / 194 | 187.96 / 491.38 | — |

| Pipeline | Adjusted facts per 1,000 tokens | Extra labeled phrase occurrences | Token difference after stripping HTML tags |
|---|---:|---:|---:|
| Hybrid | 1.64 | 4 | 97,514 |
| Compact Hybrid | 1.79 | 16 | 70,221 |
| Semantic | 2.00 | 19 | 38,099 |
| Defuddle Markdown | 2.31 | 12 | 7,770 |

Hybrid remains the default. Semantic lost four exact fields against Hybrid and repeated more labeled phrases. It recovered 47 more exact fields than Defuddle at a cost of 53,011 more input tokens. Generic layout removal does not guarantee a correct association between every fact and its entity.

The 132 fixed captures are a reused regression panel. Raw HTML after script and style removal used 459,561 cl100k_base tokens. Strict matching removes link destinations and checks whitespace-normalized body text. Adjusted matching also accepts matches after removing paired emphasis and code markers. Repeats count extra occurrences of the labeled phrases in that normalized text. The tag difference retokenizes after removing tag-shaped syntax, including some useful structure and possibly literal examples. Density depends on label coverage.

Qwen2.5 7B Q4_K_M ran locally on an RTX 3050 Laptop GPU with 18 GPU layers, 12,288 context, greedy constrained JSON, seed 42 and a 128-token response cap. Each page supplied two field descriptions. The runner checked that the full prompt remained in context. We verified page IDs and prompt hashes for all four pipelines. Hybrid and Compact Hybrid use earlier extraction runs. Semantic and Defuddle ran separately on the same captures. Treat timing differences as descriptive. Cleaning times are single-pass diagnostics, including JSDOM for Defuddle. End-to-end begins with HTML in memory and ends at parsed JSON with a warm model. Defuddle Markdown was precomputed, so only the extraction step was timed at 5.043 / 10.264 seconds median / p95 versus 5.897 / 11.264 for Semantic excluding cleaning. Times are truncated.

## Synthetic checks

| Pipeline | Tokens | Fact values | Key and value on same row | Boilerplate retained |
|---|---:|---:|---:|---:|
| Hybrid | 1,271 | 75/75 | 39/39 | 21/21 |
| Compact Hybrid | 1,112 | 75/75 | 39/39 | 21/21 |
| Semantic | 807 | 75/75 | 39/39 | 9/21 |
| Defuddle Markdown | 1,054 | 75/75 | 29/39 | 0/21 |

These 12 authored examples were used during development. Key-before-value on one line or HTML row is a proxy. It penalizes valid multiline output and does not measure downstream understanding. Boilerplate annotations are subjective. The real captures lack these labels.

## Reproduce the public checks

Run from the repository root with Node 24 or newer. Comparator dependencies stay outside the package.

```sh
npm ci
npm test
node semantic/benchmark.mjs
deps=$(mktemp -d)
npm install --prefix "$deps" defuddle@0.19.13 jsdom@31.3.0
DEFUDDLE_DIR="$deps" node semantic/benchmark.mjs
```

Supply a local JSON array matching [fixtures](semantic/fixtures.json) as the first argument to benchmark other pages. The comparator uses Defuddle's Markdown option and CLI frontmatter formatter. The public script measures representation quality. The private captures, field labels and GPU run are not distributed.

## Navigation and link experiment

The candidate normalized duplicate navigation destinations, guarded repeated links in separate records, shortened links relative to the effective base and shared long destinations through Markdown reference definitions. We kept the previous Semantic renderer. Saving 1,440 tokens across 132 pages cost two correct fields and showed no speed advantage.

| Semantic renderer | cl100k_base tokens | Strict / adjusted facts | Exact / alias fields | Cleaning median / p95 ms | Warm end-to-end median / p95 s on 81 changed pages |
|---|---:|---:|---:|---:|---:|
| Previous | 197,016 | 381 / 396 | 239 / 241 | 7.41 / 19.23 | 6.022 / 11.291 |
| Candidate | 195,576 | 381 / 396 | 237 / 239 | 7.71 / 19.96 | 6.126 / 11.332 |

The same Qwen setup ran all 81 changed prompts. We reused 51 unchanged responses after matching page IDs and full prompt hashes. Timing compares the changed subset with its earlier run, so small differences could reflect machine load. Cleaning used three alternating passes after warmup across all 132 pages. The scorer ignored generated reference definitions and retained link labels. The two field losses occurred on groovy-lang.org and sysprogs.com. These scores do not isolate which change caused either miss.

Output shrank on 38 pages, grew on 36 and had equal token counts on 58. The chanatun.com capture went from 557 to 556. The synthetic panel stayed at 807 tokens, 75/75 facts and 39/39 relationships.

## Region filtering experiment

We tested removing clusters of generic same-site links in navigation, headers and footers when the page also contained substantive content. The filter protected structured regions, descriptive text, external profiles and pricing links. It changed only 3 of 132 prompts. Qwen reran those three in full and scored all six fields correctly before and after. The other 129 responses matched by page ID and prompt hash.

Output fell from 197,016 to 196,936 tokens. Strict and adjusted retention stayed at 381 and 396 of 396. Exact and alias scores stayed at 239 and 241 of 264. Three changed pages are too few to claim a speed difference. The 80-token saving did not justify removing potentially useful destinations, so we kept the existing renderer.

[Public 35-page comparison](https://github.com/chanatunbuilds/html-cleaner-benchmark). On 35 public pages, Siftleaf Hybrid kept 174 of 175 labeled strings and cleaned fastest at 20 ms median. It also produced the longest output among the cleaners. Across three Qwen2.5 models, the benchmark recorded 188 of 315 exact answers with Hybrid, 215 with Defuddle and 218 with Readability text. Check context limits on long pages. The earlier 132-site panel used different inputs and scoring.
