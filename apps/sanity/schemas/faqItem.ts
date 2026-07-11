import { defineType, defineField } from 'sanity';

export const faqItem = defineType({
  name: 'faqItem',
  type: 'document',
  title: 'FAQ',
  fields: [
    defineField({ name: 'question', type: 'string', title: 'Domanda', validation: (r) => r.required() }),
    defineField({ name: 'answer', type: 'text', title: 'Risposta', validation: (r) => r.required() }),
    defineField({
      name: 'category',
      type: 'string',
      title: 'Categoria',
      options: { list: ['generale', 'account', 'finanze', 'assemblee', 'documenti', 'piano', 'privacy'] },
    }),
    defineField({ name: 'order', type: 'number', title: 'Ordine' }),
  ],
});
