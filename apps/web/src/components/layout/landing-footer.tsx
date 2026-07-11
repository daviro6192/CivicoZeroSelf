import { type ReactElement } from 'react';
import Link from 'next/link';

interface FooterLink {
  label: string;
  href: string;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const COLUMNS: FooterColumn[] = [
  {
    title: 'Prodotto',
    links: [
      { label: 'Studio', href: '/studio/dashboard' },
      { label: 'Connect', href: '/connect/home' },
      { label: 'Pricing', href: '/scegli-piano' },
    ],
  },
  {
    title: 'Risorse',
    links: [
      { label: 'FAQ', href: '/faq' },
      { label: 'Contattaci', href: '/contattaci' },
      { label: 'Webinar', href: '/webinar' },
      { label: 'Attivazione QR', href: '/attivazione-qr' },
    ],
  },
  {
    title: 'Legale',
    links: [
      { label: 'Privacy Policy', href: '/privacy' },
      { label: 'Termini di Servizio', href: '/termini' },
      { label: 'Cookie Policy', href: '/cookie-policy' },
    ],
  },
];

export function LandingFooter(): ReactElement {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-8 sm:gap-10">
          {/* Brand */}
          <div className="sm:col-span-3 md:col-span-1 text-center sm:text-left">
            <div className="flex justify-center sm:justify-start items-center gap-2.5 mb-4 sm:mb-5">
              <img src="/logo.svg" alt="CivicoZero" className="h-9 w-auto brightness-0 invert" />
            </div>
            <p className="text-sm text-gray-400 leading-relaxed max-w-md mx-auto sm:mx-0">
              La piattaforma digitale per la gestione condominiale moderna.
            </p>
          </div>

          {/* Columns */}
          {COLUMNS.map((col) => (
            <div key={col.title} className="text-center sm:text-left">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3 sm:mb-4">
                {col.title}
              </h3>
              <ul className="space-y-2 sm:space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-gray-400 hover:text-white transition-colors duration-200"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} Civico Zero. Tutti i diritti riservati.
          </p>
          <p className="text-xs text-gray-600">Made in Italy</p>
        </div>
      </div>
    </footer>
  );
}
