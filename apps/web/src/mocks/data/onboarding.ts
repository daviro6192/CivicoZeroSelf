import type { OnboardingStateDto } from '@civicozero/shared/dto/onboarding';

export const onboardingState: OnboardingStateDto = {
  tourCompleted: true,
  hasBuilding: true,
  hasUnit: true,
  hasCondomino: true,
  hasInvitedCondomino: false,
  hasDocument: true,
  hasConfiguredTemplates: false,
  hasExploredFinance: false,
  checklistDismissed: false,
  completedSteps: 4,
  totalSteps: 7,
};

interface ChecklistItem {
  key: string;
  label: string;
  description: string;
  completed: boolean;
  href: string;
}

export const onboardingChecklist: ChecklistItem[] = [
  {
    key: 'building',
    label: 'Crea primo immobile',
    description: 'Aggiungi il primo condominio da gestire con indirizzo e dati catastali',
    completed: true,
    href: '/buildings/new',
  },
  {
    key: 'unit',
    label: 'Aggiungi unita',
    description: 'Inserisci le unita immobiliari con i relativi millesimi',
    completed: true,
    href: '/buildings/b1/units',
  },
  {
    key: 'condomino',
    label: 'Invita condomini',
    description: 'Aggiungi i condomini e invia gli inviti per accedere al portale',
    completed: false,
    href: '/condomini',
  },
  {
    key: 'smtp',
    label: 'Configura SMTP',
    description: 'Imposta il server email per inviare comunicazioni personalizzate',
    completed: false,
    href: '/settings/email',
  },
  {
    key: 'document',
    label: 'Carica documento',
    description: 'Carica il primo documento condominiale (regolamento, verbale, ecc.)',
    completed: true,
    href: '/documents',
  },
  {
    key: 'assembly',
    label: 'Crea assemblea',
    description: 'Pianifica la prima assemblea condominiale con ordine del giorno',
    completed: true,
    href: '/assemblies/new',
  },
  {
    key: 'branding',
    label: 'Configura branding',
    description: 'Personalizza logo e colori dello studio per le comunicazioni',
    completed: false,
    href: '/settings/branding',
  },
];
