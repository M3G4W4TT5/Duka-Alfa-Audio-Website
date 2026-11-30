import { open, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { APIRoute } from 'astro';
import { CHUNK_BYTES } from '../../../../lib/workmap/archive-source';

const sourceDir = resolve('vendor/workmap');
interface Chunk { file: string; offset: number; size: number }

export async function getStaticPaths() {
  const files = (await readdir(sourceDir)).filter(name => /^balkans\.pmtiles\.\d+$/.test(name));
  const paths = [];
  for (let i = 0; i < files.length; i++) {
    const file = resolve(sourceDir, `balkans.pmtiles.${i}`);
    const { size } = await stat(file);
    if (i < files.length - 1 && size % CHUNK_BYTES) throw new Error(`Unaligned map archive part: ${file}`);
    for (let offset = 0; offset < size; offset += CHUNK_BYTES) {
      paths.push({ params: { chunk: String(paths.length) }, props: { file, offset, size: Math.min(CHUNK_BYTES, size - offset) } });
    }
  }
  if (!paths.length) throw new Error('Missing Work map archive');
  return paths;
}

export const GET: APIRoute<Chunk> = async ({ props: { file, offset, size } }) => {
  const source = await open(file);
  try {
    const data = new Uint8Array(size);
    const { bytesRead } = await source.read(data, 0, size, offset);
    if (bytesRead !== size) throw new Error(`Short read in ${file} at ${offset}`);
    return new Response(data, { headers: { 'Content-Type': 'application/octet-stream' } });
  } finally {
    await source.close();
  }
};
