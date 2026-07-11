import { defineType, defineField } from 'sanity';

export const legalPage = defineType({
  name: 'legalPage',
  type: 'document',
  title: 'Pagina Legale',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titolo', validation: (r) => r.required() }),
    defineField({
      name: 'slug',
      type: 'slug',
      title: 'Slug',
      options: { source: 'title' },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'icon', type: 'string', title: 'Icona (nome lucide)' }),
    defineField({ name: 'subtitle', type: 'text', title: 'Sottotitolo' }),
    defineField({ name: 'body', type: 'array', title: 'Contenuto', of: [{ type: 'block' }] }),
    defineField({ name: 'lastUpdated', type: 'date', title: 'Ultimo Aggiornamento' }),
    defineField({ name: 'version', type: 'string', title: 'Versione' }),
  ],
});
