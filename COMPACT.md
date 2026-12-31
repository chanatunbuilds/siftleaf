# Compact mode regression study

Hybrid remains the default. Compact Hybrid used 19,548 fewer tokens than Hybrid and got two fewer exact fields right. Compact HTML matched the earlier HTML extraction total while reducing output by 16,742 tokens.

| Mode | cl100k_base tokens | Reduction | Strict facts | Clean median / p95 (ms) | Exact / semantic (of 264) | End-to-end median / p95 (s) |
|---|---:|---:|---:|---:|---:|---:|
| Hybrid | 240,620 | 47.64% | 396/396 | — | 243 / 245 | 6.188 / 11.966 |
| Previous Compact Hybrid | 226,719 | 50.66% | 377/396 | 3.165 / 9.572 | 239 / 241 | 6.118 / 11.674 |
| Compact Hybrid | 221,072 | 51.89% | 378/396 | 3.092 / 8.717 | 241 / 243 | 6.382 / 11.599 |
| HTML | 277,453 | 39.62% | 396/396 | — | 239 / 241 | 6.583 / 13.408 |
| Previous Compact HTML | 269,306 | 41.39% | 396/396 | 2.635 / 8.197 | — | — |
| Compact HTML | 260,711 | 43.26% | 396/396 | 2.463 / 8.328 | 239 / 241 | 6.687 / 12.854 |

Across all pages, opening div, meta, main, section, aside, footer, header and nav tags fell from 1,072 to 428 in Compact Hybrid and from 2,750 to 790 in Compact HTML. The cleaner preserves referenced elements and scoped records. Compact Hybrid writes descriptive metadata as key-value lines and merges matching title or description aliases. Compact HTML retains factual metadata tags.

The strict check removes Markdown link destinations before matching normalized text. Removing paired emphasis and inline code markers recovered the remaining 18 phrases in Compact Hybrid. Both new modes matched 396/396 after this additional check. The labels cover selected facts only. Both modes passed the separate relationship fixtures.

## Method

We reused 132 private captures for regression testing. The reference checkout was `969d6c4`. Both standard modes produced byte-identical output on every capture. The bundled parser produced 459,561 tokens after removing scripts and styles. Earlier reports used a different parser build. Cleaning times use six alternating passes after warmup. Values are truncated to the displayed precision.

Both new compact modes ran on every page in alternating order with Qwen2.5 7B Q4_K_M on an RTX 3050 Laptop GPU, 18 GPU layers, a 12,288-token context and greedy JSON decoding. All 264 results matched their page ID, mode and prompt hash. End-to-end time runs from in-memory HTML to parsed JSON with a warm model. Earlier modes use archived extraction runs. Timing differences across runs may reflect machine load. Previous Compact HTML had no complete extraction run.

## Compare locally

Install dependencies with `npm ci` and run `npm test`. To measure token counts and cleaner timings against the previous checkout on the six synthetic pages, run the following from the repository root.

```sh
base=$(mktemp -d)
git archive 969d6c4 | tar -x -C "$base"
ln -s "$PWD/node_modules" "$base/node_modules"
node compare.mjs "$base/index.js" eval.json --previous-compact
```

Pass an optional second argument with a JSON array of local pages, each containing strings named `html` and `url`. Omit `--previous-compact` to compare baseline Hybrid and HTML against the corresponding compact modes. It does not redistribute captures or reproduce private extraction labels.

[Public 35-page comparison](https://github.com/chanatunbuilds/html-cleaner-benchmark). On 35 public pages, Siftleaf Hybrid kept 174 of 175 labeled strings and cleaned fastest at 20 ms median. It also produced the longest output among the cleaners. Across three Qwen2.5 models, the benchmark recorded 188 of 315 exact answers with Hybrid, 215 with Defuddle and 218 with Readability text. Check context limits on long pages. The earlier 132-site panel used different inputs and scoring.
