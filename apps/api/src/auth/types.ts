export interface SessionInfo {
  id: string;
  ip: string;
  userAgent: string;
  createdAt: Date;
  lastActive: Date;
  current: boolean;
}

export interface RoleChoice {
  role: string;
  studioId: string | null;
  studioName?: string;
  label: string;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  requires2FA?: boolean;
  requiresSessionConfirm?: boolean;
  activeSessions?: SessionInfo[];
  requiresRoleChoice?: boolean;
  roleChoices?: RoleChoice[];
  roleSelectToken?: string;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  studioName: string;
  phone?: string;
  acceptPrivacyPolicy?: boolean;
  acceptTerms?: boolean;
  acceptMarketing?: boolean;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  roles?: string[];
  studioId: string | null;
  sessionId: string;
  impersonatedBy?: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: string;
  roles: string[];
  studioId: string | null;
  sessionId: string;
  impersonatedBy?: string;
  currentBuildingId?: string | null;
}

export interface TokenFamily {
  userId: string;
  tokens: string[];
  revoked: boolean;
}

export const USER_PROFILE_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  codiceFiscale: true,
  role: true,
  roles: true,
  isActive: true,
  totpEnabled: true,
  email2faEnabled: true,
  onboardingCompleted: true,
  onboardingChecklist: true,
  studioId: true,
  createdAt: true,
  updatedAt: true,
} as const;
