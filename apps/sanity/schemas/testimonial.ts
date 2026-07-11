import { defineType, defineField } from 'sanity';

export const testimonial = defineType({
  name: 'testimonial',
  type: 'document',
  title: 'Testimonial',
  fields: [
    defineField({ name: 'companyName', type: 'string', title: 'Nome Azienda', validation: (r) => r.required() }),
    defineField({ name: 'city', type: 'string', title: 'Citta' }),
    defineField({ name: 'quote', type: 'text', title: 'Citazione', validation: (r) => r.required() }),
    defineField({ name: 'buildingsCount', type: 'number', title: 'Numero Immobili' }),
    defineField({ name: 'rating', type: 'number', title: 'Rating (1-5)', validation: (r) => r.min(1).max(5) }),
  ],
});
