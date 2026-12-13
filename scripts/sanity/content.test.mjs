import test from 'node:test';
import assert from 'node:assert/strict';
import { projectContent } from './content.mjs';
import { labels } from '../../studio/sections.ts';
import { copy, motion, notices } from '../../src/data/editorial.ts';
import { equipmentIllustration } from '../../src/data/equipment-illustrations.ts';

const image = (id = 'home') => ({ alt: id, asset: { _ref: 'image-' + id + '-1200x800-jpg' } });
function fixture() {
  const docs = Object.fromEntries(
    Object.entries(labels).map(([id, fields]) => [
      id,
      {
        _id: id,
        _type: id,
        ...Object.fromEntries(Object.keys(fields).map((k) => [k, k.endsWith('Logo') ? image() : copy[k]])),
      },
    ]),
  );
  docs.settings.navigation = [{ href: '/', label: 'Home' }];
  docs.contact.social = [{ label: 'Contact', icon: 'whatsapp', href: 'https://example.org' }];
  Object.assign(docs.home, {
    heroTitle: 'Duka',
    heroMessage: 'Intro',
    slides: [image()],
    about: [{ text: 'Story' }],
  });
  docs.serviceList.items = [{ _key: 'main', photo: image(), details: [{ _key: 'second', text: 'Related' }] }];
  docs.equipment.groups = [{ title: 'Sound', items: [{ name: 'Speaker' }] }];
  docs.partners.items = [{ name: 'Audio', logo: image(), website: 'https://example.org' }];
  docs.timeline.chapters = [{ year: 2025, layout: 'auto', photo: image() }];
  docs.project = {
    _type: 'project',
    _id: 'show',
    title: 'Show',
    slug: { current: 'show' },
    city: 'Prizren',
    summary: 'Event',
    location: { lng: 20.7, lat: 42.2 },
    workType: 'Festivals',
    photos: [image('cover'), image('detail')],
  };
  docs.featured.projects = [{ project: { _ref: 'show' } }];
  docs.motion = { _id: 'motion', ...motion };
  Object.assign(docs.pages, notices);
  return docs;
}
const render = (docs) => projectContent(Object.values(docs), 'test', 'production');

test('published service order, photos, navigation and equipment selections come directly from Sanity', () => {
  const docs = fixture();
  docs.serviceList.servicesTitle = 'What we do';
  docs.serviceList.items = ['Rental', 'Installations', 'Sales & Distribution', 'Event Production'].map(
    (title, i) => ({ title, _key: String(i), photo: image(i === 1 ? 'newphoto' : 'service') }),
  );
  docs.settings.navigation.push({ label: 'Our gear', href: '/#equipment' });
  docs.equipment.groups[0].brandSet = 'Audio';
  docs.equipment.groups.push({
    title: 'Stage',
    brandSet: 'Stage',
    brands: [{ name: 'Example', logo: image('custom'), website: 'https://example.org/' }],
  });
  const before = structuredClone(docs);
  const page = render(docs);
  assert.deepEqual(docs, before);
  assert.equal(page.copy.servicesTitle, 'What we do');
  assert.deepEqual(page.services.map((s) => s.title), ['Rental', 'Installations', 'Sales & Distribution', 'Event Production']);
  assert.match(page.services[1].photo.image.src, /newphoto-/);
  assert.deepEqual(page.navigation, docs.settings.navigation);
  assert.equal(page.equipmentGroups[0].title, 'Sound');
  assert.equal(page.equipmentGroups[0].brandSet, 'Audio');
  assert.match(page.equipmentGroups[1].brands[0].logo, /custom-/);
});

test('equipment illustrations follow category names independently of logo sets and order', () => {
  const docs = fixture();
  docs.equipment.groups = [
    { title: 'Stage', brandSet: 'Audio' },
    { title: 'Rigging' },
    { title: 'LED Screens' },
    { title: 'Audio' },
    { title: 'Lights', illustrationPreset: 'auto' },
    { title: 'Rental', illustrationPreset: 'Lights' },
    { title: 'Audio', illustrationPreset: 'none', illustration: image() },
    { title: 'New category' },
  ];
  assert.deepEqual(render(docs).equipmentGroups.map(equipmentIllustration), [
    '/identity/festival-stage.svg',
    '/identity/rigging.svg',
    '/identity/led-wall.svg',
    '/identity/line-array.svg',
    '/identity/moving-heads.svg',
    '/identity/moving-heads.svg',
    undefined,
    undefined,
  ]);
});

test('custom outlines resolve Sanity images and reject missing or malformed references', () => {
  const docs = fixture();
  const group = { title: 'Audio', illustrationPreset: 'custom' };
  docs.equipment.groups = [group];
  assert.throws(() => render(docs), /Missing or invalid image/);
  group.illustration = { asset: { _ref: 'invalid' } };
  assert.throws(() => render(docs), /Missing or invalid image/);
  group.illustration.asset._ref = 'image-cabinet-1200x1200-svg';
  assert.equal(equipmentIllustration(render(docs).equipmentGroups[0]),
    'https://cdn.sanity.io/images/test/production/cabinet-1200x1200.svg');
  group.illustrationPreset = 'Stage';
  assert.equal(equipmentIllustration(render(docs).equipmentGroups[0]), '/identity/festival-stage.svg');
});

test('Audio and custom brands support optional artwork for the white sweep', () => {
  const docs = fixture();
  docs.partners.items[0].lightBackgroundLogo = image('workpro');
  docs.equipment.groups[0].brands = [
    { name: 'One', logo: image(), website: 'https://example.org/', lightBackgroundLogo: image('custom') },
    { name: 'Two', logo: image(), website: 'https://example.org/' },
  ];
  const { partners, equipmentGroups } = render(docs);
  assert.match(partners[0].lightBackgroundLogo, /workpro-/);
  assert.match(equipmentGroups[0].brands[0].lightBackgroundLogo, /custom-/);
  assert.equal(equipmentGroups[0].brands[1].lightBackgroundLogo, undefined);
});

test('published reel copy, public contact details and timeline labels remain editable independently', () => {
  const docs = fixture();
  Object.assign(docs.home, { reelTitle: 'New reel', reelMessage: 'New subtitle' });
  Object.assign(docs.contact, { email: 'test@example.org', phone: '+123456789' });
  Object.assign(docs.timeline.chapters[0], {
    yearLabel: '2025–2026',
    note: { title: 'Events', text: 'First\nSecond', asList: true },
  });
  const { site, history } = render(docs);
  assert.equal(site.heroTitle, 'Duka');
  assert.equal(site.heroMessage, 'Intro');
  assert.equal(site.reelTitle, 'New reel');
  assert.equal(site.reelMessage, 'New subtitle');
  assert.equal(site.email, 'test@example.org');
  assert.equal(site.phone, '+123456789');
  assert.equal(history[0].yearLabel, '2025–2026');
  assert.equal(history[0].note.asList, true);
});

test('the carousel uses the first six projects in the editor’s chosen order', () => {
  const docs = fixture();
  docs.featured.featuredTitle = 'Selection';
  for (let i = 1; i < 7; i++) {
    const id = 'show-' + i;
    docs[id] = { ...docs.project, _id: id, slug: { current: id } };
    docs.featured.projects.unshift({ project: { _ref: id } });
  }
  const page = render(docs);
  assert.equal(page.copy.featuredTitle, 'Selection');
  assert.deepEqual(page.featuredProjects.map((p) => p.slug), ['show-6', 'show-5', 'show-4', 'show-3', 'show-2', 'show-1']);
});

test('hero videos keep their poster, position and place in the reel', () => {
  const docs = fixture();
  const slide = {
    ...image('stage'),
    _key: 'opening',
    hotspot: { x: 0.4, y: 0.5 },
    video: { asset: { _ref: 'file-film123-mp4' } },
    portraitVideo: { asset: { _ref: 'file-phone123-mp4' } },
  };
  docs.home.slides.unshift(slide);
  const [film, photo] = render(docs).heroSlides;
  assert.equal(film.id, 'opening');
  assert.match(film.image.src, /stage-1200x800\.jpg$/);
  assert.equal(film.position, '40% 50%');
  assert.equal(film.videoSrc, 'https://cdn.sanity.io/files/test/production/film123.mp4');
  assert.equal(film.portraitVideoSrc, 'https://cdn.sanity.io/files/test/production/phone123.mp4');
  assert.equal(photo.videoSrc, undefined);
  slide.video.asset._ref = 'file-film123-mov';
  assert.throws(() => render(docs), /MP4/);
  delete slide.video;
  assert.equal(render(docs).heroSlides[0].portraitVideoSrc, undefined);
});

test('new chapters move the final full frame and preserve chosen layouts', () => {
  const docs = fixture();
  assert.equal(render(docs).history[0].layout, 'full');
  for (let i = 1; i <= 7; i++)
    docs.timeline.chapters.push({ year: 2025 + i, photo: image(), layout: i === 2 ? 'wide' : 'auto' });
  const { history } = render(docs);
  assert.equal(history.length, 8);
  assert.deepEqual(
    history.slice(0, 3).map((c) => c.layout),
    ['portrait', 'inset', 'wide'],
  );
  assert.equal(history.at(-1).layout, 'full');
  assert.equal(new Set(history.map((c) => c.placement)).size, 3);
});
test('banner references follow a renamed slug and retain an independent crop', () => {
  const docs = fixture();
  docs.project.slug.current = 'renamed';
  docs.featured.projects[0].banner = {
    ...image('banner'),
    crop: { left: 0.25, right: 0.25 },
    hotspot: { x: 0.625, y: 0.4 },
  };
  const { featuredProjects, caseStudies } = render(docs);
  assert.equal(featuredProjects[0].slug, 'renamed');
  assert.equal(featuredProjects[0].banner.position, '75% 40%');
  assert.match(featuredProjects[0].banner.image.src, /rect=300,0,600,800/);
  assert.equal(caseStudies[0].photos[0].alt, 'cover');
});
test('intelligence selections are independent of article photos and preserve coordinate order', () => {
  const docs = fixture();
  Object.assign(docs.project, {
    showTags: false,
    showDescription: false,
    photoMode: 'selection',
    mapPhotos: [image('map')],
  });
  const [study] = render(docs).caseStudies;
  assert.deepEqual(study.coordinates, [20.7, 42.2]);
  assert.equal(study.showTags, false);
  assert.equal(study.showDescription, false);
  assert.equal(study.photos.length, 2);
  assert.equal(study.mapPhotos[0].alt, 'map');
  docs.project.photoMode = 'none';
  assert.deepEqual(render(docs).caseStudies[0].mapPhotos, []);
  docs.project.photoMode = 'gallery';
  assert.equal(render(docs).caseStudies[0].mapPhotos, undefined);
});
test('invalid content fails the build instead of substituting unrelated examples', () => {
  for (const change of [
    (d) => {
      delete d.timeline;
    },
    (d) => {
      d.project.location.lng = 190;
    },
    (d) => {
      d.project.slug.current = '../wrong';
    },
    (d) => {
      d.featured.projects.push({ project: { _ref: 'show' } });
    },
    (d) => {
      d.featured.projects[0].project._ref = 'unknown';
    },
    (d) => {
      d.settings.contactHref = 'javascript:alert(1)';
    },
    (d) => {
      d.settings.contactHref = '//example.org';
    },
    (d) => {
      d.home.slides = [];
    },
  ]) {
    const docs = fixture();
    change(docs);
    assert.throws(() => render(docs), /Sanity/);
  }
});
