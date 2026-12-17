import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** One page per project and language: src/stories/<lang>/<project>.md */
const stories = defineCollection({
  loader: glob({ base: './src/stories', pattern: '*/*.md' }),
  schema: z.object({
    lead: z.string(),
    /** When, where and with whom. */
    facts: z.string(),
  }),
});

export const collections = { stories };
