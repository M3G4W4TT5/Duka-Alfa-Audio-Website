import type { Source } from 'pmtiles';

export const CHUNK_BYTES = 64 * 1024;

// Pages can return a whole static file for Range requests. Fetch each small chunk
// normally and slice the exact bytes PMTiles needs, even across chunk boundaries.
export function createArchiveSource(archive: string): Source {
  const chunks = new Map<number, Promise<ArrayBuffer>>();
  function readChunk(index: number) {
    let pending = chunks.get(index);
    if (pending) chunks.delete(index);
    else {
      pending = fetch(`${archive}/${index}.bin`).then(response => {
        if (!response.ok) throw new Error(`Map chunk ${index} returned ${response.status}`);
        return response.arrayBuffer();
      });
      pending.catch(() => { if (chunks.get(index) === pending) chunks.delete(index); });
    }
    chunks.set(index, pending);
    // Keep a small working set when the visitor pans across the region.
    if (chunks.size > 64) chunks.delete(chunks.keys().next().value!);
    return pending;
  }
  return {
    getKey: () => archive,
    async getBytes(offset, length, signal) {
      signal?.throwIfAborted();
      const first = Math.floor(offset / CHUNK_BYTES);
      const last = Math.ceil((offset + length) / CHUNK_BYTES);
      const parts = await Promise.all(Array.from({ length: last - first }, (_, i) => readChunk(first + i)));
      // Concurrent tile requests share a fetch. Aborting one must not cancel its neighbours.
      signal?.throwIfAborted();
      const data = new Uint8Array(length);
      for (const [i, part] of parts.entries()) {
        const base = (first + i) * CHUNK_BYTES;
        const start = Math.max(offset - base, 0);
        const end = Math.min(offset + length - base, CHUNK_BYTES);
        if (part.byteLength < end) throw new Error(`Map chunk ${first + i} is incomplete`);
        data.set(new Uint8Array(part, start, end - start), Math.max(base - offset, 0));
      }
      return { data: data.buffer };
    },
  };
}
