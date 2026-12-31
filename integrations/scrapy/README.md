# Clean Scrapy items before export

Install the Python dependencies from this directory with `python -m pip install -r requirements.txt`. Copy `pipeline.py` into your Scrapy package and register the class in settings, replacing `myproject` with your package name.

```python
ITEM_PIPELINES = {"myproject.pipeline.SiftleafPipeline": 300}
```

Yield a dictionary from your spider with `{"html": response.text, "url": response.url}`. The pipeline adds a `cleaned` field and preserves the original HTML. Declare the output field if using a Scrapy Item. Items without HTML pass through unchanged.

Tested with Scrapy 2.20.0 and requires 2.14 or later, where pipeline methods no longer take a `spider` argument. Set `SIFTLEAF_MODE` to pick an output mode and `SIFTLEAF_HTML_FIELD` and `SIFTLEAF_OUTPUT_FIELD` to change field names. Use the same name for both to overwrite the input. Cleaning runs synchronously with one local worker per spider.

Run `python -m pytest -q` here to test the pipeline with a loopback HTTP server and the Scrapy engine.
