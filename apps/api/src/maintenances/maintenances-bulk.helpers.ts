import {
  BulkCreateMaintenanceDto,
  BulkCreateMaintenanceErrorDto,
  BulkCreateMaintenanceItemDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

interface BulkContext {
  validSupplierIds: Set<string>;
}

export async function prefetchBulkContext(
  prisma: PrismaService,
  studioId: string,
  items: BulkCreateMaintenanceItemDto[],
): Promise<BulkContext> {
  const supplierIds = Array.from(new Set(items.map((i) => i.supplierId).filter((id): id is string => Boolean(id))));
  if (supplierIds.length === 0) {
    return { validSupplierIds: new Set() };
  }
  const found = await prisma.client.supplier.findMany({
    where: { id: { in: supplierIds }, studioId, isActive: true },
    select: { id: true },
  });
  return { validSupplierIds: new Set(found.map((s) => s.id)) };
}

type LooseItem = Partial<BulkCreateMaintenanceItemDto>;

function checkTitle(title: string | undefined): string | null {
  if (!title || title.trim().length < 5) {return 'Titolo mancante o troppo corto (min 5 caratteri)';}
  return null;
}

function checkSupplier(supplierId: string | undefined, ctx: BulkContext): string | null {
  if (supplierId && !ctx.validSupplierIds.has(supplierId)) {
    return `Fornitore "${supplierId}" non esiste o non appartiene a questo studio`;
  }
  return null;
}

function checkScheduledDate(date: string | undefined): string | null {
  if (date && Number.isNaN(new Date(date).getTime())) {
    return `Data programmata "${date}" non e in formato valido (atteso YYYY-MM-DD)`;
  }
  return null;
}

function checkCost(cost: number | undefined): string | null {
  if (cost !== undefined && (Number.isNaN(cost) || cost < 0)) {return 'Costo deve essere un numero >= 0';}
  return null;
}

function validateItem(item: BulkCreateMaintenanceItemDto, ctx: BulkContext): string | null {
  const loose = item as LooseItem;
  return (
    checkTitle(loose.title) ??
    (!loose.category ? 'Categoria mancante' : null) ??
    checkSupplier(loose.supplierId, ctx) ??
    checkScheduledDate(loose.scheduledDate) ??
    checkCost(loose.cost)
  );
}

export function validateBulkMaintenance(
  items: BulkCreateMaintenanceItemDto[],
  ctx: BulkContext,
): BulkCreateMaintenanceErrorDto[] {
  const errors: BulkCreateMaintenanceErrorDto[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item) {continue;}
    const err = validateItem(item, ctx);
    if (err) {
      errors.push({ rowIndex: i, message: err });
    }
  }
  return errors;
}

export async function executeBulkMaintenance(
  prisma: PrismaService,
  dto: BulkCreateMaintenanceDto,
): Promise<{ created: number }> {
  let created = 0;
  await prisma.client.$transaction(async (tx) => {
    for (const item of dto.items) {
      await tx.maintenance.create({
        data: {
          buildingId: dto.buildingId,
          title: item.title,
          category: item.category,
          priority: item.priority ?? 'media',
          cost: item.cost ?? null,
          description: item.description ?? null,
          notes: item.notes ?? null,
          scheduledDate: item.scheduledDate ? new Date(item.scheduledDate) : null,
          supplierId: item.supplierId ?? null,
        },
      });
      created++;
    }
  });
  return { created };
}
