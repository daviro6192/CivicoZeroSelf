// decorators
export { FieldDefine, ControllerDefine } from './decorators';
export type { FieldDefineOptions, ControllerDefineOptions, HttpMethod, FieldType, PrimitiveType } from './decorators';

// dto — pagination
export { PaginatedQueryDto, PaginatedResponseDto, PaginationMeta } from './dto/pagination';

// dto — auth
// prettier-ignore
export { LoginDto, LoginConfirmDto, RegisterDto, AuthTokensDto, ForgotPasswordDto, ResetPasswordDto, VerifyEmailDto, RequestEmailChangeDto, ConfirmEmailChangeDto, ActivateDto, ActivationInfoDto, UpdateProfileDto, UpdatePasswordDto, SessionDto, UserProfileDto, MyBuildingDto, TotpSetupDto, TotpVerifyDto, TotpDisableDto, LoginVerify2faDto, ToggleEmail2faDto, PasskeyLoginOptionsDto, PasskeyLoginVerifyDto, PasskeyVerifyRegistrationDto, PasskeyDeleteDto, RoleChoiceDto, UpgradeToAdminDto, SwitchRoleDto } from './dto/auth';

// dto — buildings
export {
  CreateBuildingDto,
  UpdateBuildingDto,
  BuildingResponseDto,
  ListBuildingsQueryDto,
  BulkCreateUnitItemDto,
  BulkCreateBuildingImportDto,
  BulkCreateBuildingImportErrorDto,
  BulkCreateBuildingImportResponseDto,
} from './dto/buildings';

// dto — bulk import
export * from './dto/bulk-import';

// dto — building access requests
export {
  PublicBuildingInfoDto,
  PublicCreateAccessRequestDto,
  PublicCreateAccessRequestResponseDto,
  GenerateBuildingQrResponseDto,
  AccessRequestResponseDto,
  ListAccessRequestsQueryDto,
  ApproveAccessRequestNewUnitDto,
  ApproveAccessRequestDto,
  RejectAccessRequestDto,
} from './dto/building-access-requests';

// dto — units
export {
  CreateUnitDto,
  UpdateUnitDto,
  UnitResponseDto,
  UnitCondominoDto,
  CreateUnitCondominoEntryDto,
  AddUnitCondominoDto,
  UpdateUnitCondominoDto,
  CreateCondominoInlineDto,
  ListUnitsQueryDto,
  TransferUnitDto,
  UnitOwnershipHistoryItemDto,
  UnitsImportRowErrorDto,
  UnitsImportResponseDto,
} from './dto/units';

// dto — condomini
export {
  CreateCondominoDto,
  UpdateCondominoDto,
  CondominoResponseDto,
  CondominoSummaryDto,
  CondominoUnitDto,
  CondominoUnitSummaryDto,
  CondominoUnitAssignmentDto,
  CondominoIbanDto,
  CondominoIbanInputDto,
  ListCondominiQueryDto,
  InviteCondominoDto,
  BulkCreateCondominoItemDto,
  BulkCreateCondominoDto,
  BulkCreateCondominoErrorDto,
  BulkCreateCondominoResponseDto,
} from './dto/condomini';

// dto — finance
// prettier-ignore
export { CreateTransactionDto, UpdateTransactionDto, TransactionResponseDto, CreateTransactionResponseDto, BalanceSheetLineProposalDto, ApplyBalanceProposalDto, ListTransactionsQueryDto, CashBalanceResponseDto, ReserveFundStatusResponseDto, BalanceHistoryQueryDto, BalanceHistoryEntryDto, YearlyBreakdownDto, BalanceHistoryResponseDto, RateResponseDto, ListRatesQueryDto, GenerateRatesDto, PayRateDto, ListBalanceSheetsQueryDto, CreateBalanceSheetDto, UpdateBalanceSheetDto, LockBalanceSheetDto, BalanceSheetResponseDto, BalanceSheetLineDto, BalanceSheetLineInputDto, ExpenseDistributionDto, ExpenseCategoryBreakdownDto, CreateCreditNoteDto, ListCreditNotesQueryDto, CreditNoteResponseDto, GenerateAnnualReportDto, AnnualReportExpenseCategoryInputDto, UpdateAnnualReportDto, ApproveAnnualReportDto, ListAnnualReportsQueryDto, AnnualReportResponseDto, BudgetComparisonQueryDto, BudgetComparisonLineDto, BudgetComparisonSupplierRefDto, BudgetComparisonResponseDto, BulkCreateTransactionItemDto, BulkCreateTransactionsDto, BulkCreateTransactionErrorDto, BulkCreateTransactionsResponseDto, AccountResponseDto, CreateAccountDto, UpdateAccountDto, ListAccountsQueryDto, SeedAccountsDto, CreateJournalLineDto, JournalLineResponseDto, CreateJournalEntryDto, ReverseJournalEntryDto, JournalEntryResponseDto, ListJournalEntriesQueryDto, UpdateNotaIntegrativaDto, StatementQueryDto, StatementLineDto, StatementSectionDto, StatoPatrimonialeDto, ContoEconomicoDto, StatementResponseDto, ConsuntivoLineDto, ConsuntivoGroupDto, ConsuntivoResponseDto, GetBudgetQueryDto, CreateBudgetFromConsuntivoDto, BudgetLineInputDto, UpdateBudgetDto, BudgetLineResponseDto, BudgetResponseDto, CondominialIncomeQueryDto, IncomeLetterQueryDto, CondominialIncomeShareDto, CondominialIncomeResponseDto, SendIncomeLettersDto, SendIncomeLettersResponseDto, IMU_RATE, CreateCommonPropertyDto, UpdateCommonPropertyDto, ListCommonPropertiesQueryDto, CommonPropertyResponseDto, ImuSummaryQueryDto, ImuUnitShareDto, ImuSummaryResponseDto, GenerateImuF24Dto, F24_STATES, F24PendingItemDto, F24PendingMonthDto, F24PendingResponseDto, GetF24PendingQueryDto, GenerateF24Dto, F24LineResponseDto, F24ResponseDto, ListF24QueryDto, MarkF24PaidDto, F24AlertsResponseDto, GenerateCuDto, CuQueryDto, CuCertificationDto, SendCuDto, SendCuResponseDto, Modello770QueryDto, Modello770RigaStDto, Modello770ResponseDto, QuadroAcQueryDto, QuadroAcRowDto, QuadroAcBuildingDto, QuadroAcResponseDto, CreateBuildingWorkDto, UpdateBuildingWorkDto, ListBuildingWorksQueryDto, BuildingWorkResponseDto, AddWorkPaymentDto, WorkDeductionRowDto, WorkDeductionsResponseDto, BankMovementResponseDto, ListBankMovementsQueryDto, AssignBankMovementDto, UpdateBankMovementDto, ImportBankStatementFileResultDto, ImportBankStatementsPerBuildingDto, ImportBankStatementsSummaryDto, ImportBankStatementsResponseDto, MATCH_SEVERITIES, ReconciliationTargetDto, ReconciliationProposalDto, ReconciliationMovementDto, UnmatchedInvoiceDto, OpenRateDto, ReconciliationDashboardDto, ReconciliationQueryDto, ConfirmMatchLineDto, ConfirmReconciliationDto } from './dto/finance';
export type { MatchSeverityDto, F24StateDto, ImuRataDto } from './dto/finance';

// dto — suppliers
export * from './dto/suppliers';

// dto — tickets
export {
  CreateTicketDto,
  UpdateTicketDto,
  TicketResponseDto,
  TicketMessageDto,
  TicketMessageAttachmentDto,
  UploadTicketAttachmentDto,
  CreateMessageDto,
  ListTicketsQueryDto,
} from './dto/tickets';

// dto — maintenance
export {
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  MaintenanceResponseDto,
  ListMaintenancesQueryDto,
  BulkCreateMaintenanceDto,
  BulkCreateMaintenanceItemDto,
  BulkCreateMaintenanceErrorDto,
  BulkCreateMaintenanceResponseDto,
} from './dto/maintenance';
export {
  MaintenanceAttachmentResponseDto,
  AttachMaintenanceDocumentDto,
  UpdateMaintenanceAttachmentDto,
} from './dto/maintenance/attachments';

// dto — assemblies
export {
  CreateAssemblyDto,
  UpdateAssemblyDto,
  AssemblyResponseDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  AgendaItemResponseDto as AssemblyAgendaItemResponseDto,
  CreateResolutionDto,
  UpdateResolutionDto,
  ResolutionResponseDto,
  ParticipantResponseDto,
  RsvpDto,
  StartAssemblyDto,
  UpdateParticipantDto,
  BulkPresenceItemDto,
  BulkPresenceUpdateDto,
  UpdatePresidencyDto,
  GenerateConvocationDto,
  GenerateMinutesDto,
  SuggestedAgendaItemDto,
  AttendanceReportDto,
  AttendanceEntryDto,
  ListAssembliesQueryDto,
  AssemblyConstraintsDto,
  AssemblyAttachmentResponseDto,
  AttachAssemblyDocumentDto,
  UpdateAssemblyAttachmentDto,
  ListAssemblyAttachmentsQueryDto,
} from './dto/assemblies';

// dto — documents
export {
  UploadDocumentDto,
  UpdateDocumentDto,
  DocumentResponseDto,
  ListDocumentsQueryDto,
  RegistroQueryDto,
  REGISTRO_TYPES,
} from './dto/documents';
export type { RegistroType } from './dto/documents';

// dto — communications
export {
  CreateCommunicationDto,
  UpdateCommunicationDto,
  CommunicationResponseDto,
  CommunicationRecipientDto,
  CommunicationMessageDto,
  CreateCommunicationMessageDto,
  ListCommunicationsQueryDto,
} from './dto/communications';

// dto — notifications
export { NotificationResponseDto, NotificationPreferencesDto, ListNotificationsQueryDto } from './dto/notifications';

// dto — delinquency
export { DelinquencyResponseDto, DelinquencySummaryDto, ListDelinquenciesQueryDto } from './dto/delinquency';

// dto — billing
export { CheckoutDto, SubscriptionResponseDto, PaymentResponseDto } from './dto/billing';

// dto — ai
// prettier-ignore
export { AiAnalyzeDocumentRequestDto, AiSummarizeBalanceRequestDto, AiJobResponseDto, AiUsageResponseDto, AiUsageEntryDto, ExtractEntityRequestDto, ExtractedInvoiceDto, ExtractedBalanceSheetDto, ExtractedBalanceSheetLineDto, ExtractedAssemblyDto, ExtractedAssemblyAgendaItemDto, SupplierCreateInlineDto, CreateInvoiceFromDocumentDto, CreateBalanceSheetFromDocumentDto, CreateBalanceSheetFromDocumentLineDto, CreateAssemblyFromDocumentDto, CreateAssemblyFromDocumentAgendaItemDto } from './dto/ai';

// dto — cms
export {
  CmsPageResponseDto,
  CmsHeroStatDto,
  CmsHomepageStepDto,
  CmsHomepageDto,
  CmsSlugDto,
  CmsLandingPageDto,
  CmsFeatureDto,
  CmsTestimonialDto,
  CmsFaqDto,
  CmsWebinarDto,
  CmsIncentivoDto,
  CmsSubProcessorDto,
  CmsSiteSettingsDto,
  CmsLegalPageDto,
  CmsPageRefDto,
} from './dto/cms';

// dto — contact
export { CreateContactDto } from './dto/contact';

// dto — studio
export {
  UpdateStudioDto,
  StudioResponseDto,
  SmtpConfigDto,
  SmtpConfigResponseDto,
  InviteStaffDto,
  StaffResponseDto,
  StudioInviteCondominoDto,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  EmailTemplateResponseDto,
  ListEmailJobsQueryDto,
  EmailJobResponseDto,
  EmailQueueStatsDto,
  StudioPlanFeaturesDto,
  StorageQuotaDto,
} from './dto/studio';

// dto — admin
export {
  AdminStudioResponseDto,
  AdminDashboardDto,
  QueueResponseDto,
  QueueJobResponseDto,
  SystemMetricsResponseDto,
  BreachReportDto,
  AdminAiUsageQueryDto,
  AdminAiUsageDto,
  AiQueueStatsDto,
  AiQueueJobDto,
  AdminSubscriptionDto,
  AdminPaymentDto,
  AdminActivityLogDto,
  AdminActivityLogQueryDto,
  AiQuotaOverrideDto,
  AiQuotaOverrideResponseDto,
  InviteSuperuserDto,
  AdminSuperuserDto,
  AdminCouponCreateDto,
  AdminCouponDto,
  AdminCouponRedemptionDto,
  COUPON_TYPES,
  COUPON_DURATIONS,
  AdminAiConfigDto,
  UpdateAdminAiConfigDto,
  TestAdminAiConfigDto,
  TestAdminAiConfigResponseDto,
} from './dto/admin';
export type { CouponType, CouponDuration } from './dto/admin';

// dto — gdpr
// prettier-ignore
export { ConsentRecordDto, CreateConsentRecordDto, CookieConsentDto, DataExportRequestDto, DeletionRequestDto } from './dto/gdpr';

// dto — agenda
export { AgendaItemResponseDto, ListAgendaQueryDto } from './dto/agenda';

// dto — dashboard
export { StudioDashboardDto, BuildingDashboardDto, MonthlyBalanceDto, MonthlyDelinquencyDto } from './dto/dashboard';

// dto — plans
export { PlanResponseDto, PlanConfigDto, CreatePlanDto, UpdatePlanDto } from './dto/plans';

// dto — onboarding
export { OnboardingStateDto } from './dto/onboarding';

// dto — legal
export * from './dto/legal';

// types
export * from './types/enums';

// errors
export { ERROR_CODES } from './errors/error-codes';
export type { ErrorCode, ErrorResponse } from './errors/error-codes';

// dto — search
export * from './dto/search';

// dto — invoices
export * from './dto/invoices';

// utils
export { paginateQuery, buildPaginationMeta } from './utils/paginate';
export { formatDate, formatDateTime, formatTime } from './utils/date';
export { computeFiscalYear, fiscalYearRange } from './utils/fiscal-year';
export { stripHtmlTags, sanitizeTextField } from './utils/sanitize';
