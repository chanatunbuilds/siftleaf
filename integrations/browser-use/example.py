"""Run an agent with page compression. Needs a model API key and Chromium.

    python example.py openai:gpt-5.1 https://example.org/
"""

import sys

from browser_use import Agent, Browser

from siftleaf_browser_use import SYSTEM_MESSAGE

if __name__ == "__main__":
    model, url = sys.argv[1:]
    agent = Agent(
        f"Open {url} and summarise the page.",
        llm=model,
        browser=Browser("chromium", headless=True),
        extend_system_message=SYSTEM_MESSAGE,
    )
    print(agent.run_sync().final_result())
