import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface OnboardingChecklist {
  tourCompleted?: boolean;
  checklistDismissed?: boolean;
}

interface OnboardingState {
  tourCompleted: boolean;
  hasBuilding: boolean;
  hasUnit: boolean;
  hasCondomino: boolean;
  hasInvitedCondomino: boolean;
  hasDocument: boolean;
  hasConfiguredTemplates: boolean;
  hasExploredFinance: boolean;
  checklistDismissed: boolean;
  completedSteps: number;
  totalSteps: number;
}

@Injectable()
export class OnboardingService {
  constructor(private readonly prisma: PrismaService) {}

  async getState(userId: string, studioId: string): Promise<OnboardingState> {
    const [counts, checklist] = await Promise.all([this.getCounts(studioId), this.getChecklist(userId)]);

    const steps = [
      counts.buildings > 0,
      counts.units > 0,
      counts.condomini > 0,
      counts.invitedCondomini > 0,
      counts.documents > 0,
      counts.templates > 0,
      counts.transactions > 0,
    ];

    const completedSteps = steps.filter(Boolean).length;

    return {
      tourCompleted: checklist.tourCompleted ?? false,
      hasBuilding: counts.buildings > 0,
      hasUnit: counts.units > 0,
      hasCondomino: counts.condomini > 0,
      hasInvitedCondomino: counts.invitedCondomini > 0,
      hasDocument: counts.documents > 0,
      hasConfiguredTemplates: counts.templates > 0,
      hasExploredFinance: counts.transactions > 0,
      checklistDismissed: checklist.checklistDismissed ?? false,
      completedSteps,
      totalSteps: steps.length,
    };
  }

  async completeTour(userId: string): Promise<void> {
    const checklist = await this.getChecklist(userId);
    await this.prisma.client.user.update({
      where: { id: userId },
      data: {
        onboardingChecklist: { ...checklist, tourCompleted: true },
      },
    });
  }

  async dismissChecklist(userId: string): Promise<void> {
    const checklist = await this.getChecklist(userId);
    await this.prisma.client.user.update({
      where: { id: userId },
      data: {
        onboardingChecklist: { ...checklist, checklistDismissed: true },
      },
    });
  }

  async completeOnboarding(userId: string): Promise<void> {
    await this.prisma.client.user.update({
      where: { id: userId },
      data: { onboardingCompleted: true },
    });
  }

  private async getCounts(studioId: string): Promise<{
    buildings: number;
    units: number;
    condomini: number;
    invitedCondomini: number;
    documents: number;
    templates: number;
    transactions: number;
  }> {
    const buildingIds = await this.getBuildingIds(studioId);
    const condominoWhere = { buildingId: { in: buildingIds } };

    const [buildings, units, condomini, invitedCondomini, documents, templates, transactions] = await Promise.all([
      Promise.resolve(buildingIds.length),
      this.prisma.client.unit.count({ where: { building: { studioId } } }),
      this.prisma.client.condomino.count({ where: condominoWhere }),
      this.prisma.client.condomino.count({
        where: { ...condominoWhere, user: { isActive: true } },
      }),
      this.prisma.client.document.count({
        where: { building: { studioId } },
      }),
      this.prisma.client.emailTemplate.count({ where: { studioId } }),
      this.prisma.client.transaction.count({
        where: { building: { studioId } },
      }),
    ]);

    return { buildings, units, condomini, invitedCondomini, documents, templates, transactions };
  }

  private async getBuildingIds(studioId: string): Promise<string[]> {
    const buildings = await this.prisma.client.building.findMany({
      where: { studioId },
      select: { id: true },
    });
    return buildings.map((b: { id: string }) => b.id);
  }

  private async getChecklist(userId: string): Promise<OnboardingChecklist> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: { onboardingChecklist: true },
    });

    if (!user) {
      return {};
    }
    return (user.onboardingChecklist as OnboardingChecklist | null) ?? {};
  }
}
