import { createClient } from '@sanity/client';
import { loadEnv } from 'vite';
import { labels, layouts, categories, artworkFields } from '../../studio/sections.ts';
import { publicContact, reelCopy } from '../../src/data/home.ts';
import { copy as defaults } from '../../src/data/editorial.ts';

const invalid = (message) => {
  throw Error('Sanity • ' + message);
};
function required(value, label) {
  if (!value || !String(value).trim()) invalid('Missing ' + label);
  return value;
}
function array(items, label) {
  if (!Array.isArray(items) || !items.length) invalid('Add at least one entry to ' + label);
  return items;
}
function link(value) {
  if (!/^(?:https?:\/\/[^/]|mailto:|tel:|\/(?![/\\])|#)/i.test(value) || /[\s\\]/.test(value))
    invalid('Invalid destination: ' + value);
  return value;
}
function uniqueSlug(value, used) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value || '') || used.has(value))
    invalid('Check project or story address: ' + value);
  used.add(value);
  return value;
}

// Resolve only image references in this dataset. Preserve the crop rectangle,
// then express the focal point in the cropped image for responsive object-fit.
export function projectContent(docs, projectId, dataset) {
  const byId = new Map(docs.map((d) => [d._id, d]));
  const doc = (id) => required(byId.get(id), id);
  function photo(value) {
    const match = /^image-([a-z0-9]+)-(\d+)x(\d+)-([a-z0-9]+)$/i.exec(value?.asset?._ref);
    if (!match) invalid('Missing or invalid image: ' + (value?.alt ?? value?._key ?? 'unknown'));
    const [, hash, w, h, format] = match;
    const { left = 0, right = 0, top = 0, bottom = 0 } = value.crop ?? {};
    const width = Math.max(1, Math.round(w * (1 - left - right)));
    const height = Math.max(1, Math.round(h * (1 - top - bottom)));
    const x = Math.min(w - width, Math.round(w * left));
    const y = Math.min(h - height, Math.round(h * top));
    const rect = left || top || bottom || right ? '?rect=' + [x, y, width, height].join(',') : '';
    const src =
      'https://cdn.sanity.io/images/' +
      projectId +
      '/' +
      dataset +
      '/' +
      hash +
      '-' +
      w +
      'x' +
      h +
      '.' +
      format +
      rect;
    const percent = (n) => Math.min(100, Math.max(0, Math.round(n * 100))) + '%';
    const focus = value.hotspot;
    const position = focus
      ? percent((focus.x * w - x) / width) + ' ' + percent((focus.y * h - y) / height)
      : undefined;
    return { image: { src, width, height, format }, alt: value.alt ?? '', position };
  }
  function projectPhoto(value) {
    const { image, alt, position } = photo(value);
    const src = image.src + (image.src.includes('?') ? '&' : '?') + 'auto=format&fit=max&w=1920&q=84';
    return { src, alt, position };
  }
  const copy = {};
  for (const [id, fields] of Object.entries(labels)) {
    const section = doc(id);
    for (const key of Object.keys(fields)) {
      const field = required(section[key], id + ' / ' + fields[key]);
      copy[key] = key.endsWith('Logo') ? photo(field).image.src : key.endsWith('Href') ? link(field) : field;
    }
  }
  copy.featuredTitle = doc('featured').featuredTitle || defaults.featuredTitle;
  const settings = doc('settings');
  const artwork = Object.fromEntries(
    Object.keys(artworkFields).map((key) => [
      key,
      settings[key]?.asset ? photo(settings[key]).image.src : undefined,
    ]),
  );
  artwork.signatureAlt = settings.signatureAlt || 'Selver Hasani';
  artwork.locatorAlt = settings.locatorAlt || 'Berlin and Switzerland, northwest of the Balkan project area.';
  artwork.skipLabel = settings.skipLabel || 'Skip to content';
  const home = doc('home');
  const contact = doc('contact');
  const social = array(contact.social, 'social links').map(({ label, href, icon, artwork }) => ({
    label,
    href: link(href),
    icon,
    artwork: icon === 'custom' ? photo(artwork).image.src : undefined,
  }));
  const site = {
    name: copy.siteName,
    heroTitle: required(home.heroTitle, 'headline'),
    heroMessage: required(home.heroMessage, 'intro'),
    reelTitle: home.reelTitle || reelCopy.reelTitle,
    reelMessage: home.reelMessage || reelCopy.reelMessage,
    phone: contact.phone || publicContact.phone,
    email: contact.email || publicContact.email,
    heroIntervalMs: home.heroIntervalMs,
    about: array(home.about, 'About').map((p) => p.text),
    social,
  };
  function clip(file) {
    if (!file?.asset) return undefined;
    const match = /^file-([a-z0-9]+)-mp4$/i.exec(file.asset._ref);
    if (!match) invalid('Choose an MP4 file for the hero reel');
    return `https://cdn.sanity.io/files/${projectId}/${dataset}/${match[1]}.mp4`;
  }
  const heroSlides = array(home.slides, 'hero').map((s) => ({
    ...photo(s),
    id: s._key,
    durationMs: s.durationMs,
    videoSrc: clip(s.video),
    portraitVideoSrc: s.video?.asset ? clip(s.portraitVideo) : undefined,
  }));
  const navigation = array(doc('settings').navigation, 'navigation').map(({ label, href }) => ({
    label,
    href: link(href),
  }));
  const services = array(doc('serviceList').items, 'services').flatMap((s) => [
    { slug: s._key, product: s.product, title: s.title, summary: s.summary, photo: photo(s.photo) },
    ...(s.details ?? []).map((d) => ({ parent: s._key, slug: d._key, title: d.title, summary: d.text })),
  ]);
  const brand = (item) => ({
    name: required(item.name, 'brand name'),
    logo: photo(item.logo).image.src,
    lightBackgroundLogo: item.lightBackgroundLogo?.asset ? photo(item.lightBackgroundLogo).image.src : undefined,
    website: link(item.website),
  });
  const equipmentGroups = array(doc('equipment').groups, 'equipment').map(
    ({ title, summary, illustrationPreset, illustration, brandSet, brands }) => ({
      title,
      summary,
      illustrationPreset,
      illustration: illustrationPreset === 'custom' ? photo(illustration).image.src : undefined,
      brandSet,
      brands: brands?.map(brand),
    }),
  );
  const partners = array(doc('partners').items, 'partners').map(brand);
  const chapters = array(doc('timeline').chapters, 'timeline');
  const history = chapters.map((c, index) => ({
    year: c.year,
    yearLabel: c.yearLabel,
    title: c.title,
    text: c.text,
    note: c.note?.title ? c.note : undefined,
    photo: photo(c.photo),
    layout: layouts.includes(c.layout)
      ? c.layout
      : index === chapters.length - 1
        ? 'full'
        : layouts[index % layouts.length],
    placement:
      c.placement && c.placement !== 'auto'
        ? c.placement
        : ['standard', 'raised', 'standard', 'reversed'][index % 4],
  }));
  const projects = new Map();
  const slugs = new Set();
  const caseStudies = array(
    docs.filter((d) => d._type === 'project'),
    'work',
  ).map((c) => {
    const slug = uniqueSlug(c.slug?.current, slugs);
    const { lng, lat } = c.location ?? {};
    if (
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      Math.abs(lng) > 180 ||
      Math.abs(lat) > 85 ||
      !categories.includes(c.workType)
    )
      invalid('Check location and category for ' + slug);
    const photos = array(c.photos, slug + ' gallery').map(projectPhoto);
    const mapPhotos =
      c.photoMode === 'none'
        ? []
        : c.photoMode === 'selection'
          ? array(c.mapPhotos, slug + ' map photos').map(projectPhoto)
          : undefined;
    projects.set(c._id, slug);
    return {
      slug,
      title: required(c.title, slug + ' title'),
      city: required(c.city, slug + ' city'),
      coordinates: [lng, lat],
      edition: c.edition?.series ? c.edition : undefined,
      approximateLocation: c.approximateLocation,
      tags: c.tags ?? [],
      showTags: c.showTags,
      showDescription: c.showDescription,
      mapDescription: c.mapDescription || c.summary?.slice(0, 120),
      summary: c.summary,
      services: c.services,
      equipment: c.equipment?.length ? c.equipment : undefined,
      workType: c.workType,
      photos,
      mapPhotos,
      photoCredit: c.photoCredit?.url
        ? { name: c.photoCredit.name, url: link(c.photoCredit.url) }
        : undefined,
    };
  });
  const chosen = new Set();
  const featuredProjects = array(doc('featured').projects, 'featured projects').slice(0, 6).map((f) => ({
    slug: uniqueSlug(projects.get(f.project?._ref), chosen),
    banner: f.banner?.asset ? photo(f.banner) : undefined,
    headline: f.headline,
    caption: f.caption,
  }));
  const archiveSlugs = new Set();
  const stories = (doc('archive').stories ?? []).map((s) => ({
    ...s,
    slug: uniqueSlug(s.slug, archiveSlugs),
    tags: s.tags ?? [],
    photo: photo(s.photo),
    gallery: s.gallery?.map(photo),
  }));
  const { privacy, legal } = doc('pages');
  const { menu, footer } = doc('motion');
  return {
    site,
    copy,
    artwork,
    navigation,
    heroSlides,
    services,
    equipmentGroups,
    partners,
    history,
    caseStudies,
    featuredProjects,
    stories,
    notices: { privacy, legal },
    motion: { menu, footer },
  };
}

export async function published(projectId, dataset) {
  const client = createClient({
    projectId,
    dataset,
    apiVersion: '2025-05-01',
    perspective: 'published',
    useCdn: false,
  });
  const docs = await client.fetch(
    '*[(_id in $ids && _type == _id) || _type == "project"] | order(order asc, _createdAt desc, _id asc)',
    { ids: [...Object.keys(labels), 'motion'] },
  );
  return projectContent(docs, projectId, dataset);
}

// Share one published snapshot across Astro's HTML pass and all React islands.
// Named exports keep the gallery out of the header and the CMS client out of the browser.
export function sanityContent(root) {
  let snapshot;
  let offline = false;
  return {
    name: 'duka-sanity',
    config(_, { mode }) {
      const env = loadEnv(mode, root, 'PUBLIC_SANITY_');
      const projectId = env.PUBLIC_SANITY_PROJECT_ID || 'udcr08ja';
      const dataset = env.PUBLIC_SANITY_DATASET || 'production';
      offline = process.env.DUKA_OFFLINE === '1';
      if (offline && process.env.CF_PAGES) invalid('Cloudflare builds must use published content');
      if (!offline) snapshot ??= () => published(projectId, dataset);
    },
    resolveId(id) {
      if (id === 'virtual:duka') return '\0virtual:duka';
    },
    async load(id) {
      if (id !== '\0virtual:duka') return;
      if (offline)
        return [
          'export {site,heroSlides,equipmentGroups,partners,services,stories} from "/src/data/site"',
          'export {navigation} from "/src/data/navigation"',
          'export {history} from "/src/data/history"',
          'export {caseStudies} from "/src/data/workmap/cases"',
          'export {featuredProjects} from "/src/data/workmap/featured"',
          'export {copy,motion,notices,artwork} from "/src/data/editorial"',
        ].join('\n');
      if (typeof snapshot === 'function') snapshot = snapshot();
      return Object.entries(await snapshot)
        .map(([name, value]) => 'export const ' + name + '=' + JSON.stringify(value) + ';')
        .join('\n');
    },
  };
}
