import { defineField, defineArrayMember } from 'sanity';
import { labels } from '../sections';

export const line = (name: string, title: string, group?: string, optional = false, description?: string) =>
  defineField({
    name,
    title,
    group,
    type: 'string',
    description,
    validation: (r) => (optional ? r : r.required()),
  });
export const body = (name: string, title: string, rows = 3, group?: string, optional = false) =>
  defineField({
    name,
    title,
    group,
    type: 'text',
    rows,
    validation: (r) => (optional ? r : r.required()),
  });
export const destination = (name: string, title: string, group?: string) =>
  defineField({
    name,
    title,
    group,
    type: 'string',
    description: 'Use / for a site path, # for a section, or an https, tel or mailto link.',
    validation: (r) =>
      r
        .required()
        .custom(
          (value) =>
            !value ||
            (/^(?:https?:\/\/[^/]|mailto:|tel:|\/(?![/\\])|#)/i.test(value) && !/[\s\\]/.test(value)) ||
            'Enter a link or site path.',
        ),
  });
export const web = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'url',
    validation: (r) => r.required().uri({ scheme: ['https', 'http'] }),
  });
export const logo = (name: string, title: string, group?: string, optional = false) =>
  defineField({
    name,
    title,
    group,
    type: 'image',
    options: { hotspot: false },
    validation: (r) => (optional ? r : r.required().assetRequired()),
  });
const photoFields = [
  line(
    'alt',
    'Image description',
    undefined,
    false,
    'Describe what is in the image for visitors using screen readers.',
  ),
];
export const picture = (name: string, title: string, optional = false) =>
  defineField({
    name,
    title,
    type: 'image',
    options: { hotspot: true },
    fields: photoFields,
    validation: (r) => (optional ? r : r.required().assetRequired()),
  });
const film = (name: 'video' | 'portraitVideo', title: string, description: string) =>
  defineField({
    name,
    title,
    description,
    type: 'file',
    options: { accept: 'video/mp4' },
    validation: (rule) =>
      rule.custom((file) =>
        !file?.asset || /^file-[a-z0-9]+-mp4$/i.test(file.asset._ref) || 'Upload an MP4 video.',
      ),
  });
export const imageItem = (slide = false) =>
  defineArrayMember({
    type: 'image',
    options: { hotspot: true },
    fields: slide
      ? [
          ...photoFields,
          film(
            'video',
            'Video (optional)',
            'Use a short H.264 MP4. It plays muted, then the reel advances. The photo stays in place for reduced motion.',
          ),
          film(
            'portraitVideo',
            'Portrait version (optional)',
            'For narrow screens, add a matching 4:5 cut. Without it, the main video fills every screen.',
          ),
          defineField({
            name: 'durationMs',
            title: 'Photo or fallback duration (ms)',
            type: 'number',
            validation: (r) => r.integer().min(1000).max(60000),
          }),
        ]
      : photoFields,
    validation: (r) => r.required().assetRequired(),
    preview: {
      select: { title: 'alt', media: 'asset', ...(slide && { subtitle: 'video.asset.originalFilename' }) },
    },
  });
export const list = (
  name: string,
  title: string,
  type: string,
  description: string,
  group?: string,
  optional = false,
) =>
  defineField({
    name,
    title,
    type: 'array',
    group,
    description,
    of: [defineArrayMember({ type })],
    options: { sortable: true, modal: { type: 'dialog', width: 'auto' } },
    validation: (r) => (optional ? r : r.required().min(1)),
  });
export function ui(id: keyof typeof labels, group?: string) {
  return Object.entries(labels[id]).map(([name, title]) => {
    if (name.endsWith('Logo')) return logo(name, title, group);
    if (name.endsWith('Href')) return destination(name, title, group);
    if (
      ['description', 'aboutDescription', 'contactMessage', 'contactTitle', 'missingDescription'].includes(
        name,
      )
    )
      return body(name, title, 2, group);
    return line(name, title, group);
  });
}
export const groups = (...names: string[]) =>
  names.map((label, i) => {
    const [name, title] = label.split('|');
    return { name, title, default: i === 0 };
  });
export const paragraph = () =>
  defineField({ name: 'text', title: 'Text', type: 'text', rows: 5, validation: (r) => r.required() });
export const tags = () =>
  defineField({
    name: 'tags',
    title: 'Tags',
    type: 'array',
    of: [{ type: 'string' }],
    options: { layout: 'tags' },
    validation: (r) => r.unique().max(5),
  });
