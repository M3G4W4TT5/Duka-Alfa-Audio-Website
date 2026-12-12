declare module 'virtual:duka' {
  export const site: Omit<typeof import('./data/site').site, 'social'> & {
    social: { label: string; href: string; icon?: string; artwork?: string }[];
  };
  export const artwork: typeof import('./data/editorial').artwork &
    Partial<Record<'mark' | 'lettering' | 'signature' | 'locator' | 'favicon', string>>;
  export const navigation: typeof import('./data/navigation').navigation;
  export const heroSlides: import('./data/types').Slide[];
  export const services: import('./data/types').Service[];
  export const equipmentGroups: import('./data/types').EquipmentGroup[];
  export const partners: import('./data/types').Partner[];
  export const stories: import('./data/types').Story[];
  export const history: typeof import('./data/history').history;
  export const caseStudies: import('./data/workmap/cases').CaseStudy[];
  export const featuredProjects: {
    slug: string;
    slide?: string;
    position?: string;
    headline?: string;
    caption?: string;
    banner?: import('./data/types').Photo;
  }[];
  export const copy: typeof import('./data/editorial').copy;
  export const notices: typeof import('./data/editorial').notices;
  export const motion: typeof import('./data/editorial').motion;
}
