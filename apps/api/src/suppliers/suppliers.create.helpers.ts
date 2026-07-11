import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import { CreateSupplierDto, SupplierCreateResultDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { mapToResponse } from './suppliers.mappers';
import { mapLinkRequest, LinkRequestRecord } from './supplier-link-requests.mappers';
import { notifySupplierInvite, notifySupplierLinkRequest } from './suppliers.notifications';
import { splitContactName, assertValidRitenutaType } from './suppliers.helpers';

const LINK_REQUEST_TTL_DAYS = 30;

export interface CreateContext {
  prisma: PrismaService;
  emailQueue: EmailQueueService;
  studioId: string;
  dto: CreateSupplierDto;
}

export async function createSupplierWithInvite(ctx: CreateContext): Promise<SupplierCreateResultDto> {
  assertValidRitenutaType(ctx.dto.ritenutaType);
  const activationToken = uuid();
  const tempPassword = await bcrypt.hash(uuid(), 12);
  const { firstName, lastName } = splitContactName(ctx.dto.contact || ctx.dto.company);
  const user = await ctx.prisma.client.user.create({
    data: {
      firstName,
      lastName,
      email: ctx.dto.email,
      passwordHash: tempPassword,
      role: 'supplier',
      isActive: false,
      activationToken,
    },
  });
  const supplier = await ctx.prisma.client.supplier.create({
    data: {
      company: ctx.dto.company,
      contact: ctx.dto.contact,
      email: ctx.dto.email,
      phone: ctx.dto.phone,
      piva: ctx.dto.piva,
      iban: ctx.dto.iban,
      address: ctx.dto.address,
      category: ctx.dto.category,
      codiceFiscale: ctx.dto.codiceFiscale,
      regimeFiscale: ctx.dto.regimeFiscale,
      ritenutaType: ctx.dto.ritenutaType ?? 0,
      codiceDestinatario: ctx.dto.codiceDestinatario,
      pec: ctx.dto.pec,
      defaultExpenseAccountCode: ctx.dto.defaultExpenseAccountCode,
      studioId: ctx.studioId,
      userId: user.id,
      ...(ctx.dto.buildingIds?.length && {
        buildings: { connect: ctx.dto.buildingIds.map((id) => ({ id })) },
      }),
    },
  });
  await notifySupplierInvite({
    prisma: ctx.prisma,
    emailQueue: ctx.emailQueue,
    supplierEmail: ctx.dto.email,
    supplierName: ctx.dto.contact || ctx.dto.company,
    studioId: ctx.studioId,
    activationToken,
  });
  return { kind: 'supplier', supplier: mapToResponse(supplier, 0) };
}

export interface ExistingUser {
  id: string;
  role: string;
  firstName: string;
  lastName: string;
}

export async function createLinkRequest(
  ctx: CreateContext,
  existingUser: ExistingUser,
): Promise<SupplierCreateResultDto> {
  if (existingUser.role !== 'supplier') {
    throw new ConflictException('EMAIL_ALREADY_REGISTERED_OTHER_ROLE');
  }
  await assertNoExistingLink(ctx, existingUser.id);
  const expiresAt = new Date(Date.now() + LINK_REQUEST_TTL_DAYS * 24 * 60 * 60 * 1000);
  const request = await ctx.prisma.client.supplierLinkRequest.create({
    data: {
      fromStudioId: ctx.studioId,
      toUserId: existingUser.id,
      company: ctx.dto.company,
      contact: ctx.dto.contact,
      email: ctx.dto.email,
      phone: ctx.dto.phone,
      piva: ctx.dto.piva,
      iban: ctx.dto.iban,
      address: ctx.dto.address,
      category: ctx.dto.category,
      buildingIds: ctx.dto.buildingIds ?? [],
      expiresAt,
    },
    include: { fromStudio: { select: { name: true } } },
  });
  await notifySupplierLinkRequest({
    prisma: ctx.prisma,
    emailQueue: ctx.emailQueue,
    toEmail: ctx.dto.email,
    toName: `${existingUser.firstName} ${existingUser.lastName}`.trim() || ctx.dto.contact,
    fromStudioId: ctx.studioId,
  });
  return { kind: 'link_request', linkRequest: mapLinkRequest(request as unknown as LinkRequestRecord) };
}

async function assertNoExistingLink(ctx: CreateContext, userId: string): Promise<void> {
  const alreadyLinked = await ctx.prisma.client.supplier.findFirst({
    where: { studioId: ctx.studioId, userId, isActive: true },
    select: { id: true },
  });
  if (alreadyLinked) {
    throw new ConflictException('SUPPLIER_ALREADY_LINKED');
  }
  const pendingRequest = await ctx.prisma.client.supplierLinkRequest.findFirst({
    where: {
      fromStudioId: ctx.studioId,
      toUserId: userId,
      status: 'pending',
      expiresAt: { gt: new Date() },
    },
  });
  if (pendingRequest) {
    throw new ConflictException('LINK_REQUEST_ALREADY_PENDING');
  }
}
