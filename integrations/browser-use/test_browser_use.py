"""Real Agent, REPL and headless Chromium, with a scripted model. No API key."""

import os
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

os.environ["ANONYMIZED_TELEMETRY"] = "false"

from browser_use import Agent, Browser
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel

from siftleaf_browser_use import SNIPPET, SYSTEM_MESSAGE

PAGE = b"""<meta charset="utf-8"><h1>Plans</h1><div id="app"></div><p hidden>Old price</p>
<script>
document.getElementById("app").innerHTML =
  "<table><tr><th>Plan</th><th>Price</th></tr><tr><td>Team</td><td>$" + 29 + "</td></tr></table>"
</script>"""


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(PAGE)

    def log_message(self, *args):
        pass


class BrowserUseTests(unittest.TestCase):
    def test_agent_reads_rendered_page_with_the_documented_cell(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        url = f"http://127.0.0.1:{server.server_port}/"
        seen = []

        def model(messages, info):
            seen[:] = messages
            if len(messages) == 1:
                code = f"new_tab({url!r})\nwait_for_load()\n{SNIPPET}"
                return ModelResponse(parts=[ToolCallPart("python", {"code": code})])
            return ModelResponse(parts=[ToolCallPart("finish", {"result": "ok", "success": True})])

        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        result = Agent(
            "Read the plans page",
            llm=FunctionModel(model),
            browser=Browser("chromium", headless=True),
            extend_system_message=SYSTEM_MESSAGE,
            judge=False,
            workspace=workspace.name,
        ).run_sync()

        self.assertEqual(result.final_result(), "ok")
        history = repr(seen)
        self.assertIn("| Team | $29 |", history)
        self.assertNotIn("Old price", history)
        self.assertIn(SNIPPET.splitlines()[0], seen[0].instructions)


if __name__ == "__main__":
    unittest.main()
