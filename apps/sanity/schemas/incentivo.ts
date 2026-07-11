import { defineType, defineField } from 'sanity';

export const incentivo = defineType({
  name: 'incentivo',
  type: 'document',
  title: 'Incentivo',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titolo', validation: (r) => r.required() }),
    defineField({ name: 'description', type: 'text', title: 'Descrizione' }),
    defineField({ name: 'percentage', type: 'string', title: 'Percentuale' }),
    defineField({
      name: 'status',
      type: 'string',
      title: 'Stato',
      options: { list: ['attivo', 'in_scadenza', 'scaduto'] },
    }),
    defineField({ name: 'deadline', type: 'string', title: 'Scadenza' }),
    defineField({ name: 'requirements', type: 'array', title: 'Requisiti', of: [{ type: 'string' }] }),
    defineField({ name: 'icon', type: 'string', title: 'Icona (nome lucide)' }),
    defineField({ name: 'order', type: 'number', title: 'Ordine' }),
  ],
});
