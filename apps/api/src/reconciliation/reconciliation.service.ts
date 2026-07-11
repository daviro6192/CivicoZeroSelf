import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import {
  ReconciliationDashboardDto,
  ConfirmReconciliationDto,
  ConfirmMatchLineDto,
  UnmatchedInvoiceDto,
  OpenRateDto,
} from '@civicozero/shared';
import { PrismaService, TxClient } from '../prisma/prisma.service';
import { JournalService } from '../accounting/journal.service';
import { F24StateService } from '../f24/f24-state.service';
import { classifyMovement, MatchableInvoice, MatchableRate } from './reconciliation.matcher';
import {
  applyReconciliationAccounting,
  invoiceLineEffect,
  AppliedLineEffect,
  InvoiceLineEffect,
  MovementForPosting,
} from './reconciliation.posting';
import { mapMovementToResponse, MOVEMENT_INCLUDE } from '../bank-movements/bank-movements.mappers';

const CENT = 0.005;
const MAX_DASHBOARD_MOVEMENTS = 200;

function rateLabel(rate: { quarter: string; year: number; unit: { number: string } }): string {
  return `Rata ${rate.quarter} ${String(rate.year)} - Unità ${rate.unit.number}`;
}

function targetCount(line: ConfirmMatchLineDto): number {
  return [line.invoiceId, line.rateId, line.accountCode].filter(Boolean).length;
}

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly journal: JournalService,
    private readonly f24State: F24StateService,
  ) {}

  async getDashboard(studioId: string, buildingId: string): Promise<ReconciliationDashboardDto> {
    await this.assertBuildingInStudio(buildingId, studioId);
    const [movements, invoices, rates] = await Promise.all([
      this.prisma.client.bankMovement.findMany({
        where: { buildingId, reconciled: false },
        include: MOVEMENT_INCLUDE,
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        take: MAX_DASHBOARD_MOVEMENTS,
      }),
      this.loadOpenInvoices(buildingId),
      this.loadOpenRates(buildingId),
    ]);
    return {
      movements: movements.map((movement) => {
        const classification = classifyMovement(
          {
            id: movement.id,
            amount: Number(movement.amount),
            sign: movement.sign,
            description: movement.description,
            counterpart: movement.counterpart ?? undefined,
            date: movement.date.toISOString().slice(0, 10),
          },
          invoices,
          rates,
        );
        return {
          movement: mapMovementToResponse(movement),
          severity: classification.severity,
          proposals: classification.proposals,
        };
      }),
      unmatchedInvoices: invoices.map(
        (invoice): UnmatchedInvoiceDto => ({
          id: invoice.id,
          number: invoice.number,
          supplierName: invoice.supplierName,
          issueDate: invoice.issueDate,
          amount: invoice.amount,
          residual: invoice.residual,
        }),
      ),
      openRates: rates.map((rate): OpenRateDto => ({ id: rate.id, label: rate.label, residual: rate.residual })),
    };
  }

  private async loadOpenInvoices(buildingId: string): Promise<(MatchableInvoice & { amount: number })[]> {
    const invoices = await this.prisma.client.invoice.findMany({
      where: { buildingId, state: 'acquired', status: 'unpaid', isActive: true, supplierId: { not: null } },
      include: { supplier: { select: { company: true } } },
      orderBy: { issueDate: 'asc' },
    });
    const matched = await this.prisma.client.bankMovementMatch.groupBy({
      by: ['invoiceId'],
      _sum: { amount: true },
      where: { invoiceId: { in: invoices.map((invoice) => invoice.id) } },
    });
    const matchedByInvoice = new Map(matched.map((row) => [row.invoiceId, Number(row._sum.amount ?? 0)]));
    // The bank pays the netto: the withheld ritenuta never reaches the supplier.
    return invoices
      .map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        supplierId: invoice.supplierId ?? '',
        supplierName: invoice.supplier?.company ?? invoice.supplierName ?? '',
        amount: Number(invoice.amount),
        residual:
          Number(invoice.amount) - Number(invoice.ritenutaAmount ?? 0) - (matchedByInvoice.get(invoice.id) ?? 0),
        issueDate: invoice.issueDate.toISOString().slice(0, 10),
      }))
      .filter((invoice) => invoice.residual > CENT);
  }

  private async loadOpenRates(buildingId: string): Promise<MatchableRate[]> {
    const rates = await this.prisma.client.rate.findMany({
      where: { buildingId, status: { not: 'paid' } },
      include: {
        unit: {
          include: {
            unitCondomini: {
              include: { condomino: { include: { user: { select: { firstName: true, lastName: true } } } } },
            },
          },
        },
      },
      orderBy: { dueDate: 'asc' },
      take: 300,
    });
    return rates
      .map((rate) => ({
        id: rate.id,
        label: rateLabel(rate),
        residual: Number(rate.amount) + Number(rate.lateInterestAmount) - Number(rate.paidAmount),
        condominoNames: rate.unit.unitCondomini.map((uc) =>
          `${uc.condomino.user.firstName} ${uc.condomino.user.lastName}`.trim(),
        ),
      }))
      .filter((rate) => rate.residual > CENT);
  }

  async confirm(studioId: string, dto: ConfirmReconciliationDto): Promise<void> {
    const movement = await this.resolveMovement(dto.movementId, studioId);
    this.validateLines(dto.matches, Number(movement.amount));
    const posting: MovementForPosting = {
      id: movement.id,
      buildingId: movement.buildingId ?? '',
      sign: movement.sign,
      date: movement.date,
      amount: Number(movement.amount),
      description: movement.description,
    };
    const addedWithholding = await this.prisma.client.$transaction(async (tx) => {
      const effects: AppliedLineEffect[] = [];
      for (const line of dto.matches) {
        effects.push(await this.applyLine(tx, movement, line));
      }
      await tx.bankMovement.update({ where: { id: movement.id }, data: { reconciled: true } });
      await applyReconciliationAccounting(tx, this.journal, posting, effects);
      return effects.reduce((sum, effect) => sum + (effect.withholding?.amount ?? 0), 0);
    });
    // Best-effort threshold push, never blocking the confirmed reconciliation.
    await this.f24State.notifyThresholdCrossing(posting.buildingId, addedWithholding).catch(() => undefined);
  }

  private validateLines(lines: ConfirmMatchLineDto[], movementAmount: number): void {
    if (lines.length === 0) {
      throw new BadRequestException('MATCHES_REQUIRED');
    }
    for (const line of lines) {
      if (targetCount(line) !== 1) {
        throw new BadRequestException('MATCH_TARGET_AMBIGUOUS');
      }
      if (line.amount <= 0) {
        throw new BadRequestException('INVALID_MATCH_AMOUNT');
      }
    }
    const total = lines.reduce((sum, line) => sum + line.amount, 0);
    if (Math.abs(total - movementAmount) > CENT) {
      throw new BadRequestException('MATCHES_MUST_COVER_MOVEMENT');
    }
  }

  private async applyLine(
    tx: TxClient,
    movement: { id: string; buildingId: string | null; sign: 'entrata' | 'uscita'; date: Date },
    line: ConfirmMatchLineDto,
  ): Promise<AppliedLineEffect> {
    let invoiceEffect: InvoiceLineEffect = {};
    if (line.invoiceId) {
      invoiceEffect = await this.applyInvoiceLine(tx, movement, line.invoiceId, line.amount);
    }
    if (line.rateId) {
      await this.applyRateLine(tx, movement, line.rateId, line.amount);
    }
    await tx.bankMovementMatch.create({
      data: {
        movementId: movement.id,
        invoiceId: line.invoiceId,
        rateId: line.rateId,
        accountCode: line.accountCode,
        amount: line.amount,
      },
    });
    return { line, ...invoiceEffect };
  }

  private async applyInvoiceLine(
    tx: TxClient,
    movement: { buildingId: string | null; sign: string; date: Date },
    invoiceId: string,
    amount: number,
  ): Promise<InvoiceLineEffect> {
    if (movement.sign !== 'uscita') {
      throw new BadRequestException('INVOICE_MATCH_REQUIRES_USCITA');
    }
    const invoice = await tx.invoice.findUnique({
      where: { id: invoiceId },
      include: { supplier: { select: { defaultExpenseAccountCode: true, ritenutaType: true } } },
    });
    if (!invoice || invoice.buildingId !== movement.buildingId) {
      throw new NotFoundException('INVOICE_NOT_FOUND');
    }
    if (invoice.state !== 'acquired' || invoice.status !== 'unpaid') {
      throw new ConflictException('INVOICE_NOT_MATCHABLE');
    }
    const matched = await tx.bankMovementMatch.aggregate({
      _sum: { amount: true },
      where: { invoiceId },
    });
    const ritenuta = Number(invoice.ritenutaAmount ?? 0);
    const residual = Number(invoice.amount) - ritenuta - Number(matched._sum.amount ?? 0);
    if (amount > residual + CENT) {
      throw new BadRequestException('MATCH_EXCEEDS_INVOICE_RESIDUAL');
    }
    const completed = residual - amount <= CENT;
    if (completed) {
      await tx.invoice.update({
        where: { id: invoiceId },
        data: { status: 'paid', paidAt: movement.date, paymentMethod: 'riconciliazione' },
      });
    }
    return invoiceLineEffect(invoiceId, invoice, ritenuta, completed);
  }

  private async applyRateLine(
    tx: TxClient,
    movement: { buildingId: string | null; sign: string; date: Date },
    rateId: string,
    amount: number,
  ): Promise<void> {
    if (movement.sign !== 'entrata') {
      throw new BadRequestException('RATE_MATCH_REQUIRES_ENTRATA');
    }
    const rate = await tx.rate.findUnique({ where: { id: rateId } });
    if (!rate || rate.buildingId !== movement.buildingId) {
      throw new NotFoundException('RATE_NOT_FOUND');
    }
    const totalDue = Number(rate.amount) + Number(rate.lateInterestAmount);
    const newPaid = Number(rate.paidAmount) + amount;
    if (newPaid > totalDue + CENT) {
      throw new BadRequestException('MATCH_EXCEEDS_RATE_RESIDUAL');
    }
    const paid = newPaid >= totalDue - CENT;
    await tx.rate.update({
      where: { id: rateId },
      data: {
        paidAmount: newPaid,
        status: paid ? 'paid' : 'partially_paid',
        ...(paid && { paidDate: movement.date }),
      },
    });
  }

  private async resolveMovement(
    id: string,
    studioId: string,
  ): Promise<{
    id: string;
    buildingId: string | null;
    sign: 'entrata' | 'uscita';
    date: Date;
    amount: unknown;
    description: string;
  }> {
    const movement = await this.prisma.client.bankMovement.findUnique({ where: { id } });
    if (!movement || movement.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (movement.reconciled) {
      throw new ConflictException('MOVEMENT_ALREADY_RECONCILED');
    }
    if (!movement.buildingId) {
      throw new ConflictException('MOVEMENT_UNASSIGNED');
    }
    return movement;
  }

  private async assertBuildingInStudio(buildingId: string, studioId: string): Promise<void> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
  }
}
