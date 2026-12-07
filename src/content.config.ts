import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { articleSchema } from './lib/metadata';
const blog = defineCollection({
  loader: glob({
    pattern: '**/index.mdx',
    base: './src/content/blog',
    generateId: ({ entry }) => {
      const id = entry.split('/').slice(0, -1).join('/');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
        throw new Error(
          `Invalid article directory: ${id}. Use a single URL-safe slug.`,
        );
      return id;
    },
  }),
  schema: articleSchema,
});
export const collections = { blog };
