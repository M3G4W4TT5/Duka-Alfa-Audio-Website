// Run from the repository root with Node 24. Dry-run unless --publish is passed.
// Read only the original, selected site fixtures, never a new dump from the CMS.
import { createClient } from '@sanity/client';
import { createServer } from 'vite';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { labels } from '../../studio/sections.ts';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const load = (name) => vite.ssrLoadModule('/src/data/' + name + '.ts');
const [
  { site, heroSlides, equipmentGroups, partners, services, stories },
  { caseStudies },
  { featuredProjects },
  { history },
  { copy, motion, notices },
  { navigation },
] = await Promise.all(
  ['site', 'workmap/cases', 'workmap/featured', 'history', 'editorial', 'navigation'].map(load),
);
await vite.close();

const client = createClient({
  projectId: 'udcr08ja',
  dataset: 'production',
  apiVersion: '2025-05-01',
  useCdn: false,
  token: process.env.SANITY_AUTH_TOKEN,
});
const publish = process.argv.includes('--publish');
if (publish && !process.env.SANITY_AUTH_TOKEN)
  throw Error('Use a temporary project editor token for the import.');
const assets = new Map();
const files = new Map();
const key = (n) => 'i' + n.toString(36).padStart(3, '0');
const items = (list, type, convert = (x) => x) =>
  list?.map((x, i) => ({ _type: type, _key: key(i), ...convert(x, i) }));
const ref = (id) => ({ _type: 'reference', _ref: id });
function image(path, alt, position) {
  if (!path) return;
  const root = resolve(path.startsWith('/src/assets/') ? 'src/assets' : 'public');
  const file = resolve(path.startsWith('/src/assets/') ? '.' : 'public', '.' + path);
  if (!file.startsWith(root + sep)) throw Error('Unexpected image path ' + path);
  files.set(path, file);
  const [x, y] = position?.match(/[\d.]+/g)?.map((v) => Number(v) / 100) ?? [];
  const hotspot = x == null ? undefined : { _type: 'sanity.imageHotspot', x, y, width: 0.1, height: 0.1 };
  return {
    _type: 'image',
    asset: ref(path),
    alt,
    hotspot,
    crop: hotspot && { _type: 'sanity.imageCrop', left: 0, right: 0, top: 0, bottom: 0 },
  };
}
const photo = (x) => x && image(x.image, x.alt, x.position);
const link = (item) => ({ ...item });
const notice = (entry) => ({ ...entry, _type: 'notice', sections: items(entry.sections, 'passage') });
const docs = [];
function add(id, fields) {
  const ui = Object.fromEntries(
    Object.keys(labels[id] ?? {}).map((k) => [k, k.endsWith('Logo') ? image(copy[k]) : copy[k]]),
  );
  docs.push({ _id: id, _type: id, ...ui, ...fields });
}
for (const [i, c] of caseStudies.entries()) {
  const [lng, lat] = c.coordinates;
  const {
    slug,
    city,
    title,
    workType,
    tags,
    mapDescription,
    approximateLocation,
    summary,
    services,
    equipment,
    photoCredit,
    edition,
  } = c;
  docs.push({
    _id: 'case-' + slug,
    _type: 'project',
    title,
    slug: { _type: 'slug', current: slug },
    city,
    workType,
    order: (i + 1) * 10,
    location: { _type: 'geopoint', lat, lng },
    approximateLocation,
    tags,
    mapDescription,
    summary,
    services: services || undefined,
    equipment: equipment || undefined,
    photoCredit: photoCredit && { _type: 'credit', ...photoCredit },
    edition: edition && { _type: 'edition', ...edition },
    showTags: true,
    showDescription: true,
    photoMode: 'gallery',
    photos: items(c.photos, 'image', (p) => image(p.src, p.alt)),
  });
}
add('home', {
  heroTitle: site.heroTitle,
  heroMessage: site.heroMessage,
  reelTitle: site.reelTitle,
  reelMessage: site.reelMessage,
  heroIntervalMs: site.heroIntervalMs,
  slides: items(heroSlides, 'image', (slide) => ({ ...photo(slide), durationMs: slide.durationMs })),
  about: items(site.about, 'paragraph', (text) => ({ text })),
});
add('featured', {
  featuredTitle: copy.featuredTitle,
  projects: items(featuredProjects, 'feature', (f) => {
    const slide = heroSlides.find((s) => s.id === f.slide);
    const cover = caseStudies.find((s) => s.slug === f.slug).photos[0];
    return {
      project: ref('case-' + f.slug),
      banner: slide ? photo(slide) : f.position ? image(cover.src, cover.alt, f.position) : undefined,
    };
  }),
});
add('serviceList', {
  items: items(
    services.filter((s) => !s.parent),
    'service',
    (s) => ({
      title: s.title,
      summary: s.summary,
      photo: photo(s.photo),
      product: s.slug === 'sales-distribution',
      details: items(
        services.filter((item) => item.parent === s.slug),
        'passage',
        (d) => ({ title: d.title, text: d.summary }),
      ),
    }),
  ),
});
add('work', {});
add('equipment', {
  groups: items(equipmentGroups, 'gearGroup', (g) => ({
    ...g,
    brandSet: g.brandSet || g.title,
    items: items(g.items, 'product', (p) => ({ ...p, photo: photo(p.photo) })),
  })),
});
add('partners', {
  items: items(partners, 'partner', (p) => ({
    ...p,
    logo: image(p.logo),
    lightBackgroundLogo: image(p.lightBackgroundLogo),
  })),
});
add('timeline', {
  chapters: items(history, 'chapter', (c) => ({
    ...c,
    layout: c === history.at(-1) ? 'auto' : c.layout,
    photo: photo(c.photo),
    note: c.note && { _type: 'passage', ...c.note },
  })),
});
add('contact', { phone: site.phone, email: site.email, social: items(site.social, 'social', (s) => ({ ...s, icon: s.label.toLowerCase() })) });
add('settings', { navigation: items(navigation, 'menuLink', link) });
add('pages', { privacy: notice(notices.privacy), legal: notice(notices.legal) });
add('archive', {
  stories: items(stories, 'story', (s) => ({
    ...s,
    photo: photo(s.photo),
    gallery: items(s.gallery, 'image', photo),
  })),
});
add('motion', { menu: { _type: 'plate', ...motion.menu }, footer: { _type: 'plate', ...motion.footer } });

const manifest = new Map();
for (const [path, file] of files) {
  const hash = createHash('sha1')
    .update(await readFile(file))
    .digest('hex');
  if (!manifest.has(hash)) manifest.set(hash, { file, paths: [] });
  manifest.get(hash).paths.push(path);
}
console.log(docs.length, 'documents,', files.size, 'paths,', manifest.size, 'unique assets');
if (!publish) {
  console.log('Dry run. No data sent.');
} else {
  const ids = docs.map((d) => d._id);
  const present = await client.fetch(
    '*[_id in $ids]._id',
    { ids: ids.concat(ids.map((id) => 'drafts.' + id)) },
    { perspective: 'raw' },
  );
  const pending = docs.filter((d) => !present.includes(d._id) && !present.includes('drafts.' + d._id));
  if (!pending.length) {
    console.log('Content already exists.');
    process.exit(0);
  }
  const known = await client.fetch('*[_type=="sanity.imageAsset"]{sha1hash,_id}');
  const existing = new Map(known.map((a) => [a.sha1hash, a._id]));
  const queue = [...manifest.entries()];
  let done = 0;
  async function upload() {
    while (queue.length) {
      const [hash, { file, paths }] = queue.shift();
      let id = existing.get(hash);
      for (let attempt = 0; !id; attempt++) {
        try {
          const asset = await client.assets.upload('image', await readFile(file), {
            filename: paths[0].split('/').pop(),
            extract: ['palette', 'lqip'],
          });
          id = asset._id;
        } catch (e) {
          if (attempt >= 4 || (e.statusCode < 500 && e.statusCode !== 429))
            throw Error('Image upload failed: ' + paths[0] + ' ' + e.statusCode);
          await new Promise((resolve) => setTimeout(resolve, 1500 * 2 ** attempt));
        }
      }
      for (const path of paths) assets.set(path, id);
      if (++done % 50 === 0) console.log(done, 'images checked');
    }
  }
  await Promise.all(Array.from({ length: 5 }, upload));
  const transaction = client.transaction();
  for (const d of pending) {
    const ready = JSON.parse(
      JSON.stringify(d, (k, v) => (k === '_ref' && v.startsWith('/') ? assets.get(v) : v)),
    );
    transaction.createIfNotExists(ready);
  }
  await transaction.commit();
  console.log('Imported', pending.length, 'documents without replacing existing content.');
}
