export const SUB_PROCESSORS = [
  {
    name: 'Stripe',
    purpose: 'Payment processing and subscription management',
    country: 'EU + US',
    dpaSignedAt: '2024-01-15',
    dataTypes: ['payment data', 'email addresses', 'billing addresses'],
    privacyPolicyUrl: 'https://stripe.com/privacy',
  },
  {
    name: 'Garage S3',
    purpose: 'Document and file storage',
    country: 'EU',
    dpaSignedAt: '2024-01-15',
    dataTypes: ['uploaded documents', 'file metadata'],
    privacyPolicyUrl: 'https://garagehq.deuxfleurs.fr/',
  },
  {
    name: 'Redis',
    purpose: 'Session management and caching',
    country: 'EU',
    dpaSignedAt: '2024-01-15',
    dataTypes: ['session tokens', 'cached user data'],
    privacyPolicyUrl: 'https://redis.io/legal/privacy-policy/',
  },
  {
    name: 'OpenRouter',
    purpose: 'AI-powered document analysis and text generation',
    country: 'US',
    dpaSignedAt: '2024-03-01',
    dataTypes: ['document text excerpts', 'anonymized metadata'],
    privacyPolicyUrl: 'https://openrouter.ai/privacy',
  },
] as const;
