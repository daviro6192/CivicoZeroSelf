import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import {
  CreateCreditNoteDto,
  ListCreditNotesQueryDto,
  CreditNoteResponseDto,
  PaginatedResponseDto,
  paginateQuery,
  buildPaginationMeta,
  NON_TENANT_TITOLI,
  computeFiscalYear,
} from '@civicozero/shared';
import { RateStatus, Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { DelinquenciesService } from '../delinquencies/delinquencies.service';
import { JournalService, JournalClient } from '../accounting/journal.service';
import { resolveAccountIds } from '../accounting/posting.helpers';
import { ACCOUNT_CODES } from '../accounting/chart-of-accounts';
import { mapToResponse, CreditNoteWithRelations, CreditNoteWithStudio } from './credit-notes.mappers';
import { notifyCreditNoteEmitted } from './credit-notes.notifications';

const NOTE_INCLUDE = {
  unit: { select: { number: true } },
} as const;

@Injectable()
export class CreditNotesService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => DelinquenciesService))
    private readonly delinquenciesService: DelinquenciesService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly journal: JournalService,
  ) {}

  async list(studioId: string, query: ListCreditNotesQueryDto): Promise<PaginatedResponseDto<CreditNoteResponseDto>> {
    const where = this.buildWhere(studioId, query);
    const [items, total] = await Promise.all([
      this.prisma.client.creditNote.findMany({
        where,
        include: NOTE_INCLUDE,
        ...paginateQuery(query),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.creditNote.count({ where }),
    ]);
    const data = items.map(mapToResponse);
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<CreditNoteResponseDto>;
  }

  async get(id: string, studioId: string): Promise<CreditNoteResponseDto> {
    const note = await this.resolve(id, studioId);
    return mapToResponse(note);
  }

  async create(studioId: string, dto: CreateCreditNoteDto): Promise<CreditNoteResponseDto> {
    const building = await this.validateCreateContext(studioId, dto);
    const created = await this.prisma.client.$transaction(async (tx) => {
      const note = await tx.creditNote.create({
        data: {
          amount: dto.amount,
          description: dto.description,
          type: dto.type,
          unitId: dto.unitId ?? null,
          buildingId: dto.buildingId,
          rateId: dto.rateId,
        },
        include: NOTE_INCLUDE,
      });

      await this.postCreditNoteEntry(tx, note.id, dto, building.fiscalYearStartMonth);

      if (dto.rateId) {
        await this.applyRatePayment(tx, dto.rateId, dto.amount);
      }

      return note;
    });

    if (dto.unitId) {
      const titolari = await this.prisma.client.unitCondomino.findMany({
        where: { unitId: dto.unitId, titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
        select: { condominoId: true },
      });
      for (const t of titolari) {
        await this.delinquenciesService.recomputeForCondomino(t.condominoId, dto.buildingId);
      }
      await notifyCreditNoteEmitted({
        prisma: this.prisma,
        transactionalEmail: this.transactionalEmail,
        unitId: dto.unitId,
        buildingId: dto.buildingId,
        amount: dto.amount,
        description: dto.description,
      });
    }
    return mapToResponse(created);
  }

  async void(id: string, studioId: string): Promise<CreditNoteResponseDto> {
    const note = await this.resolve(id, studioId);
    if (note.voidedAt) {
      throw new ConflictException('ALREADY_VOIDED');
    }

    const updated = await this.prisma.client.$transaction(async (tx) => {
      const voided = await tx.creditNote.update({
        where: { id },
        data: { voidedAt: new Date() },
        include: NOTE_INCLUDE,
      });

      if (note.transactionId) {
        await tx.transaction.update({
          where: { id: note.transactionId },
          data: { isActive: false },
        });
      }

      await this.reverseCreditNoteEntry(tx, id, note.buildingId, note.description);

      if (note.rateId) {
        const rate = await tx.rate.findUnique({ where: { id: note.rateId } });
        if (rate) {
          const noteAmount = Number(note.amount);
          const newPaid = Math.max(0, Number(rate.paidAmount) - noteAmount);
          const totalDue = Number(rate.amount) + Number(rate.lateInterestAmount);
          let newStatus: RateStatus;
          if (newPaid >= totalDue) {
            newStatus = 'paid';
          } else if (newPaid > 0) {
            newStatus = 'partially_paid';
          } else {
            newStatus = 'unpaid';
          }
          await tx.rate.update({
            where: { id: note.rateId },
            data: {
              paidAmount: newPaid,
              status: newStatus,
              ...(newStatus !== 'paid' && { paidDate: null }),
            },
          });
        }
      }

      return voided;
    });

    if (note.rateId && note.unitId) {
      const titolari = await this.prisma.client.unitCondomino.findMany({
        where: { unitId: note.unitId, titolo: { in: NON_TENANT_TITOLI as unknown as Titolo[] } },
        select: { condominoId: true },
      });
      for (const t of titolari) {
        await this.delinquenciesService.recomputeForCondomino(t.condominoId, note.buildingId);
      }
    }
    return mapToResponse(updated);
  }

  private async validateCreateContext(
    studioId: string,
    dto: CreateCreditNoteDto,
  ): Promise<{ fiscalYearStartMonth: number }> {
    const building = await this.assertBuildingInStudio(studioId, dto.buildingId);
    if (dto.unitId) {
      await this.assertUnitInBuilding(dto.unitId, dto.buildingId);
    }
    if (dto.rateId) {
      await this.assertRateMatches(dto);
    }
    return building;
  }

  private async assertBuildingInStudio(
    studioId: string,
    buildingId: string,
  ): Promise<{ fiscalYearStartMonth: number }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  // Credit note: quote income reduced (debit on contra account), receivable settled.
  private async postCreditNoteEntry(
    tx: JournalClient,
    noteId: string,
    dto: CreateCreditNoteDto,
    fiscalYearStartMonth: number,
  ): Promise<void> {
    const accounts = await resolveAccountIds(tx, dto.buildingId, [
      ACCOUNT_CODES.noteCredito,
      ACCOUNT_CODES.creditiCondomini,
    ]);
    const date = new Date();
    await this.journal.postEntry(tx, {
      buildingId: dto.buildingId,
      date,
      description: `Nota di credito: ${dto.description}`,
      fiscalYear: computeFiscalYear(date, fiscalYearStartMonth),
      sourceType: 'credit_note',
      sourceId: noteId,
      lines: [
        { accountId: accounts.get(ACCOUNT_CODES.noteCredito) ?? '', debit: dto.amount },
        { accountId: accounts.get(ACCOUNT_CODES.creditiCondomini) ?? '', credit: dto.amount },
      ],
    });
  }

  private async reverseCreditNoteEntry(
    tx: JournalClient,
    noteId: string,
    buildingId: string,
    description: string,
  ): Promise<void> {
    const entry = await tx.journalEntry.findFirst({
      where: { sourceType: 'credit_note', sourceId: noteId, reversalOfId: null },
      include: { lines: true, reversedBy: { select: { id: true } } },
    });
    if (!entry || entry.reversedBy) {
      return;
    }
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { fiscalYearStartMonth: true },
    });
    const date = new Date();
    await this.journal.postEntry(tx, {
      buildingId,
      date,
      description: `Storno nota di credito: ${description}`,
      fiscalYear: computeFiscalYear(date, building?.fiscalYearStartMonth ?? 1),
      sourceType: 'credit_note',
      sourceId: noteId,
      reversalOfId: entry.id,
      lines: entry.lines.map((line) => ({
        accountId: line.accountId,
        debit: Number(line.credit),
        credit: Number(line.debit),
      })),
    });
  }

  private async assertUnitInBuilding(unitId: string, buildingId: string): Promise<void> {
    const unit = await this.prisma.client.unit.findUnique({ where: { id: unitId } });
    if (!unit || unit.buildingId !== buildingId) {
      throw new NotFoundException('UNIT_NOT_FOUND');
    }
  }

  private async assertRateMatches(dto: CreateCreditNoteDto): Promise<void> {
    if (!dto.unitId) {
      throw new BadRequestException('RATE_REQUIRES_UNIT');
    }
    const rate = await this.prisma.client.rate.findUnique({ where: { id: dto.rateId } });
    if (!rate || rate.unitId !== dto.unitId || rate.buildingId !== dto.buildingId) {
      throw new NotFoundException('RATE_NOT_FOUND');
    }
    const remaining = Number(rate.amount) + Number(rate.lateInterestAmount) - Number(rate.paidAmount);
    if (dto.amount > remaining) {
      throw new BadRequestException('OVERPAYMENT');
    }
  }

  private async applyRatePayment(
    tx: Parameters<Parameters<PrismaService['client']['$transaction']>[0]>[0],
    rateId: string,
    amount: number,
  ): Promise<void> {
    const rate = await tx.rate.findUnique({ where: { id: rateId } });
    if (!rate) {
      return;
    }
    const newPaid = Number(rate.paidAmount) + amount;
    const totalDue = Number(rate.amount) + Number(rate.lateInterestAmount);
    const newStatus: RateStatus = newPaid >= totalDue ? 'paid' : 'partially_paid';
    await tx.rate.update({
      where: { id: rateId },
      data: {
        paidAmount: newPaid,
        status: newStatus,
        ...(newStatus === 'paid' && { paidDate: new Date() }),
      },
    });
  }

  private buildWhere(studioId: string, query: ListCreditNotesQueryDto): Record<string, unknown> {
    const where: Record<string, unknown> = { building: { studioId } };
    if (!query.includeVoided) {
      where.voidedAt = null;
    }
    if (query.buildingId) {
      where.buildingId = query.buildingId;
    }
    if (query.unitId) {
      where.unitId = query.unitId;
    }
    if (query.type) {
      where.type = query.type;
    }
    return where;
  }

  private async resolve(id: string, studioId: string): Promise<CreditNoteWithStudio> {
    const note = await this.prisma.client.creditNote.findUnique({
      where: { id },
      include: { ...NOTE_INCLUDE, building: { select: { studioId: true } } },
    });
    if (!note || note.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return note as CreditNoteWithStudio & CreditNoteWithRelations;
  }
}
