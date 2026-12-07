import { z } from 'zod';
import specification from '../../schemas/article.schema.json';
export const slugify = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const date = z
  .union([
    z.date(),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((value) => {
        const parsed = new Date(value);
        return (
          !Number.isNaN(parsed.getTime()) &&
          parsed.toISOString().slice(0, 10) === value
        );
      }, 'Invalid calendar date'),
  ])
  .transform((value) => new Date(value));
export const articleSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1),
    publishedAt: date,
    updatedAt: date.nullish(),
    draft: z.boolean().default(true),
    featured: z.boolean().default(false),
    topic: z.enum(specification.properties.topic.enum as [string, ...string[]]),
    tags: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]),
    cover: z.string().nullish(),
    coverAlt: z.string().nullish(),
    series: z.string().nullish(),
    seriesOrder: z.number().int().positive().nullish(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).nullish(),
    canonicalUrl: z.url({ protocol: /^https?$/ }).nullish(),
    noindex: z.boolean().default(false),
    socialImage: z.string().nullish(),
  })
  .loose()
  .superRefine((data, ctx) => {
    if (data.cover && !data.coverAlt)
      ctx.addIssue({
        code: 'custom',
        message: 'Cover images require coverAlt',
        path: ['coverAlt'],
      });
    if (data.updatedAt && data.updatedAt < data.publishedAt)
      ctx.addIssue({
        code: 'custom',
        message: 'updatedAt precedes publication',
        path: ['updatedAt'],
      });
  });
