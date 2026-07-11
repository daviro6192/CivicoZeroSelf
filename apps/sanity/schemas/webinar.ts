import { defineType, defineField } from 'sanity';

export const webinar = defineType({
  name: 'webinar',
  type: 'document',
  title: 'Webinar',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titolo', validation: (r) => r.required() }),
    defineField({ name: 'description', type: 'text', title: 'Descrizione' }),
    defineField({ name: 'date', type: 'date', title: 'Data' }),
    defineField({ name: 'time', type: 'string', title: 'Orario' }),
    defineField({ name: 'tag', type: 'string', title: 'Tag' }),
    defineField({ name: 'seats', type: 'number', title: 'Posti Disponibili' }),
    defineField({ name: 'attendees', type: 'number', title: 'Partecipanti' }),
    defineField({
      name: 'status',
      type: 'string',
      title: 'Stato',
      options: { list: ['upcoming', 'past'] },
      initialValue: 'upcoming',
    }),
    defineField({ name: 'recordingUrl', type: 'url', title: 'URL Registrazione' }),
  ],
});
