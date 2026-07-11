import { defineType, defineField } from 'sanity';

export const landingPage = defineType({
  name: 'landingPage',
  type: 'document',
  title: 'Landing Page',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titolo', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      type: 'slug',
      title: 'Slug',
      options: { source: 'title' },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'heroTitle', type: 'string', title: 'Hero - Titolo' }),
    defineField({ name: 'heroSubtitle', type: 'text', title: 'Hero - Sottotitolo' }),
    defineField({ name: 'heroCtaLabel', type: 'string', title: 'Hero - CTA Label' }),
    defineField({ name: 'heroCtaLink', type: 'string', title: 'Hero - CTA Link' }),
    defineField({ name: 'body', type: 'array', title: 'Contenuto', of: [{ type: 'block' }] }),
    defineField({ name: 'seoTitle', type: 'string', title: 'SEO Title' }),
    defineField({ name: 'seoDescription', type: 'text', title: 'SEO Description' }),
  ],
});
