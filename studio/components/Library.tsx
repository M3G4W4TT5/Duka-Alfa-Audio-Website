import { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@sanity/ui';
import { Images } from 'lucide-react';
import { useClient, type AssetSource, type AssetSourceComponentProps } from 'sanity';
import './editor.css';

type Asset = { _id: string; url: string; title?: string; description?: string; originalFilename: string };
const folder = (asset: Asset) => asset.description?.split(' / ')[0] || 'Website & uploads';
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
function Picker({ onClose, onSelect, selectedAssets }: AssetSourceComponentProps) {
  const client = useClient({ apiVersion: '2025-05-01' });
  const [images, setImages] = useState<Asset[]>();
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('');
  const [album, setAlbum] = useState('');
  const [limit, setLimit] = useState(48);
  useEffect(() => {
    const abort = new AbortController();
    client
      .fetch<Asset[]>(
        '*[_type=="sanity.imageAsset"] | order(_createdAt desc){_id,url,title,description,originalFilename}',
        {},
        { signal: abort.signal },
      )
      .then(setImages)
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => abort.abort();
  }, [client]);
  const folders = useMemo(() => [...new Set(images?.map(folder))].sort(), [images]);
  const section = images?.filter((a) => !category || folder(a) === category) ?? [];
  const albums = [
    ...new Set(section.map((a) => a.description).filter((s): s is string => !!s && s.includes(' / '))),
  ].sort();
  const terms = normalize(filter).trim().split(/\s+/);
  const results = section.filter(
    (a) =>
      (!album || a.description === album) &&
      terms.every((word) => normalize([a.title, a.description, a.originalFilename].join(' ')).includes(word)),
  );
  return (
    <Dialog id="duka-library" header="Duka image library" width={3} onClose={onClose}>
      <div className="duka-picker">
        <div className="duka-filters">
          <input
            aria-label="Search photos"
            placeholder="Search events, brands, venues…"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setLimit(48);
            }}
          />
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setAlbum('');
              setLimit(48);
            }}
          >
            <option value="">All images</option>
            {folders.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
          <select
            aria-label="Album"
            value={album}
            disabled={!albums.length}
            onChange={(e) => {
              setAlbum(e.target.value);
              setLimit(48);
            }}
          >
            <option value="">All albums</option>
            {albums.map((name) => (
              <option value={name} key={name}>
                {name.split(' / ').slice(1).join(' / ')}
              </option>
            ))}
          </select>
        </div>
        <p role="status">
          {failed
            ? 'Could not load photos. Reopen the library to try again.'
            : !images
              ? 'Loading photos…'
              : results.length + ' images'}
        </p>
        <div className="duka-grid" key={category + album + filter}>
          {results.slice(0, limit).map((a) => (
            <button
              type="button"
              className="duka-result"
              key={a._id}
              aria-pressed={selectedAssets.some((s) => s._id === a._id)}
              title={[a.description, a.originalFilename].filter(Boolean).join(' · ')}
              onClick={() => onSelect([{ kind: 'assetDocumentId', value: a._id }])}
            >
              <img
                alt=""
                loading="lazy"
                className={a.description?.endsWith(' / illustrations') ? 'duka-outline' : undefined}
                src={a.url.endsWith('.svg') ? a.url : a.url + '?w=340&h=240&fit=max&auto=format'}
              />
              <strong>{a.title || a.originalFilename}</strong>
              <small>{a.description || 'Website & uploads'}{a.url.endsWith('.svg') && ' · SVG'}</small>
            </button>
          ))}
        </div>
        {results.length > limit && (
          <button className="duka-more" type="button" onClick={() => setLimit((n) => n + 48)}>
            Show more images
          </button>
        )}
      </div>
    </Dialog>
  );
}
export const library: AssetSource = {
  name: 'duka-library',
  title: 'Duka image library',
  icon: Images,
  component: Picker,
};
