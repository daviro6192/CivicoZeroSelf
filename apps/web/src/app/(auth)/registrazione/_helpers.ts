import { NAME_MIN, PASSWORD_MIN, STUDIO_NAME_MIN } from '@/lib/validators';
import type { GdprState, RegistrationForm } from './_components';

export type StepNum = 1 | 2 | 3;

function validateStudioStep(form: RegistrationForm): string | null {
  if (form.studioName.trim().length < STUDIO_NAME_MIN) {
    return `Inserisci un nome studio (almeno ${String(STUDIO_NAME_MIN)} caratteri)`;
  }
  return null;
}

function validateAdminStep(form: RegistrationForm): string | null {
  if (form.firstName.trim().length < NAME_MIN) {
    return 'Inserisci il tuo nome';
  }
  if (form.lastName.trim().length < NAME_MIN) {
    return 'Inserisci il tuo cognome';
  }
  if (!form.email.trim() || !form.email.includes('@')) {
    return 'Inserisci un indirizzo email valido';
  }
  if (form.phone.trim().length < 7) {
    return 'Inserisci un numero di telefono valido';
  }
  return null;
}

function validateSecurityStep(form: RegistrationForm, gdpr: GdprState, turnstileToken: string): string | null {
  if (form.password.length < PASSWORD_MIN) {
    return `La password deve avere almeno ${String(PASSWORD_MIN)} caratteri`;
  }
  if (form.password !== form.confirmPassword) {
    return 'Le password non coincidono';
  }
  if (!gdpr.acceptPrivacyPolicy || !gdpr.acceptTerms) {
    return 'Devi accettare Privacy Policy e Termini per continuare';
  }
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
    return 'Completa la verifica anti-bot';
  }
  return null;
}

export function validateStep(
  step: StepNum,
  form: RegistrationForm,
  gdpr: GdprState,
  turnstileToken: string,
): string | null {
  if (step === 1) {
    return validateStudioStep(form);
  }
  if (step === 2) {
    return validateAdminStep(form);
  }
  return validateSecurityStep(form, gdpr, turnstileToken);
}
