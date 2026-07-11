import { defineType, defineField } from 'sanity';

export const siteSettings = defineType({
  name: 'siteSettings',
  type: 'document',
  title: 'Impostazioni Sito',
  fields: [
    defineField({ name: 'siteName', type: 'string', title: 'Nome Sito', initialValue: 'Civico Zero' }),
    defineField({ name: 'tagline', type: 'string', title: 'Tagline' }),
    defineField({ name: 'ctaPrimaryLabel', type: 'string', title: 'CTA Primaria - Label' }),
    defineField({ name: 'ctaPrimaryLink', type: 'string', title: 'CTA Primaria - Link' }),
    defineField({ name: 'ctaSecondaryLabel', type: 'string', title: 'CTA Secondaria - Label' }),
    defineField({ name: 'ctaSecondaryLink', type: 'string', title: 'CTA Secondaria - Link' }),
    defineField({ name: 'footerDescription', type: 'text', title: 'Footer - Descrizione' }),
    defineField({ name: 'contactEmail', type: 'string', title: 'Email Contatto' }),
    defineField({ name: 'contactPhone', type: 'string', title: 'Telefono Contatto' }),
    defineField({ name: 'contactAddress', type: 'text', title: 'Indirizzo' }),
  ],
});
