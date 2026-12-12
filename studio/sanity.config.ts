import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { library } from './components/Library';
import { project, projectObjects } from './schemas/project';
import { objects } from './schemas/objects';
import { documents, plate } from './schemas/sections';

const fixed = new Set<string>(documents.map((d) => d.name));

export default defineConfig({
  name: 'duka-alfa-audio-website',
  title: 'Duka Alfa Audio',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'udcr08ja',
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  plugins: [
    structureTool({
      title: 'Website',
      structure: (S) => {
        function singleton(id: string) {
          const d = documents.find((d) => d.name === id)!;
          return S.listItem()
            .id(id)
            .title(d.title!)
            .icon(d.icon!)
            .child(S.document().schemaType(id).documentId(id));
        }
        return S.list()
          .title('Duka Alfa Audio')
          .items([
            singleton('home'),
            singleton('timeline'),
            singleton('featured'),
            singleton('serviceList'),
            S.divider(),
            S.documentTypeListItem('project')
              .title('Work projects')
              .child(
                S.documentTypeList('project')
                  .title('Work projects')
                  .defaultOrdering([
                    { field: 'workType', direction: 'asc' },
                    { field: 'order', direction: 'asc' },
                  ]),
              ),
            singleton('work'),
            singleton('equipment'),
            singleton('partners'),
            S.divider(),
            singleton('contact'),
            singleton('settings'),
            singleton('motion'),
            singleton('pages'),
            singleton('archive'),
          ]);
      },
    }),
  ],
  form: { image: { assetSources: (previous) => [library, ...previous] } },
  document: {
    newDocumentOptions: (prev) => prev.filter((template) => !fixed.has(template.templateId)),
    actions: (prev, ctx) =>
      fixed.has(ctx.schemaType)
        ? prev.filter((a) => !['delete', 'unpublish', 'duplicate'].includes(a.action ?? ''))
        : prev,
  },
  schema: { types: [...documents, project, ...objects, ...projectObjects, plate] },
});
