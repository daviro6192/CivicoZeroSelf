import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { CmsModule } from './cms/cms.module';
import { AuthModule } from './auth/auth.module';
import { StudioModule } from './studio/studio.module';
import { EmailModule } from './email/email.module';
import { ContactModule } from './contact/contact.module';
import { CondominiModule } from './condomini/condomini.module';
import { BuildingsModule } from './buildings/buildings.module';
import { BuildingAccessRequestsModule } from './building-access-requests/building-access-requests.module';
import { UnitsModule } from './units/units.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { TransactionsModule } from './transactions/transactions.module';
import { AccountingModule } from './accounting/accounting.module';
import { BankMovementsModule } from './bank-movements/bank-movements.module';
import { ReconciliationModule } from './reconciliation/reconciliation.module';
import { BudgetsModule } from './budgets/budgets.module';
import { F24Module } from './f24/f24.module';
import { CuModule } from './cu/cu.module';
import { Modello770Module } from './modello770/modello770.module';
import { QuadroAcModule } from './quadro-ac/quadro-ac.module';
import { BuildingWorksModule } from './building-works/building-works.module';
import { ImuModule } from './imu/imu.module';
import { CondominialIncomeModule } from './condominial-income/condominial-income.module';
import { InvoicesModule } from './invoices/invoices.module';
import { BalanceSheetsModule } from './balance-sheets/balance-sheets.module';
import { RatesModule } from './rates/rates.module';
import { DelinquenciesModule } from './delinquencies/delinquencies.module';
import { DocumentsModule } from './documents/documents.module';
import { TicketsModule } from './tickets/tickets.module';
import { MaintenancesModule } from './maintenances/maintenances.module';
import { AssembliesModule } from './assemblies/assemblies.module';
import { AnnualReportsModule } from './annual-reports/annual-reports.module';
import { CreditNotesModule } from './credit-notes/credit-notes.module';
import { CommunicationsModule } from './communications/communications.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AgendaModule } from './agenda/agenda.module';
import { AdminModule } from './admin/admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SearchModule } from './search/search.module';
import { LegalModule } from './legal/legal.module';
import { GdprModule } from './gdpr/gdpr.module';
import { BillingModule } from './billing/billing.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { PlansModule } from './plans/plans.module';
import { PlanFeaturesModule } from './plan-features/plan-features.module';
import { AiModule } from './ai/ai.module';
import { BulkImportModule } from './bulk-import/bulk-import.module';
import { RequestIdMiddleware } from './middleware/request-id.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
        redact: ['req.headers.authorization', 'req.headers.cookie'],
      },
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60000, limit: 10000 }],
    }),
    PrismaModule,
    RedisModule,
    CmsModule,
    AuthModule,
    StudioModule,
    EmailModule,
    ContactModule,
    CondominiModule,
    BuildingsModule,
    BuildingAccessRequestsModule,
    UnitsModule,
    SuppliersModule,
    TransactionsModule,
    AccountingModule,
    BankMovementsModule,
    ReconciliationModule,
    BudgetsModule,
    F24Module,
    CuModule,
    Modello770Module,
    QuadroAcModule,
    BuildingWorksModule,
    ImuModule,
    CondominialIncomeModule,
    InvoicesModule,
    BalanceSheetsModule,
    RatesModule,
    DelinquenciesModule,
    DocumentsModule,
    TicketsModule,
    MaintenancesModule,
    AssembliesModule,
    AnnualReportsModule,
    CreditNotesModule,
    CommunicationsModule,
    NotificationsModule,
    AgendaModule,
    AdminModule,
    DashboardModule,
    SearchModule,
    LegalModule,
    GdprModule,
    BillingModule,
    OnboardingModule,
    PlansModule,
    PlanFeaturesModule,
    AiModule,
    BulkImportModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
