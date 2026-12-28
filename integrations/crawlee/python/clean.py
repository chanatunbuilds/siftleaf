"""Crawlee request handler factory for local Siftleaf preprocessing."""

from collections.abc import Callable
from inspect import isawaitable
from typing import Any

from siftleaf import Cleaner

PageHandler = Callable[[dict[str, str]], object]


def make_request_handler(on_page: PageHandler, cleaner: Cleaner | None = None):
    """Return a Crawlee-compatible BeautifulSoupCrawler request handler."""
    if not callable(on_page):
        raise TypeError("on_page must be callable")

    async def request_handler(context: Any) -> None:
        owns_cleaner = cleaner is None
        worker = cleaner or Cleaner()
        try:
            url = str(context.request.loaded_url or context.request.url)
            html = await context.http_response.read()
            if isinstance(html, bytes):
                html = html.decode(context.soup.original_encoding or "utf-8", errors="replace")
            result = {"url": url, "input": worker.clean(html, url=url)}
            callback_result = on_page(result)
            if isawaitable(callback_result):
                await callback_result
        finally:
            if owns_cleaner:
                worker.close()

    return request_handler
