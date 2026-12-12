import { caseStudies, type CaseStudy } from './cases';

// Use the matching high-resolution stage photographs when available.
export const featuredProjects = [
  { slug: 'dokunights-yll-limani', position: '50% 65%' },
  { slug: 'hapesira-boiler-room-2019' },
  { slug: 'unum-2025', slide: 'unum' },
  { slug: 'rave-15-years', slide: 'sven-vath' },
  { slug: 'gate-club', slide: 'gate-blue' },
];

export type WorkProject = {
  study: CaseStudy;
  title: string;
  editions: readonly CaseStudy[];
};

// Only explicitly related editions share a row. A promoter may also run unrelated events.
const groups = new Map<string, CaseStudy[]>();
for (const study of caseStudies) {
  const key = study.edition ? JSON.stringify([study.workType, study.edition.series]) : study.slug;
  const group = groups.get(key);
  if (group) group.push(study);
  else groups.set(key, [study]);
}

export const workProjects: WorkProject[] = [...groups.values()].map((editions) => {
  editions.sort((a, b) => (b.edition?.year ?? 0) - (a.edition?.year ?? 0));
  const study = editions[0];
  if (!study.edition || editions.length === 1) return { study, title: study.title, editions };
  const latest = study.edition.year;
  const earliest = editions[editions.length - 1].edition!.year;
  const years = earliest === latest ? String(latest) : `${earliest}–${latest}`;
  return { study, title: `${study.edition.series} (${years})`, editions };
});
