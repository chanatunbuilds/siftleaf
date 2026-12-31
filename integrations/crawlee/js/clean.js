import { CheerioCrawler } from '@crawlee/cheerio'
import { clean } from 'siftleaf'

/** Create a CheerioCrawler that cleans the original response HTML with Siftleaf. */
export function createCleanerCrawler({ onPage, ...options } = {}) {
  if (typeof onPage !== 'function') throw new TypeError('onPage must be a function')

  return new CheerioCrawler({
    ...options,
    async requestHandler({ request, body, contentType }) {
      const url = request.loadedUrl ?? request.url
      const text = body.toString()
      const result = {
        url,
        input: contentType.type.includes('html') ? clean(text, { url }) : text,
      }
      await onPage(result)
    },
  })
}
