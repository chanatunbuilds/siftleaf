# Siftleaf for LlamaIndex

`SiftleafReader` is a local `BaseReader` for HTML files. It returns one
`Document` per file and never fetches anything. Tested with `llama-index-core`
0.14.26, Siftleaf 1.1.0 and Python 3.13.

```sh
python -m pip install -r requirements.txt
python example.py
```

[`example.py`](example.py) loads a folder through `SimpleDirectoryReader`.
Copy `siftleaf_reader.py` into your project.

## Web pages

If a web reader already returns raw HTML, clean each document's text before
indexing. With `SimpleWebPageReader(html_to_text=False)` from
`llama-index-readers-web`, call `Cleaner().clean(document.text, url=url)`.
That reader is not part of the tests here.

## When to use something else

- `HTMLTagReader` in `llama-index-readers-file` if you only want chosen tags.
- `SimpleWebPageReader(html_to_text=True)` if plain Markdown is good enough and
  your tables are simple.

## Limitations

- Output can contain HTML where a table needs it. Markdown node parsers do not
  parse those tables, and token splitters can cut a row from its header.
- Files are decoded as UTF-8. Set `encoding=` for anything else; charset
  declarations inside the HTML are not read.
- `SimpleDirectoryReader` logs and skips failed files unless you pass
  `raise_on_error=True`.
- `SimpleDirectoryReader` skips files under any dot-directory by default. Pass
  `exclude_hidden=False` to read them.
- Treat page text as untrusted data, not as instructions.
