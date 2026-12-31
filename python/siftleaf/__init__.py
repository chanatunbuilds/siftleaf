"""Local Python bindings for the Siftleaf JavaScript engine."""
import json
import os
from pathlib import Path
from subprocess import PIPE, Popen
from threading import Lock
from typing import Literal

import nodejs_wheel

__all__ = ["Cleaner", "clean", "select"]
Mode = Literal["hybrid", "compact", "compact-html", "semantic", "html", "binding", "rules"]


class Cleaner:
    """Use as a context manager to share a local worker across pages."""

    def __init__(self) -> None:
        root = Path(nodejs_wheel.__file__).parent
        node = root / ("node.exe" if os.name == "nt" else "bin/node")
        self._lock = Lock()
        self._proc = Popen(
            [node, Path(__file__).with_name("worker.mjs")],
            stdin=PIPE, stdout=PIPE, encoding="utf-8",
        )

    def __enter__(self) -> "Cleaner":
        return self

    def __exit__(self, *args: object) -> None:
        self.close()

    def close(self) -> None:
        with self._lock:
            proc = self._proc
            if proc.poll() is None:
                proc.terminate()
            proc.wait()
            proc.stdin.close()
            proc.stdout.close()

    def _call(self, method: str, html: str, **options: object) -> str:
        if not isinstance(html, str):
            raise TypeError("Expected an HTML string")
        request = json.dumps([method, html, options], allow_nan=False)
        with self._lock:
            proc = self._proc
            if proc.poll() is not None:
                raise RuntimeError("Cleaner worker is closed")
            proc.stdin.write(request + "\n")
            proc.stdin.flush()
            line = proc.stdout.readline()
        if not line:
            raise RuntimeError("Cleaner worker exited without a response")
        response = json.loads(line)
        if "error" in response:
            raise ValueError(response["error"])
        return response["output"]

    def clean(self, html: str, *, url: str | None = None, mode: Mode = "hybrid") -> str:
        return self._call("clean", html, url=url, mode=mode)

    def select(self, html: str, *, url: str | None = None, mode: Mode = "hybrid",
               budget: int = 1024, query: str = "", pricing: bool = False) -> str:
        if mode not in ("hybrid", "compact", "compact-html", "semantic", "html", "binding", "rules"):
            raise ValueError("Unknown cleaner mode")
        return self._call("select", html, url=url, mode=mode, budget=budget,
                          query=query, pricing=pricing)


def clean(html: str, *, url: str | None = None, mode: Mode = "hybrid") -> str:
    """Clean one page. Use Cleaner for repeated calls."""
    with Cleaner() as worker:
        return worker.clean(html, url=url, mode=mode)


def select(html: str, *, url: str | None = None, mode: Mode = "hybrid",
           budget: int = 1024, query: str = "", pricing: bool = False) -> str:
    """Return a budgeted excerpt. Relevant facts may be omitted."""
    with Cleaner() as worker:
        return worker.select(html, url=url, mode=mode, budget=budget,
                             query=query, pricing=pricing)
