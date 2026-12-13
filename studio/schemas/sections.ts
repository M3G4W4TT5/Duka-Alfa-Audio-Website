import { defineField, defineType, type FieldDefinition, type FieldGroupDefinition } from 'sanity';
import {
  Archive,
  BookOpen,
  Cable,
  Contact,
  GalleryHorizontal,
  Handshake,
  History,
  Home,
  MapPinned,
  PanelsTopLeft,
  Settings,
  Waves,
} from 'lucide-react';
import { artworkFields } from '../sections';
import { slider } from '../components/Inputs';
import { body, groups, imageItem, line, list, logo, ui } from './fields';

const sections = {
  home: ['Home & introduction', Home],
  timeline: ['About timeline', History],
  featured: ['Featured projects', GalleryHorizontal],
  serviceList: ['Services', PanelsTopLeft],
  work: ['Work labels & map text', MapPinned],
  equipment: ['Equipment', Cable],
  partners: ['Audio brands', Handshake],
  contact: ['Contact, socials & footer', Contact],
  settings: ['Navigation & site settings', Settings],
  motion: ['Chladni particles', Waves],
  pages: ['Privacy, legal & 404', BookOpen],
  archive: ['Story archive', Archive],
} as const;
function section(name: keyof typeof sections, fields: FieldDefinition[], tabs?: FieldGroupDefinition[]) {
  const [title, icon] = sections[name];
  return defineType({
    name,
    title,
    icon,
    type: 'document',
    groups: tabs,
    fields,
    preview: { prepare: () => ({ title, media: icon }) },
  });
}

function range(
  name: string,
  title: string,
  min: number,
  max: number,
  step: number,
  unit: string,
  value: number,
) {
  return defineField({
    name,
    title,
    type: 'number',
    initialValue: value,
    components: { input: slider(min, max, step, unit, value) },
    validation: (r) => r.required().min(min).max(max),
  });
}
export const plate = defineType({
  name: 'plate',
  type: 'object',
  title: 'Particle settings',
  fields: [
    range('view', 'Visible area · increase to zoom out', 80, 180, 1, '%', 100),
    range('centerX', 'Horizontal centre · lower moves left', 25, 75, 1, '%', 50),
    range('centerY', 'Vertical centre · lower moves up', 25, 75, 1, '%', 50),
    range('span', 'Range above 1,535 Hz', 1, 8, 1, ' stops', 6),
    range('grainSize', 'Grain size', 0.6, 2.4, 0.05, '×', 1.25),
    range('bloom', 'Glow strength', 0, 1.5, 0.01, '', 0.53),
    range('speed', 'Sand speed', 0.5, 2, 0.05, '×', 1.45),
    {
      ...range('interval', 'Time between patterns', 450, 5000, 50, ' ms', 1100),
      hidden: ({ path }) => path[0] !== 'footer',
      validation: (r) =>
        r.custom(
          (v, ctx) =>
            ctx.path?.[0] !== 'footer' ||
            (typeof v === 'number' && v >= 450 && v <= 5000) ||
            'Choose a duration.',
        ),
    },
  ],
});
export const documents = [
  section(
    'home',
    [
      line('heroTitle', 'Particle intro headline', 'hero'),
      body('heroMessage', 'Particle intro subtitle', 3, 'hero'),
      line('reelTitle', 'Slideshow headline', 'hero', true),
      body('reelMessage', 'Slideshow subtitle', 3, 'hero', true),
      defineField({
        name: 'heroIntervalMs',
        title: 'Photo duration in milliseconds',
        type: 'number',
        group: 'hero',
        initialValue: 3000,
        validation: (r) => r.required().integer().min(1000).max(60000),
      }),
      defineField({
        name: 'slides',
        title: 'Hero reel',
        type: 'array',
        group: 'hero',
        of: [imageItem(true)],
        description: 'Drag to reorder. Add a photo for each slide. For a film, use its opening frame and attach an MP4 inside the slide.',
        validation: (r) => r.required().min(1),
      }),
      ...ui('home').map((f) => ({ ...f, group: f.name === 'scroll' ? 'hero' : 'about' })),
      list(
        'about',
        'Introduction paragraphs',
        'paragraph',
        'Drag to reorder paragraphs. Edit the complete history in About timeline.',
        'about',
      ),
    ],
    groups('hero|Hero carousel', 'about|About introduction'),
  ),
  section(
    'timeline',
    [
      {
        ...list(
          'chapters',
          'Chapters',
          'chapter',
          'Add a year, headline, story and photo. Drag to change reading order. Automatic layouts adapt as the timeline grows.',
          'timeline',
        ),
        validation: (r) =>
          r
            .required()
            .min(1)
            .custom(
              (entries) =>
                !Array.isArray(entries) ||
                entries.filter((c) => (c as { note?: { signedByFounder?: boolean } }).note?.signedByFounder)
                  .length <= 1 ||
                'Use the founder signature on one note only.',
            ),
      },
      ...ui('timeline', 'details'),
    ],
    groups('timeline|Timeline', 'details|Page details'),
  ),
  section('featured', [
    line('featuredTitle', 'Section heading', undefined, true),
    {
      ...list(
        'projects',
        'Project carousel',
        'feature',
        'Choose up to six published Work projects. Drag to reorder. An optional custom photo only changes this card.',
      ),
      validation: (r) =>
        r
          .required()
          .min(1)
          .max(6)
          .custom((v) => {
            const ids = (Array.isArray(v) ? v : [])
              .map((item) => (item as { project?: { _ref?: string } }).project?._ref)
              .filter(Boolean);
            return new Set(ids).size === ids.length || 'Each featured project can appear once.';
          }),
    },
    ...ui('featured'),
  ]),
  section('serviceList', [
    ...ui('serviceList'),
    list(
      'items',
      'Service tiles',
      'service',
      'Open a tile to edit the photo and popup. Drag to change its position.',
    ),
  ]),
  section('work', ui('work')),
  section(
    'equipment',
    [
      list(
        'groups',
        'Categories',
        'gearGroup',
        'Edit the summary, outline illustration and brands for each category. Drag to reorder.',
        'catalog',
      ),
      ...ui('equipment', 'details'),
      // Older documents retain the retired callout. Don't require or erase its data.
      defineField({ name: 'brandLine', type: 'string', hidden: true }),
      defineField({ name: 'brandName', type: 'string', hidden: true }),
      defineField({ name: 'brandLogo', type: 'image', hidden: true }),
    ],
    groups('catalog|Categories & brands', 'details|Heading'),
  ),
  section('partners', [
    ...ui('partners'),
    list(
      'items',
      'Audio logos',
      'partner',
      'These logos link directly to the brand websites in Equipment → Audio. Drag to reorder.',
    ),
  ]),
  section(
    'contact',
    [
      line('phone', 'Public phone number', 'socials', true, 'Include the international country code.'),
      defineField({ name: 'email', title: 'Public email address', type: 'string', group: 'socials', validation: (r) => r.email() }),
      {
        ...list(
          'social',
          'Social buttons',
          'social',
          'The WhatsApp destination also controls the WhatsApp icon in the header.',
          'socials',
        ),
        validation: (r) =>
          r
            .required()
            .min(1)
            .custom(
              (v) =>
                !Array.isArray(v) ||
                new Set(v.map((s) => (s.icon === 'custom' ? s._key : s.icon))).size === v.length ||
                'Choose a different icon for each button.',
            ),
      },
      ...ui('contact').map((f) => ({
        ...f,
        group: [
          'contactTitle',
          'contactMessage',
          'nameLabel',
          'emailLabel',
          'messageLabel',
          'privacyPrompt',
          'sendLabel',
        ].includes(f.name)
          ? 'form'
          : 'footer',
      })),
    ],
    groups('socials|Social links', 'form|Contact form text', 'footer|Logos & credits'),
  ),
  section(
    'settings',
    [
      list(
        'navigation',
        'Menu links',
        'menuLink',
        'Drag to reorder the menu. Use /#contact to jump to the contact form.',
        'menu',
      ),
      ...ui('settings').map((f) => ({
        ...f,
        group: f.name.startsWith('menu') || f.name === 'contactHref' ? 'menu' : 'site',
      })),
      ...Object.entries(artworkFields).map(([name, title]) => ({
        ...logo(name, title, 'artwork', true),
        description: 'Leave empty to keep the original Duka artwork.',
      })),
      line('signatureAlt', 'Signature name', 'artwork', true),
      line('locatorAlt', 'Europe inset description', 'artwork', true),
      line('skipLabel', 'Skip link', 'site', true),
    ],
    groups('menu|Menu & phone link', 'site|Website details', 'artwork|Brand artwork'),
  ),
  section(
    'motion',
    [
      defineField({
        name: 'menu',
        title: 'Dropdown menu',
        type: 'plate',
        group: 'nav',
        description:
          'Pointer height across the entire window tunes the frequency. Publish to update the next build.',
        validation: (r) => r.required(),
      }),
      defineField({
        name: 'footer',
        title: 'Footer',
        type: 'plate',
        group: 'end',
        description:
          'Automatic sweep up and down. Shorter intervals move faster. The original framing is 125% with the centre at 48% horizontally.',
        validation: (r) => r.required(),
      }),
    ],
    groups('nav|Menu · pointer', 'end|Footer · automatic'),
  ),
  section(
    'pages',
    [
      defineField({
        name: 'privacy',
        title: 'Privacy notice',
        type: 'notice',
        group: 'privacy',
        validation: (r) => r.required(),
      }),
      defineField({
        name: 'legal',
        title: 'Legal information',
        type: 'notice',
        group: 'legal',
        validation: (r) => r.required(),
      }),
      ...ui('pages', 'missing'),
    ],
    groups('privacy|Privacy', 'legal|Legal', 'missing|404'),
  ),
  section(
    'archive',
    [
      list(
        'stories',
        'Existing story pages',
        'story',
        'These standalone /stories/ links are separate from Work projects.',
        'stories',
        true,
      ),
      ...ui('archive', 'ending'),
    ],
    groups('stories|Story pages', 'ending|Shared buttons & headings'),
  ),
];
