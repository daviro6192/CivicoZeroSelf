import { Injectable } from '@nestjs/common';
import { SendCuDto, SendCuResponseDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification } from '../email/templates/render';
import { CuService } from './cu.service';
import { CuPdfService } from './cu.pdf.service';

// Mass email of the certifications to the suppliers, one pdf each, tracking
// the notification date. Already-sent certifications are skipped.
@Injectable()
export class CuSendService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cuService: CuService,
    private readonly pdfService: CuPdfService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async sendAll(studioId: string, dto: SendCuDto): Promise<SendCuResponseDto> {
    const rows = await this.cuService.list(studioId, { buildingId: dto.buildingId, year: dto.year });
    const wanted = dto.supplierIds ? new Set(dto.supplierIds) : null;
    let sent = 0;
    let skipped = 0;
    for (const row of rows) {
      if (wanted && !wanted.has(row.supplierId)) {
        continue;
      }
      if (row.sentAt || !row.supplierEmail) {
        skipped++;
        continue;
      }
      const delivered = await this.sendOne(studioId, row.id);
      if (delivered) {
        sent++;
      } else {
        skipped++;
      }
    }
    return { sent, skipped };
  }

  private async sendOne(studioId: string, cuId: string): Promise<boolean> {
    const { data, studioName } = await this.cuService.getPdfData(cuId, studioId);
    const cu = await this.prisma.client.cuCertification.findUniqueOrThrow({
      where: { id: cuId },
      include: { supplier: { select: { email: true } } },
    });
    const buffer = await this.pdfService.generateBuffer(data, studioName);
    const html = await renderSimpleNotification({
      title: `Certificazione Unica ${String(data.year)}`,
      body: `In allegato la Certificazione Unica ${String(data.year)} dei compensi corrisposti da ${data.buildingName} con le ritenute d'acconto operate.`,
    });
    const jobId = await this.emailQueue.enqueue({
      to: cu.supplier.email,
      subject: `Certificazione Unica ${String(data.year)} - ${data.buildingName}`,
      html,
      studioId,
      attachments: [
        {
          filename: `cu-${String(data.year)}.pdf`,
          contentBase64: buffer.toString('base64'),
          contentType: 'application/pdf',
        },
      ],
    });
    if (!jobId) {
      return false;
    }
    await this.prisma.client.cuCertification.update({
      where: { id: cuId },
      data: { sentAt: new Date(), sentTo: cu.supplier.email },
    });
    return true;
  }
}
