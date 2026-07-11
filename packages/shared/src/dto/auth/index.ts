import { FieldDefine } from '../../decorators';
import { ROLES, Role } from '../../types/enums';

// --- Session (defined first, referenced by AuthTokensDto) ---

export class SessionDto {
  @FieldDefine({ description: 'session id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'client ip address', example: '192.168.1.1' })
  ip: string;

  @FieldDefine({ description: 'browser user agent', example: 'Chrome 120, macOS' })
  userAgent: string;

  @FieldDefine({ description: 'session created at', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'last active timestamp', type: 'date' })
  lastActive: string;

  @FieldDefine({ description: 'whether this is the current session', type: 'boolean', example: true })
  current: boolean;
}

// --- Login ---

export class LoginDto {
  @FieldDefine({ description: 'user email', format: 'email', example: 'admin@studio.it' })
  email: string;

  @FieldDefine({ description: 'user password', minLength: 8, example: 'password123' })
  password: string;

  @FieldDefine({ description: 'cloudflare turnstile token', required: false })
  turnstileToken?: string;
}

export class LoginConfirmDto {
  @FieldDefine({ description: 'user email', format: 'email', example: 'admin@studio.it' })
  email: string;

  @FieldDefine({ description: 'user password', minLength: 8, example: 'password123' })
  password: string;

  @FieldDefine({ description: 'force disconnect oldest session', type: 'boolean', example: true })
  forceDisconnect: boolean;
}

// --- Register ---

export class RegisterDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, example: 'Marco' })
  firstName: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, example: 'Rossi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'marco.rossi@studio.it' })
  email: string;

  @FieldDefine({ description: 'password', minLength: 8, maxLength: 128, example: 'password123' })
  password: string;

  @FieldDefine({ description: 'studio name', minLength: 2, maxLength: 100, example: 'Studio Rossi & Associati' })
  studioName: string;

  @FieldDefine({ description: 'phone number', format: 'phone', required: false, example: '+39 02 1234567' })
  phone?: string;

  @FieldDefine({ description: 'accept privacy policy', type: 'boolean', example: true })
  acceptPrivacyPolicy: boolean;

  @FieldDefine({ description: 'accept terms of service', type: 'boolean', example: true })
  acceptTerms: boolean;

  @FieldDefine({ description: 'accept marketing emails', type: 'boolean', required: false, example: false })
  acceptMarketing?: boolean;

  @FieldDefine({ description: 'cloudflare turnstile token' })
  turnstileToken: string;
}

// --- Auth Tokens ---

export class RoleChoiceDto {
  @FieldDefine({ description: 'role identifier', example: 'admin' })
  role: string;

  @FieldDefine({ description: 'studio id linked to this role', format: 'uuid', required: false })
  studioId?: string;

  @FieldDefine({ description: 'studio name if applicable', required: false })
  studioName?: string;

  @FieldDefine({ description: 'human readable label for the picker', example: 'Amministratore - Studio Rossi' })
  label: string;
}

export class AuthTokensDto {
  @FieldDefine({ description: 'jwt access token', example: 'eyJhbGciOiJIUzI1NiIs...' })
  accessToken: string;

  @FieldDefine({ description: 'jwt refresh token', example: 'eyJhbGciOiJIUzI1NiIs...' })
  refreshToken: string;

  @FieldDefine({ description: 'requires 2fa verification', type: 'boolean', required: false, example: false })
  requires2FA?: boolean;

  @FieldDefine({ description: 'requires session confirmation due to limit', type: 'boolean', required: false })
  requiresSessionConfirm?: boolean;

  @FieldDefine({ description: 'active sessions when limit reached', type: [SessionDto], required: false })
  activeSessions?: SessionDto[];

  @FieldDefine({
    description: 'true when user has multiple roles available; client should show role picker',
    type: 'boolean',
    required: false,
  })
  requiresRoleChoice?: boolean;

  @FieldDefine({
    description: 'available role contexts when multi-role; pick one with POST /auth/switch-role',
    type: [RoleChoiceDto],
    required: false,
  })
  roleChoices?: RoleChoiceDto[];
}

export class UpgradeToAdminDto {
  @FieldDefine({ description: 'email of existing account', format: 'email', example: 'mario@email.it' })
  email: string;

  @FieldDefine({ description: 'current password of existing account', minLength: 8, maxLength: 128 })
  password: string;

  @FieldDefine({ description: 'name of the new studio', minLength: 2, maxLength: 80, example: 'Studio Rossi' })
  studioName: string;

  @FieldDefine({ description: 'override first name if needed', required: false })
  firstName?: string;

  @FieldDefine({ description: 'override last name if needed', required: false })
  lastName?: string;

  @FieldDefine({ description: 'cloudflare turnstile token' })
  turnstileToken: string;
}

export class SwitchRoleDto {
  @FieldDefine({ description: 'target role to switch to', example: 'admin' })
  role: string;
}

// --- Forgot / Reset Password ---

export class ForgotPasswordDto {
  @FieldDefine({ description: 'email address', format: 'email', example: 'admin@studio.it' })
  email: string;

  @FieldDefine({ description: 'cloudflare turnstile token' })
  turnstileToken: string;
}

export class ResetPasswordDto {
  @FieldDefine({ description: 'reset token from email', example: 'abc123def456' })
  token: string;

  @FieldDefine({ description: 'new password', minLength: 8, maxLength: 128, example: 'newPassword123' })
  password: string;
}

// --- Email verification ---

export class VerifyEmailDto {
  @FieldDefine({ description: 'email verification token from email', example: 'abc123def456' })
  token: string;
}

// --- Email change ---

export class RequestEmailChangeDto {
  @FieldDefine({ description: 'new email address', format: 'email', example: 'new@email.it' })
  newEmail: string;

  @FieldDefine({ description: 'current account password', minLength: 8, maxLength: 128, example: 'password123' })
  password: string;
}

export class ConfirmEmailChangeDto {
  @FieldDefine({ description: 'email change confirmation token', example: 'abc123def456' })
  token: string;
}

// --- Activate ---

export class ActivateDto {
  @FieldDefine({ description: 'activation token from invite', example: 'inv_abc123def456' })
  token: string;

  @FieldDefine({ description: 'chosen password', minLength: 8, maxLength: 128, example: 'password123' })
  password: string;

  @FieldDefine({ description: 'accept privacy policy', type: 'boolean', example: true })
  acceptPrivacyPolicy: boolean;

  @FieldDefine({ description: 'accept terms of service', type: 'boolean', example: true })
  acceptTerms: boolean;
}

export class ActivationInfoDto {
  @FieldDefine({ description: 'first name', example: 'Marco' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Rossi' })
  lastName: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'marco@condominio.it' })
  email: string;

  @FieldDefine({ description: 'building name (only for condomini)', required: false, example: 'Condominio Aurora' })
  buildingName?: string;
}

// --- Profile ---

export class UpdateProfileDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, required: false, example: 'Marco' })
  firstName?: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, required: false, example: 'Rossi' })
  lastName?: string;

  @FieldDefine({ description: 'phone number', format: 'phone', required: false, example: '+39 02 1234567' })
  phone?: string;

  @FieldDefine({ description: 'onboarding tour completed', type: 'boolean', required: false, example: true })
  onboardingCompleted?: boolean;

  @FieldDefine({ description: 'onboarding checklist state', required: false })
  onboardingChecklist?: Record<string, boolean>;
}

export class UpdatePasswordDto {
  @FieldDefine({ description: 'current password', minLength: 8, example: 'oldPassword123' })
  currentPassword: string;

  @FieldDefine({ description: 'new password', minLength: 8, maxLength: 128, example: 'newPassword123' })
  newPassword: string;
}

// --- User Profile Response ---

export class UserProfileDto {
  @FieldDefine({ description: 'user id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name', example: 'Marco' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Rossi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'marco.rossi@studio.it' })
  email: string;

  @FieldDefine({ description: 'phone number', required: false, example: '+39 02 1234567' })
  phone?: string;

  @FieldDefine({ description: 'user role', values: ROLES })
  role: Role;

  @FieldDefine({ description: 'studio id', format: 'uuid', required: false })
  studioId?: string;

  @FieldDefine({ description: 'account active', type: 'boolean', example: true })
  isActive: boolean;

  @FieldDefine({ description: 'totp 2fa enabled', type: 'boolean', example: false })
  totpEnabled: boolean;

  @FieldDefine({ description: 'email 2fa enabled', type: 'boolean', example: false })
  email2faEnabled: boolean;

  @FieldDefine({ description: 'onboarding completed', type: 'boolean', example: false })
  onboardingCompleted: boolean;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Condomino buildings ---

export class MyBuildingDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'condomino record id for this building', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'managing studio name', example: 'Studio Rossi' })
  studioName: string;
}

// --- TOTP / Email-2FA ---

export class TotpSetupDto {
  @FieldDefine({ description: 'current account password', minLength: 8, maxLength: 128, example: 'password123' })
  currentPassword: string;
}

export class TotpVerifyDto {
  @FieldDefine({
    description: 'six digit otp code from authenticator app',
    minLength: 6,
    maxLength: 6,
    example: '123456',
  })
  code: string;
}

export class TotpDisableDto {
  @FieldDefine({ description: 'six digit otp code', minLength: 6, maxLength: 6, example: '123456' })
  code: string;

  @FieldDefine({ description: 'current account password', minLength: 8, maxLength: 128, example: 'password123' })
  currentPassword: string;
}

export class LoginVerify2faDto {
  @FieldDefine({ description: 'temporary 2fa token issued at login', example: 'tmp_abc123def456' })
  tempToken: string;

  @FieldDefine({ description: 'six digit otp code', minLength: 6, maxLength: 6, example: '123456' })
  code: string;
}

export class ToggleEmail2faDto {
  @FieldDefine({ description: 'enable or disable email-based 2fa', type: 'boolean', example: true })
  enabled: boolean;

  @FieldDefine({ description: 'current account password', minLength: 8, maxLength: 128, example: 'password123' })
  currentPassword: string;
}

// --- Passkey (WebAuthn) ---

export class PasskeyLoginOptionsDto {
  @FieldDefine({ description: 'email for usernameless or hint flow', format: 'email', required: false })
  email?: string;
}

export class PasskeyLoginVerifyDto {
  @FieldDefine({ description: 'webauthn authentication response payload', type: 'object', example: {} })
  response: Record<string, unknown>;

  @FieldDefine({ description: 'user id when client supplies it', format: 'uuid', required: false })
  userId?: string;
}

export class PasskeyVerifyRegistrationDto {
  @FieldDefine({ description: 'webauthn registration response payload', type: 'object', example: {} })
  response: Record<string, unknown>;

  @FieldDefine({ description: 'human readable passkey label', minLength: 1, maxLength: 80, example: 'iPhone Touch ID' })
  name: string;
}

export class PasskeyDeleteDto {
  @FieldDefine({ description: 'current account password', minLength: 8, maxLength: 128, example: 'password123' })
  currentPassword: string;
}
