import { Injectable } from '@nestjs/common';
import { SendIncomeLettersDto, SendIncomeLettersResponseDto } from '@civicozero/shared';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification } from '../email/templates/render';
import {
  CondominialIncomeService,
  IncomeLetterContext,
  IncomeShareRow,
  toLetterData,
} from './condominial-income.service';
import { CondominialIncomePdfService } from './condominial-income.pdf.service';

// Mass email of the income certification letters to the condomini, one pdf
// each. Units without a main condomino email are skipped.
@Injectable()
export class CondominialIncomeSendService {
  constructor(
    private readonly incomeService: CondominialIncomeService,
    private readonly pdfService: CondominialIncomePdfService,
    private readonly emailQueue: EmailQueueService,
  ) {}

  async sendAll(studioId: string, dto: SendIncomeLettersDto): Promise<SendIncomeLettersResponseDto> {
    const context = await this.incomeService.getLetterContext(studioId, dto);
    let sent = 0;
    let skipped = 0;
    for (const row of context.rows) {
      if (!row.email) {
        skipped++;
        continue;
      }
      const delivered = await this.sendOne(studioId, context, row, dto.year);
      if (delivered) {
        sent++;
      } else {
        skipped++;
      }
    }
    return { sent, skipped };
  }

  private async sendOne(
    studioId: string,
    context: IncomeLetterContext,
    row: IncomeShareRow,
    year: number,
  ): Promise<boolean> {
    const buffer = await this.pdfService.generateBuffer(toLetterData(context, row, year), context.building.studioName);
    const html = await renderSimpleNotification({
      title: `Certificazione redditi parti comuni ${String(year)}`,
      body: `In allegato la certificazione della sua quota dei redditi prodotti dalle parti comuni di ${context.building.name} nell'anno ${String(year)}.`,
    });
    const jobId = await this.emailQueue.enqueue({
      to: row.email as string,
      subject: `Certificazione redditi parti comuni ${String(year)} - ${context.building.name}`,
      html,
      studioId,
      attachments: [
        {
          filename: `redditi-parti-comuni-${String(year)}.pdf`,
          contentBase64: buffer.toString('base64'),
          contentType: 'application/pdf',
        },
      ],
    });
    return Boolean(jobId);
  }
}
