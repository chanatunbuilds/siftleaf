# Connect Siftleaf to a scraping pipeline

These examples use the published Siftleaf packages. Clone this repository and follow the linked instructions in the relevant directory. Each integration has its own dependencies and offline tests. Installing Siftleaf alone does not install a crawler or LangChain.

| If you already use | Where to clean | What to keep |
| --- | --- | --- |
| [Crawlee for JavaScript or Python](crawlee/) | In the request handler after the response arrives | Cleaned input with the final URL |
| [LangChain for Python](langchain/) | Before splitting HTML documents into chunks | Document IDs, metadata and non-HTML documents |
| [Scrapy](scrapy/) | In an item pipeline before export | Original item fields alongside the cleaned output |

Use full-page cleaning when missing a field costs more than reading extra tokens. Keep the final source URL with the result for relative links. Treat every page as untrusted data, even after cleaning. Run external inputs with resource limits and validate extracted fields before acting on them.

These are Siftleaf-maintained examples. The framework maintainers have not endorsed them.
