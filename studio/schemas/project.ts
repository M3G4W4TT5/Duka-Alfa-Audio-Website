import { defineType, defineField } from 'sanity';
import { MapPin } from 'lucide-react';
import { LocationInput } from '../components/Inputs';
import { categories } from '../sections';
import { body, groups, imageItem, line, tags, web, picture } from './fields';

export const project = defineType({
  name: 'project',
  title: 'Work project',
  type: 'document',
  icon: MapPin,
  groups: groups(
    'basics|Project',
    'pin|Map pin',
    'intel|Intelligence view',
    'article|Full story',
    'media|Photos',
  ),
  fields: [
    line('title', 'Project name', 'basics'),
    defineField({
      name: 'slug',
      title: 'Page address',
      type: 'slug',
      group: 'basics',
      description:
        'Generate from the project name. Keep the address after publication so shared links continue working.',
      options: { source: 'title', maxLength: 90 },
      validation: (r) =>
        r
          .required()
          .custom(
            (v) =>
              !v ||
              /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.current ?? '') ||
              'Use lowercase letters, numbers and single hyphens.',
          ),
    }),
    defineField({
      name: 'workType',
      title: 'List category',
      type: 'string',
      group: 'basics',
      options: { list: categories },
      validation: (r) => r.required(),
    }),
    line(
      'city',
      'City or venue area',
      'basics',
      false,
      'Use consistent spelling to group neighbouring projects.',
    ),
    defineField({
      name: 'order',
      title: 'Position in category',
      type: 'number',
      group: 'basics',
      initialValue: 0,
      description: 'Lower numbers come first. Use 15 to place a project between 10 and 20.',
      validation: (r) => r.required().integer().min(0),
    }),
    defineField({
      name: 'edition',
      title: 'Recurring event',
      type: 'edition',
      group: 'basics',
      options: { collapsible: true, collapsed: true },
      description: 'Use exactly the same series name to group different years under one row.',
    }),
    defineField({
      name: 'location',
      title: 'Place the pin',
      type: 'geopoint',
      group: 'pin',
      components: { input: LocationInput },
      description:
        'Choose a region, then click the venue or drag the red pin. Region shortcuts only move the camera.',
      validation: (r) =>
        r
          .required()
          .custom(
            (p) =>
              !p ||
              (Number.isFinite(p.lat) &&
                Number.isFinite(p.lng) &&
                Math.abs(p.lat) <= 85 &&
                Math.abs(p.lng) <= 180) ||
              'Pick a place on the map.',
          ),
    }),
    defineField({
      name: 'approximateLocation',
      title: 'Mark as an approximate location',
      type: 'boolean',
      group: 'pin',
      initialValue: false,
    }),
    defineField({
      name: 'showDescription',
      title: 'Show a short description by the pin',
      type: 'boolean',
      group: 'intel',
      initialValue: true,
    }),
    defineField({
      name: 'mapDescription',
      title: 'Map description',
      type: 'text',
      rows: 3,
      group: 'intel',
      description: 'Leave blank to use the start of the full story.',
      hidden: ({ document }) => document?.showDescription === false,
      validation: (r) => r.max(175).warning('Aim for two short sentences to fit the phone view.'),
    }),
    defineField({
      name: 'showTags',
      title: 'Show project tags by the pin',
      type: 'boolean',
      group: 'intel',
      initialValue: true,
    }),
    {
      ...tags(),
      group: ['intel', 'article'],
      description: 'Shown on the full story even when hidden on the map.',
    },
    defineField({
      name: 'photoMode',
      title: 'Photos around the pin',
      type: 'string',
      group: 'intel',
      initialValue: 'gallery',
      options: {
        layout: 'radio',
        list: [
          { title: 'Rotate the project gallery', value: 'gallery' },
          { title: 'Choose specific photos', value: 'selection' },
          { title: 'No photos on the map', value: 'none' },
        ],
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'mapPhotos',
      title: 'Map photos',
      type: 'array',
      group: 'intel',
      of: [imageItem()],
      description: 'Choose one for a single image or several to rotate through two frames.',
      hidden: ({ document }) => document?.photoMode !== 'selection',
      validation: (r) =>
        r.custom(
          (v, ctx) =>
            ctx.document?.photoMode !== 'selection' || !!v?.length || 'Choose one or more map photos.',
        ),
    }),
    body('summary', 'Project story', 6, 'article'),
    body('services', 'Services provided', 4, 'article', true),
    defineField({
      name: 'equipment',
      title: 'Equipment used',
      type: 'array',
      group: 'article',
      of: [{ type: 'string' }],
      validation: (r) => r.unique(),
    }),
    defineField({
      name: 'photos',
      title: 'Project gallery',
      type: 'array',
      group: 'media',
      of: [imageItem()],
      description: 'Drag to reorder. The first photo opens the story and is the default featured image.',
      options: { layout: 'grid' },
      validation: (r) => r.required().min(1),
    }),
    defineField({
      name: 'photoCredit',
      title: 'Photo credit',
      type: 'credit',
      group: 'media',
      options: { collapsible: true, collapsed: true },
    }),
  ],
  orderings: [
    {
      name: 'projectOrder',
      title: 'Category and position',
      by: [
        { field: 'workType', direction: 'asc' },
        { field: 'order', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: { title: 'title', city: 'city', category: 'workType', media: 'photos.0', order: 'order' },
    prepare: ({ title, city, category, media, order }) => ({
      title,
      subtitle: [city, category, order].filter((v) => v != null).join(' · '),
      media,
    }),
  },
});

export const projectObjects = [
  defineType({
    name: 'edition',
    type: 'object',
    title: 'Series & year',
    fields: [
      line('series', 'Series name'),
      defineField({
        name: 'year',
        title: 'Year',
        type: 'number',
        validation: (r) => r.required().integer().min(1000).max(9999),
      }),
      line('label', 'Custom edition label', undefined, true),
    ],
  }),
  defineType({
    name: 'credit',
    type: 'object',
    title: 'Credit',
    fields: [line('name', 'Name'), web('url', 'Source link')],
  }),
  defineType({
    name: 'feature',
    type: 'object',
    title: 'Featured project',
    fields: [
      defineField({
        name: 'project',
        type: 'reference',
        title: 'Choose a work project',
        to: [{ type: 'project' }],
        validation: (r) => r.required(),
      }),
      picture('banner', 'Custom card photo (optional)', true),
      line('headline', 'Title override', undefined, true, 'Leave blank to show the project name.'),
      line('caption', 'Location override', undefined, true, 'Leave blank to show the project city.'),
    ],
    preview: {
      select: {
        title: 'project.title',
        city: 'project.city',
        banner: 'banner',
        media: 'project.photos.0',
        headline: 'headline',
      },
      prepare: ({ title, city, banner, media, headline }) => ({
        title: headline || title,
        subtitle: city,
        media: banner || media,
      }),
    },
  }),
];
