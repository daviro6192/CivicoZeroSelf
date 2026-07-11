import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreatePlanDto, UpdatePlanDto, PlanResponseDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { PlanFeaturesService } from '../plan-features/plan-features.service';

function mapPlanToResponse(plan: Record<string, unknown>): PlanResponseDto {
  const dto = new PlanResponseDto();
  dto.id = plan.id as string;
  dto.name = plan.name as string;
  dto.price = Number(plan.price);
  dto.period = plan.period as PlanResponseDto['period'];
  dto.isPublic = plan.isPublic as boolean;
  dto.isDefault = plan.isDefault as boolean;
  dto.stripeProductId = (plan.stripeProductId as string | null) ?? undefined;
  dto.stripePriceId = (plan.stripePriceId as string | null) ?? undefined;
  dto.createdAt = (plan.createdAt as Date).toISOString();
  dto.config = {
    maxBuildings: plan.maxBuildings as number,
    maxSessions: plan.maxSessions as number,
    maxStaff: plan.maxStaff as number,
    maxStorageMb: plan.maxStorageMb as number,
    maxCondomini: plan.maxCondomini as number,
    maxUnits: plan.maxUnits as number,
    maxAssembliesPerYear: plan.maxAssembliesPerYear as number,
    maxMaintenancesPerMonth: plan.maxMaintenancesPerMonth as number,
    maxSuppliers: plan.maxSuppliers as number,
    maxCommunicationsPerMonth: plan.maxCommunicationsPerMonth as number,
    maxTemplates: plan.maxTemplates as number,
    moduleFinance: plan.moduleFinance as boolean,
    moduleDelinquency: plan.moduleDelinquency as boolean,
    moduleAssemblies: plan.moduleAssemblies as boolean,
    moduleAi: plan.moduleAi as boolean,
    moduleCommunications: plan.moduleCommunications as boolean,
    moduleTicketing: plan.moduleTicketing as boolean,
    moduleSmtpCustom: plan.moduleSmtpCustom as boolean,
    aiDocumentAnalysis: plan.aiDocumentAnalysis as number,
    aiBankParsing: plan.aiBankParsing as number,
    aiBalanceSummary: plan.aiBalanceSummary as number,
    aiPreventivoSummary: plan.aiPreventivoSummary as number,
    aiBulkImport: plan.aiBulkImport as number,
    aiBalanceImport: plan.aiBalanceImport as number,
    aiEntityExtraction: plan.aiEntityExtraction as number,
  };
  return dto;
}

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly planFeatures: PlanFeaturesService,
  ) {}

  async listPublic(): Promise<PlanResponseDto[]> {
    const plans = await this.prisma.client.plan.findMany({
      where: { isPublic: true },
      orderBy: { price: 'asc' },
    });
    return plans.map((p) => mapPlanToResponse(p as unknown as Record<string, unknown>));
  }

  async listAll(): Promise<PlanResponseDto[]> {
    const plans = await this.prisma.client.plan.findMany({
      orderBy: { price: 'asc' },
    });
    return plans.map((p) => mapPlanToResponse(p as unknown as Record<string, unknown>));
  }

  async create(dto: CreatePlanDto): Promise<PlanResponseDto> {
    const plan = await this.prisma.client.plan.create({
      data: {
        name: dto.name,
        price: dto.price,
        period: dto.period,
        isPublic: dto.isPublic,
        isDefault: dto.isDefault,
        maxBuildings: dto.config.maxBuildings,
        maxSessions: dto.config.maxSessions,
        maxStaff: dto.config.maxStaff,
        maxStorageMb: dto.config.maxStorageMb,
        maxCondomini: dto.config.maxCondomini,
        maxUnits: dto.config.maxUnits,
        maxAssembliesPerYear: dto.config.maxAssembliesPerYear,
        maxMaintenancesPerMonth: dto.config.maxMaintenancesPerMonth,
        maxSuppliers: dto.config.maxSuppliers,
        maxCommunicationsPerMonth: dto.config.maxCommunicationsPerMonth,
        maxTemplates: dto.config.maxTemplates,
        moduleFinance: dto.config.moduleFinance,
        moduleDelinquency: dto.config.moduleDelinquency,
        moduleAssemblies: dto.config.moduleAssemblies,
        moduleAi: dto.config.moduleAi,
        moduleCommunications: dto.config.moduleCommunications,
        moduleTicketing: dto.config.moduleTicketing,
        moduleSmtpCustom: dto.config.moduleSmtpCustom,
        aiDocumentAnalysis: dto.config.aiDocumentAnalysis,
        aiBankParsing: dto.config.aiBankParsing,
        aiBalanceSummary: dto.config.aiBalanceSummary,
        aiPreventivoSummary: dto.config.aiPreventivoSummary,
        aiBulkImport: dto.config.aiBulkImport,
        aiBalanceImport: dto.config.aiBalanceImport,
        aiEntityExtraction: dto.config.aiEntityExtraction,
      },
    });
    return mapPlanToResponse(plan as unknown as Record<string, unknown>);
  }

  async update(id: string, dto: UpdatePlanDto): Promise<PlanResponseDto> {
    await this.resolvePlan(id);
    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) {
      data.name = dto.name;
    }
    if (dto.price !== undefined) {
      data.price = dto.price;
    }
    if (dto.period !== undefined) {
      data.period = dto.period;
    }
    if (dto.isPublic !== undefined) {
      data.isPublic = dto.isPublic;
    }
    if (dto.isDefault !== undefined) {
      data.isDefault = dto.isDefault;
    }
    if (dto.config) {
      Object.assign(data, dto.config);
    }
    const updated = await this.prisma.client.plan.update({
      where: { id },
      data,
    });
    await this.planFeatures.invalidateByPlan(id);
    return mapPlanToResponse(updated as unknown as Record<string, unknown>);
  }

  async remove(id: string): Promise<void> {
    await this.resolvePlan(id);
    const studioCount = await this.prisma.client.studio.count({
      where: { planId: id },
    });
    if (studioCount > 0) {
      throw new BadRequestException('PLAN_IN_USE');
    }
    await this.prisma.client.plan.delete({ where: { id } });
  }

  private async resolvePlan(id: string): Promise<void> {
    const plan = await this.prisma.client.plan.findUnique({
      where: { id },
    });
    if (!plan) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
  }
}
