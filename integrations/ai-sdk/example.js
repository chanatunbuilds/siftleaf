// Run offline: node example.js
// A scripted model calls the official web fetch tool, and a stub transport
// serves the page. Swap both for a real model and fetch in your app.
import { createWebFetchTool } from '@ai-sdk/tool-web-fetch'
import { generateText, isStepCount } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'
import { siftleafFetch } from './siftleaf-fetch.js'

const page = `<title>Plans</title><table><tr><th>Plan</th><th>Price</th></tr>
<tr><td>Team</td><td>$29</td></tr></table><script>track()</script>`
const stub = async () => new Response(page, { headers: { 'content-type': 'text/html' } })

const usage = { inputTokens: { total: 1 }, outputTokens: { total: 1 } }
const step = (content, reason) => ({ content, finishReason: { unified: reason }, usage, warnings: [] })
const model = new MockLanguageModelV4({
  doGenerate: [
    step([{ type: 'tool-call', toolCallId: '1', toolName: 'webFetch', input: '{"url":"https://example.org/plans"}' }], 'tool-calls'),
    step([{ type: 'text', text: 'done' }], 'stop'),
  ],
})

const result = await generateText({
  model,
  tools: { webFetch: createWebFetchTool({ fetch: siftleafFetch(stub) }) },
  stopWhen: isStepCount(2),
  prompt: 'What does the Team plan cost at https://example.org/plans?',
})

console.log(result.steps[0].toolResults[0].output.content)
