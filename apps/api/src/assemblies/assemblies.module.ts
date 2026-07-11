import { Module } from '@nestjs/common';
import { AssembliesController } from './assemblies.controller';
import { AssembliesAgendaController } from './assemblies.agenda.controller';
import { AssembliesDocumentsController } from './assemblies.documents.controller';
import { AssembliesAttachmentsController } from './assemblies.attachments.controller';
import { AssembliesFromDocumentController } from './assemblies-from-document.controller';
import { AssembliesResolutionsController } from './assemblies-participants.controller';
import { AssembliesService } from './assemblies.service';
import { AssembliesParticipantsService } from './assemblies.participants.service';
import { AssembliesAgendaService } from './assemblies.agenda.service';
import { AssembliesDocumentsService } from './assemblies.documents.service';
import { AssembliesAttachmentsService } from './assemblies.attachments.service';
import { AssembliesPdfService } from './assemblies.pdf.service';
import { AssembliesArchiveService } from './assemblies.archive.service';
import { AssembliesScheduler } from './assemblies.scheduler';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [DocumentsModule],
  controllers: [
    AssembliesController,
    AssembliesAgendaController,
    AssembliesDocumentsController,
    AssembliesAttachmentsController,
    AssembliesFromDocumentController,
    AssembliesResolutionsController,
  ],
  providers: [
    AssembliesService,
    AssembliesParticipantsService,
    AssembliesAgendaService,
    AssembliesDocumentsService,
    AssembliesAttachmentsService,
    AssembliesPdfService,
    AssembliesArchiveService,
    AssembliesScheduler,
  ],
  exports: [AssembliesService, AssembliesParticipantsService, AssembliesAgendaService],
})
export class AssembliesModule {}
