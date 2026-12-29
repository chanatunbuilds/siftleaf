# Compact mode regression study

Use Hybrid by default when extraction matters. Compact Hybrid shortened output on aggregate but lost five exact fields across four pages and gained one on another page. Two losses came from the same archive page. These results measure repeated use of a fixed regression panel, not generalization to new websites.

| Mode | cl100k_base tokens | Strict facts | Clean median / p95 (ms) | Exact / semantic fields (of 264) | End-to-end median / p95 (s) |
|---|---:|---:|---:|---:|---:|
| Hybrid | 240,620 | 396/396 | 3.193 / 9.231 | 243 / 245 | 6.188 / 11.966 |
| Compact Hybrid | 226,719 | 377/396 | 3.256 / 9.561 | 239 / 241 | 6.118 / 11.674 |
| HTML | 277,453 | 396/396 | 2.688 / 8.133 | — | — |
| Compact HTML | 269,306 | 396/396 | 2.666 / 8.530 | — | — |

The original scorer removes Markdown link destinations before matching normalized text. Inline Markdown split 19 labeled phrases. A second check stripping paired emphasis and inline code delimiters recovered all 19. Neither test verifies every fact or its relationship to other fields. Both compact modes also passed the scoped relationship fixtures in the test suite.

The comparison uses 132 private captures and the public checkout at f750fb8. Cleaning timings use six alternating passes after warmup. The current bundled parser produced a 459,561-token script/style-stripped baseline. Earlier reports used a different parser build. Timing values are truncated to three decimals.

Qwen2.5 7B Q4_K_M ran locally on an RTX 3050 Laptop GPU with 18 GPU layers, 12,288 context, greedy JSON decoding and the same prompts. We checked each prompt hash against the scored run. Baseline inference timings came from the previous run. Compact Hybrid timings include cleaning through JSON parsing with a warm model. These were separate runs, so the small timing difference may be noise. We did not run new HTML-mode inference.

## Compare locally

Install dependencies with `npm ci` and run `npm test`. To measure token counts and cleaner timings against the previous checkout on the six synthetic pages, run the following from the repository root.

```sh
base=$(mktemp -d)
git archive f750fb8 | tar -x -C "$base"
ln -s "$PWD/node_modules" "$base/node_modules"
node compare.mjs "$base/index.js"
```

Pass an optional second argument with a JSON array of local pages, each containing strings named `html` and `url`. The script compares baseline Hybrid and HTML against the corresponding compact modes. It does not redistribute captures or reproduce private extraction labels.
