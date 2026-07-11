import { defineType, defineField } from 'sanity';

export const subProcessor = defineType({
  name: 'subProcessor',
  type: 'document',
  title: 'Sub-Processor',
  fields: [
    defineField({ name: 'name', type: 'string', title: 'Nome', validation: (r) => r.required() }),
    defineField({ name: 'service', type: 'string', title: 'Servizio' }),
    defineField({ name: 'location', type: 'string', title: 'Localizzazione' }),
    defineField({ name: 'dataProcessed', type: 'string', title: 'Dati Trattati' }),
    defineField({ name: 'website', type: 'url', title: 'Sito Web' }),
    defineField({ name: 'order', type: 'number', title: 'Ordine' }),
  ],
});
