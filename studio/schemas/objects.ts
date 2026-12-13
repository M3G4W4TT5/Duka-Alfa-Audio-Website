import { defineType, defineField } from 'sanity';
import { equipmentIllustrations } from '../../src/data/equipment-illustrations';
import { LayoutInput } from '../components/Inputs';
import { line, body, web, destination, picture, imageItem, logo, list, tags, paragraph } from './fields';

export const objects = [
  defineType({
    name: 'paragraph',
    type: 'object',
    title: 'Paragraph',
    fields: [paragraph()],
    preview: { select: { title: 'text' } },
  }),
  defineType({
    name: 'passage',
    type: 'object',
    title: 'Text block',
    fields: [
      line('title', 'Heading'),
      paragraph(),
      defineField({
        name: 'asList',
        type: 'boolean',
        title: 'Show each line as a list item',
        hidden: ({ document }) => document?._type !== 'timeline',
      }),
      defineField({
        name: 'signedByFounder',
        type: 'boolean',
        title: 'Show the founder’s signature',
        hidden: ({ document }) => document?._type !== 'timeline',
      }),
    ],
  }),
  defineType({
    name: 'notice',
    title: 'Notice',
    type: 'object',
    fields: [
      line('title', 'Page title'),
      line('eyebrow', 'Small heading'),
      body('intro', 'Introduction'),
      list('sections', 'Sections', 'passage', 'Start a new paragraph with a blank line.'),
    ],
  }),
  defineType({
    name: 'chapter',
    type: 'object',
    title: 'Timeline chapter',
    fields: [
      defineField({
        name: 'year',
        title: 'Year',
        type: 'number',
        validation: (r) => r.required().integer().min(1000).max(9999),
      }),
      line('yearLabel', 'Display date', undefined, true, 'Optional decade or year range, for example 2008–2011.'),
      line('title', 'Headline'),
      body('text', 'Story', 6),
      picture('photo', 'Photograph'),
      defineField({
        name: 'layout',
        title: 'Image layout',
        type: 'string',
        initialValue: 'auto',
        components: { input: LayoutInput },
        description: 'Automatic varies the photo as you add chapters and fills the last screen.',
      }),
      defineField({
        name: 'placement',
        title: 'Year and story position',
        type: 'string',
        initialValue: 'auto',
        options: {
          list: [
            { title: 'Automatic rhythm', value: 'auto' },
            { title: 'Year above, story below', value: 'standard' },
            { title: 'Move the story higher', value: 'raised' },
            { title: 'Story above, year below', value: 'reversed' },
          ],
        },
      }),
      defineField({
        name: 'note',
        title: 'Extra column or founder note',
        type: 'passage',
        options: { collapsible: true, collapsed: true },
      }),
    ],
    preview: {
      select: { year: 'year', yearLabel: 'yearLabel', title: 'title', media: 'photo', layout: 'layout' },
      prepare: ({ year, yearLabel, title, media, layout }) => ({
        title: [yearLabel || year, title].filter(Boolean).join('   /   '),
        subtitle: 'Image · ' + (layout || 'automatic'),
        media,
      }),
    },
  }),
  defineType({
    name: 'service',
    title: 'Service',
    type: 'object',
    fields: [
      line('title', 'Name'),
      body('summary', 'Introduction'),
      picture('photo', 'Tile and popup photo'),
      defineField({ name: 'product', type: 'boolean', title: 'Fit product cutout without cropping' }),
      list(
        'details',
        'Extra popup sections',
        'passage',
        'Add a related service or further details.',
        undefined,
        true,
      ),
    ],
    preview: { select: { title: 'title', media: 'photo', subtitle: 'summary' } },
  }),
  defineType({
    name: 'gearGroup',
    title: 'Equipment category',
    type: 'object',
    fields: [
      line('title', 'Category'),
      body('summary', 'One-line summary', 2),
      defineField({
        name: 'illustrationPreset',
        type: 'string',
        title: 'Outline illustration',
        description: 'Leave blank to match the category name, or choose a drawing independently of the brands.',
        options: {
          list: [
            { title: 'Match category name', value: 'auto' },
            ...equipmentIllustrations.map(({ title, value }) => ({ title, value })),
            { title: 'Custom image from library or upload', value: 'custom' },
            { title: 'No illustration', value: 'none' },
          ],
        },
      }),
      defineField({
        name: 'illustration',
        type: 'image',
        title: 'Custom illustration',
        description: 'Use a white outline on a transparent background. A landscape SVG fits best.',
        options: { hotspot: false },
        hidden: ({ parent }) => parent?.illustrationPreset !== 'custom',
        validation: (rule) => rule.custom((image, { parent }) =>
          (parent as { illustrationPreset?: string })?.illustrationPreset !== 'custom' ||
          !!image?.asset?._ref || 'Choose an illustration or select another option.',
        ),
      }),
      defineField({
        name: 'brandSet',
        type: 'string',
        title: 'Brand selection',
        description: 'Choose a set independently of the category name. Audio uses the Audio brands section.',
        options: { list: ['Audio', 'Rigging', 'Stage', 'Lights', 'LED Screens'] },
      }),
      list('brands', 'Custom logos', 'equipmentBrand', 'Optionally replace the selected set with these logos and links.', undefined, true),
      defineField({ name: 'items', type: 'array', of: [{ type: 'product' }], hidden: true }),
    ],
    preview: { select: { title: 'title', subtitle: 'summary' } },
  }),
  defineType({
    name: 'equipmentBrand',
    type: 'object',
    title: 'Equipment brand',
    fields: [
      line('name', 'Brand'),
      logo('logo', 'Logo for a dark background'),
      logo('lightBackgroundLogo', 'Logo for a white background (optional)', undefined, true),
      web('website', 'Brand website'),
    ],
    preview: { select: { title: 'name', subtitle: 'website', media: 'logo' } },
  }),
  defineType({
    name: 'product',
    title: 'Equipment item',
    type: 'object',
    fields: [
      line('name', 'Product name'),
      body('description', 'Description', 3, undefined, true),
      picture('photo', 'Product photo', true),
    ],
    preview: { select: { title: 'name', subtitle: 'description', media: 'photo' } },
  }),
  defineType({
    name: 'partner',
    title: 'Audio brand',
    type: 'object',
    fields: [
      line('name', 'Brand'),
      logo('logo', 'Logo for a dark background'),
      logo('lightBackgroundLogo', 'Logo for a white background (optional)', undefined, true),
      web('website', 'Brand website'),
      defineField({ name: 'relationship', type: 'text', hidden: true }),
      defineField({ name: 'detail', type: 'text', hidden: true }),
    ],
    preview: { select: { title: 'name', subtitle: 'website', media: 'logo' } },
  }),
  defineType({
    name: 'menuLink',
    title: 'Navigation link',
    type: 'object',
    fields: [line('label', 'Text'), destination('href', 'Destination')],
  }),
  defineType({
    name: 'social',
    title: 'Social button',
    type: 'object',
    fields: [
      defineField({
        name: 'icon',
        title: 'Button icon',
        type: 'string',
        options: {
          list: [
            { title: 'WhatsApp (also in header)', value: 'whatsapp' },
            { title: 'Facebook', value: 'facebook' },
            { title: 'Instagram', value: 'instagram' },
            { title: 'Custom network', value: 'custom' },
          ],
        },
        validation: (r) => r.required(),
      }),
      line('label', 'Tooltip'),
      web('href', 'URL'),
      defineField({
        name: 'artwork',
        title: 'Custom icon (transparent background)',
        type: 'image',
        hidden: ({ parent }) => parent?.icon !== 'custom',
        validation: (r) =>
          r.custom(
            (v, ctx) =>
              (ctx.parent as { icon?: string })?.icon !== 'custom' ||
              !!v?.asset ||
              'Choose a transparent icon.',
          ),
      }),
    ],
    preview: { select: { title: 'label', subtitle: 'href' } },
  }),
  defineType({
    name: 'story',
    title: 'Archive story',
    type: 'object',
    fields: [
      line('title', 'Title'),
      defineField({
        name: 'slug',
        title: 'Page address after /stories/',
        type: 'string',
        validation: (r) => r.required().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      }),
      body('introduction', 'Introduction'),
      tags(),
      picture('photo', 'Cover photo'),
      body('contribution', 'Contribution', 4, undefined, true),
      defineField({ name: 'gallery', title: 'Gallery', type: 'array', of: [imageItem()] }),
    ],
    preview: { select: { title: 'title', media: 'photo' } },
  }),
];
