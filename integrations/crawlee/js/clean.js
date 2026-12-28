import { CheerioCrawler } from '@crawlee/cheerio'
import { clean } from 'siftleaf'

/** Create a CheerioCrawler that cleans the original response HTML with Siftleaf. */
export function createCleanerCrawler({ onPage, ...options } = {}) {
  if (typeof onPage !== 'function') throw new TypeError('onPage must be a function')

  return new CheerioCrawler({
    ...options,
    async requestHandler({ request, body }) {
      const result = {
        url: request.loadedUrl ?? request.url,
        input: clean(body, { url: request.loadedUrl ?? request.url }),
      }
      await onPage(result)
    },
  })
}
