import { Injectable, NotFoundException } from '@nestjs/common';
import { BulkCreateBuildingImportDto, BulkCreateBuildingImportResponseDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { ConfigService } from '@nestjs/config';
import { renderCondominoInvite } from '../email/templates/render';
import { EmailQueueService } from '../email/email-queue.service';
import {
  prefetchBulkImportContext,
  prepareCondomini,
  applyAutoMain,
  executeBulkImport,
} from './buildings-bulk-import.helpers';
import { validateBulkImport } from './buildings-bulk-import.validation';

@Injectable()
export class BuildingsBulkImportService {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly transactionalEmail: TransactionalEmailService,
    private readonly config: ConfigService,
  ) {
    this.appUrl = this.config.getOrThrow<string>('APP_URL');
  }

  async run(
    studioId: string,
    buildingId: string,
    dto: BulkCreateBuildingImportDto,
  ): Promise<BulkCreateBuildingImportResponseDto> {
    const building = await this.verifyBuildingOwnership(buildingId, studioId);
    const units = dto.units ?? [];
    const condomini = dto.condomini ?? [];

    const ctx = await prefetchBulkImportContext(this.prisma, buildingId, units, condomini);
    const errors = validateBulkImport(units, condomini, ctx);
    if (errors.length > 0) {
      return { unitsCreated: 0, condominiCreated: 0, errors };
    }

    const prepared = await prepareCondomini(condomini, ctx);
    applyAutoMain(prepared, ctx);
    const result = await executeBulkImport(this.prisma, {
      studioId,
      buildingId,
      units,
      preparedCondomini: prepared,
    });

    if (dto.sendInvite) {
      for (const p of prepared) {
        // active accounts already have a password: no activation invite is sent.
        if (p.existingUser?.isActive) {
          continue;
        }
        await this.sendInvite(p.item.email, p.activationToken, building.name);
      }
    }
    return { unitsCreated: result.unitsCreated, condominiCreated: result.condominiCreated, errors: [] };
  }

  private async verifyBuildingOwnership(
    buildingId: string,
    studioId: string,
  ): Promise<{ id: string; name: string; studioId: string }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return building;
  }

  private async sendInvite(email: string, token: string, buildingName: string): Promise<void> {
    const activationUrl = `${this.appUrl}/activate?token=${token}`;
    const html = await renderCondominoInvite({ activationUrl });
    await this.emailQueue.enqueue({
      to: email,
      subject: `Invito CivicoZero - ${buildingName}`,
      html,
      templateSlug: 'condomino_invite',
    });
    void this.transactionalEmail;
  }
}
