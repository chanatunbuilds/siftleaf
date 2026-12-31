# Siftleaf for Python

Clean fetched or rendered HTML locally before passing it to a language model. Python 3.10+ and a platform supported by the nodejs-wheel-binaries package are required. The install downloads Node 24 as a dependency. You do not need a separate Node or npm install.

```sh
python -m pip install siftleaf
```

```python
from siftleaf import clean, select

html = "<h2>Team</h2><p>$29 per month</p><script>track()</script>"
print(clean(html, url="https://example.org/plans"))
print(select(html, budget=128, query="monthly price"))
```

For scraping jobs, reuse the same JavaScript worker. Each top-level function starts a new process. The context manager below pays that cost once.

```python
from siftleaf import Cleaner

with Cleaner() as cleaner:
    for page in ["<h1>First</h1>", "<h1>Second</h1>"]:
        print(cleaner.clean(page))
```

Start with `clean(html, url=url)`. Hybrid is the default and keeps complex relationships in HTML. These modes use the same local installation. No model download or API key is required.

| Mode | When to use it |
|---|---|
| `hybrid` | General extraction, especially when tables and footnotes matter |
| `html` | A downstream parser expects HTML |
| `compact` | Reduce wrapper markup and repeated metadata |
| `compact-html` | Keep HTML while trimming layout wrappers |
| `semantic` | Prefer readable Markdown with metadata up front and HTML for complex structures |
| `rules` | Use the original rules without the trained filter |

Compact and Semantic modes require 1.1.0 or a recent source checkout. The [comparison](https://github.com/chanatunbuilds/siftleaf/blob/main/SEMANTIC.md) reports extraction and token counts separately.

Supply the final URL for relative links. The cleaner never fetches pages. Excerpts can omit facts. Treat output as untrusted data and limit resources for external input.

Tested adapters for Crawlee, LangChain, LlamaIndex, Browser Use and Scrapy are in [integrations](https://github.com/chanatunbuilds/siftleaf/tree/main/integrations).

[Playground](https://chanatunbuilds.github.io/siftleaf/) · [Project and benchmarks](https://github.com/chanatunbuilds/siftleaf)
