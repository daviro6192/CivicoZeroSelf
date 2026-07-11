import * as React from 'react';
import { render } from '@react-email/render';
import { DelinquencyReminder, DelinquencyReminderProps } from './delinquency-reminder';
import { UnitTransferNotification, UnitTransferNotificationProps } from './unit-transfer-notification';
import { AssemblyConvocation, AssemblyConvocationProps } from './assembly-convocation';
import { AssemblyMinutes, AssemblyMinutesProps } from './assembly-minutes';
import { PasswordReset, PasswordResetProps } from './password-reset';
import { CondominoInvite, CondominoInviteProps } from './condomino-invite';
import { SupplierInvite, SupplierInviteProps } from './supplier-invite';
import { StaffInvite, StaffInviteProps } from './staff-invite';
import { ContactNotification, ContactNotificationProps } from './contact-notification';
import { ContactConfirmation, ContactConfirmationProps } from './contact-confirmation';
import { TicketNotification, TicketNotificationProps } from './ticket-notification';
import { CommunicationWrapper, CommunicationWrapperProps } from './communication-wrapper';
import { CondominoStale, CondominoStaleProps } from './condomino-stale';
import { WelcomePlan, WelcomePlanProps } from './billing/welcome-plan';
import { PaymentReceipt, PaymentReceiptProps } from './billing/payment-receipt';
import { PaymentFailed, PaymentFailedProps } from './billing/payment-failed';
import { SubscriptionCanceled, SubscriptionCanceledProps } from './billing/subscription-canceled';
import { PlanChanged, PlanChangedProps } from './billing/plan-changed';
import { SubscriptionExpiring, SubscriptionExpiringProps } from './billing/subscription-expiring';
import { PaymentMethodRemoved, PaymentMethodRemovedProps } from './billing/payment-method-removed';
import { TrialEnding, TrialEndingProps } from './billing/trial-ending';
import { RateGenerated, RateGeneratedProps } from './finance/rate-generated';
import { RatePaid, RatePaidProps } from './finance/rate-paid';
import { RateDueSoon, RateDueSoonProps } from './finance/rate-due-soon';
import { CreditNoteEmitted, CreditNoteEmittedProps } from './finance/credit-note-emitted';
import { BalanceSheetPublished, BalanceSheetPublishedProps } from './finance/balance-sheet-published';
import { AnnualReportApproved, AnnualReportApprovedProps } from './finance/annual-report-approved';
import { GdprConsentRevoked, GdprConsentRevokedProps } from './gdpr/consent-revoked';
import { GdprExportRequested, GdprExportRequestedProps } from './gdpr/export-requested';
import { GdprDeletionRequested, GdprDeletionRequestedProps } from './gdpr/deletion-requested';
import { SecurityAlert, SecurityAlertProps } from './gdpr/security-alert';
import { StaffDisabled, StaffDisabledProps } from './gdpr/staff-disabled';
import { WelcomeRegistration, WelcomeRegistrationProps } from './welcome-registration';
import { EmailVerification, EmailVerificationProps } from './email-verification';
import { EmailChange, EmailChangeProps } from './email-change';
import { Email2faCode, Email2faCodeProps } from './email-2fa-code';
import { AssemblyUpdate, AssemblyUpdateProps } from './assembly-update';
import { SimpleNotification, SimpleNotificationProps } from './simple-notification';

export async function renderDelinquencyReminder(props: DelinquencyReminderProps): Promise<string> {
  return render(React.createElement(DelinquencyReminder, props));
}

export async function renderUnitTransferNotification(props: UnitTransferNotificationProps): Promise<string> {
  return render(React.createElement(UnitTransferNotification, props));
}

export async function renderAssemblyConvocation(props: AssemblyConvocationProps): Promise<string> {
  return render(React.createElement(AssemblyConvocation, props));
}

export async function renderAssemblyMinutes(props: AssemblyMinutesProps): Promise<string> {
  return render(React.createElement(AssemblyMinutes, props));
}

export async function renderPasswordReset(props: PasswordResetProps): Promise<string> {
  return render(React.createElement(PasswordReset, props));
}

export async function renderCondominoInvite(props: CondominoInviteProps): Promise<string> {
  return render(React.createElement(CondominoInvite, props));
}

export async function renderSupplierInvite(props: SupplierInviteProps): Promise<string> {
  return render(React.createElement(SupplierInvite, props));
}

export async function renderStaffInvite(props: StaffInviteProps): Promise<string> {
  return render(React.createElement(StaffInvite, props));
}

export async function renderContactNotification(props: ContactNotificationProps): Promise<string> {
  return render(React.createElement(ContactNotification, props));
}

export async function renderContactConfirmation(props: ContactConfirmationProps): Promise<string> {
  return render(React.createElement(ContactConfirmation, props));
}

export async function renderTicketNotification(props: TicketNotificationProps): Promise<string> {
  return render(React.createElement(TicketNotification, props));
}

export async function renderCommunicationWrapper(props: CommunicationWrapperProps): Promise<string> {
  return render(React.createElement(CommunicationWrapper, props));
}

export async function renderCondominoStale(props: CondominoStaleProps): Promise<string> {
  return render(React.createElement(CondominoStale, props));
}

export async function renderWelcomePlan(props: WelcomePlanProps): Promise<string> {
  return render(React.createElement(WelcomePlan, props));
}

export async function renderPaymentReceipt(props: PaymentReceiptProps): Promise<string> {
  return render(React.createElement(PaymentReceipt, props));
}

export async function renderPaymentFailed(props: PaymentFailedProps): Promise<string> {
  return render(React.createElement(PaymentFailed, props));
}

export async function renderSubscriptionCanceled(props: SubscriptionCanceledProps): Promise<string> {
  return render(React.createElement(SubscriptionCanceled, props));
}

export async function renderPlanChanged(props: PlanChangedProps): Promise<string> {
  return render(React.createElement(PlanChanged, props));
}

export async function renderSubscriptionExpiring(props: SubscriptionExpiringProps): Promise<string> {
  return render(React.createElement(SubscriptionExpiring, props));
}

export async function renderPaymentMethodRemoved(props: PaymentMethodRemovedProps): Promise<string> {
  return render(React.createElement(PaymentMethodRemoved, props));
}

export async function renderTrialEnding(props: TrialEndingProps): Promise<string> {
  return render(React.createElement(TrialEnding, props));
}

export async function renderRateGenerated(props: RateGeneratedProps): Promise<string> {
  return render(React.createElement(RateGenerated, props));
}

export async function renderRatePaid(props: RatePaidProps): Promise<string> {
  return render(React.createElement(RatePaid, props));
}

export async function renderRateDueSoon(props: RateDueSoonProps): Promise<string> {
  return render(React.createElement(RateDueSoon, props));
}

export async function renderCreditNoteEmitted(props: CreditNoteEmittedProps): Promise<string> {
  return render(React.createElement(CreditNoteEmitted, props));
}

export async function renderBalanceSheetPublished(props: BalanceSheetPublishedProps): Promise<string> {
  return render(React.createElement(BalanceSheetPublished, props));
}

export async function renderAnnualReportApproved(props: AnnualReportApprovedProps): Promise<string> {
  return render(React.createElement(AnnualReportApproved, props));
}

export async function renderGdprConsentRevoked(props: GdprConsentRevokedProps): Promise<string> {
  return render(React.createElement(GdprConsentRevoked, props));
}

export async function renderGdprExportRequested(props: GdprExportRequestedProps): Promise<string> {
  return render(React.createElement(GdprExportRequested, props));
}

export async function renderGdprDeletionRequested(props: GdprDeletionRequestedProps): Promise<string> {
  return render(React.createElement(GdprDeletionRequested, props));
}

export async function renderSecurityAlert(props: SecurityAlertProps): Promise<string> {
  return render(React.createElement(SecurityAlert, props));
}

export async function renderStaffDisabled(props: StaffDisabledProps): Promise<string> {
  return render(React.createElement(StaffDisabled, props));
}

export async function renderWelcomeRegistration(props: WelcomeRegistrationProps): Promise<string> {
  return render(React.createElement(WelcomeRegistration, props));
}

export async function renderEmailVerification(props: EmailVerificationProps): Promise<string> {
  return render(React.createElement(EmailVerification, props));
}

export async function renderEmailChange(props: EmailChangeProps): Promise<string> {
  return render(React.createElement(EmailChange, props));
}

export async function renderEmail2faCode(props: Email2faCodeProps): Promise<string> {
  return render(React.createElement(Email2faCode, props));
}

export async function renderAssemblyUpdate(props: AssemblyUpdateProps): Promise<string> {
  return render(React.createElement(AssemblyUpdate, props));
}

export async function renderSimpleNotification(props: SimpleNotificationProps): Promise<string> {
  return render(React.createElement(SimpleNotification, props));
}
