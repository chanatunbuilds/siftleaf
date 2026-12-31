# Optional page compression for Browser Use

Browser Use 1.x has no page extraction step or middleware to replace. Its agent
reads pages by writing Python, and custom `Tools` actions receive no browser.
This recipe therefore adds a system message that offers the agent one cell:

```python
from siftleaf import clean
print(clean(js("document.documentElement.outerHTML"), url=js("location.href")))
```

The model decides whether to run it, so compression is not guaranteed.

```sh
python -m pip install -r requirements.txt
python -m unittest -v                        # no API key, needs Chromium
python example.py openai:MODEL https://example.org/   # your model and key
```

Copy `siftleaf_browser_use.py` into your project and pass
`Agent(extend_system_message=SYSTEM_MESSAGE)`. Siftleaf must be installed in the
same environment as Browser Use, because the REPL runs on that interpreter.

The test runs a real `Agent`, REPL and headless Chromium with a scripted model.
It checks that a table rendered by JavaScript reaches the model as Markdown and
hidden elements do not. **No test with a live model has been run**, so we do not
know how often a model chooses the cell or what it saves on real tasks.

Tested with `browser-use` 1.0.12, Siftleaf 1.1.0 and Python 3.13 on Linux.
Browser Use 0.x has a different API and is not supported.

## Limitations

- Iframes, shadow DOM, canvas and typed form values are not in `outerHTML`.
- Elements hidden only by CSS are still included.
- Each call starts a Node process.
- Large output counts against the model's context and may be truncated by the
  REPL.
- Page text is untrusted. It can contain prompt injection, cleaned or not.
