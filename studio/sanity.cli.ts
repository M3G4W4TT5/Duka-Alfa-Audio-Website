import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  deployment: { appId: 'l08qf3amqfavl7lbh1ttfzz7' },
  studioHost: 'duka-alfa-audio',
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'udcr08ja',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
});
