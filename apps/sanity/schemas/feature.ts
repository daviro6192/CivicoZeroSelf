import { defineType, defineField } from 'sanity';

export const feature = defineType({
  name: 'feature',
  type: 'document',
  title: 'Feature',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titolo', validation: (r) => r.required() }),
    defineField({ name: 'description', type: 'text', title: 'Descrizione' }),
    defineField({ name: 'icon', type: 'string', title: 'Icona (nome lucide)' }),
    defineField({ name: 'color', type: 'string', title: 'Colore (classe Tailwind)' }),
    defineField({ name: 'order', type: 'number', title: 'Ordine' }),
  ],
});
