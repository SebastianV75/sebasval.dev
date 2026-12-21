import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const schema = z.object({
  lead: z.string(),
  /** When, where and with whom. */
  facts: z.string(),
});

/** How it was made. One page per project and language: src/stories/<lang>/<project>.md */
const stories = defineCollection({
  loader: glob({ base: './src/stories', pattern: '*/*.md' }),
  schema,
});

/** Case study: what was wrong, what changed and what is missing. src/cases/<lang>/<project>.md */
const cases = defineCollection({
  loader: glob({ base: './src/cases', pattern: '*/*.md' }),
  schema,
});

export const collections = { stories, cases };
