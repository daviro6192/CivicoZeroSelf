import { PrismaService } from '../prisma/prisma.service';
import { TransactionalEmailService } from '../email/transactional-email.service';
import { renderAssemblyUpdate } from '../email/templates/render';

export interface NotifyAgendaChangedArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  assemblyId: string;
  changeKind: 'created' | 'updated' | 'removed';
  itemTitle: string;
}

export async function notifyAgendaChanged(args: NotifyAgendaChangedArgs): Promise<void> {
  const assembly = await args.prisma.client.assembly.findUnique({
    where: { id: args.assemblyId },
    include: {
      participants: { select: { condominoId: true } },
      building: { select: { studioId: true } },
    },
  });
  if (!assembly || assembly.status !== 'convocata') {
    return;
  }
  const verbByKind: Record<NotifyAgendaChangedArgs['changeKind'], string> = {
    created: 'aggiunto',
    updated: 'aggiornato',
    removed: 'rimosso',
  };
  const verb = verbByKind[args.changeKind];
  const title = `Modifica all'ordine del giorno: ${assembly.title}`;
  const body = `L'amministratore ha ${verb} il punto all'ordine del giorno "${args.itemTitle}". Controlla l'agenda aggiornata dal portale.`;
  for (const participant of assembly.participants) {
    await notifyAssemblyCondomino({
      prisma: args.prisma,
      transactionalEmail: args.transactionalEmail,
      assemblyId: assembly.id,
      targetCondominoId: participant.condominoId,
      studioId: assembly.building.studioId,
      title,
      body,
    });
  }
}

export interface AssemblyNotifyArgs {
  prisma: PrismaService;
  transactionalEmail: TransactionalEmailService;
  assemblyId: string;
  title: string;
  body: string;
  targetCondominoId: string;
  studioId?: string | null;
  templateSlug?: string;
}

export async function notifyAssemblyCondomino(args: AssemblyNotifyArgs): Promise<void> {
  const condomino = await args.prisma.client.condomino.findUnique({
    where: { id: args.targetCondominoId },
    include: { user: { select: { id: true, email: true } } },
  });
  if (!condomino?.user.email) {
    return;
  }
  const portalUrl = `${process.env.APP_URL ?? ''}/connect/assemblee/${args.assemblyId}`;
  await args.transactionalEmail.send({
    to: condomino.user.email,
    userId: condomino.user.id,
    notificationType: 'assembly',
    studioId: args.studioId ?? undefined,
    subject: args.title,
    templateSlug: args.templateSlug ?? 'assembly_update',
    entityType: 'assembly',
    entityId: args.assemblyId,
    render: ({ studioInfo, unsubscribeUrl }) =>
      renderAssemblyUpdate({
        title: args.title,
        body: args.body,
        portalUrl,
        unsubscribeUrl,
        studioInfo,
      }),
  });
}
