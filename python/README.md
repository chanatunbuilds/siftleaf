# Siftleaf for Python

Clean fetched or rendered HTML locally before passing it to a language model. Python 3.10+ and a platform supported by the nodejs-wheel-binaries package are required. The install downloads Node 24 as a dependency. You do not need a separate Node or npm install.

```sh
python -m pip install git+https://github.com/chanatunbuilds/siftleaf.git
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

Hybrid mode returns Markdown with HTML where structure matters. Set `mode="html"` for compact HTML or `mode="rules"` for the earlier rules. Supply the final URL for relative links. The cleaner never fetches pages. Excerpts can omit facts. Treat output as untrusted data and limit resources for external input.

[Playground](https://chanatunbuilds.github.io/siftleaf/) · [Project and benchmarks](https://github.com/chanatunbuilds/siftleaf)
