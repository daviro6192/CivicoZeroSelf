import { ConflictException, NotFoundException } from '@nestjs/common';
import { InvoicesService } from '../invoices.service';

const MOCK_BUILDING = { id: 'b1', name: 'Aurora', studioId: 'st1', isActive: true };
const MOCK_SUPPLIER = { id: 's1', company: 'Idraulica Test', studioId: 'st1' };
const MOCK_INVOICE = {
  id: 'inv1',
  number: 'INV-001',
  issueDate: new Date('2026-01-15'),
  dueDate: new Date('2026-02-15'),
  amount: { toString: () => '1000', valueOf: () => 1000 },
  description: null,
  status: 'unpaid',
  state: 'acquired',
  imponibile: null,
  iva: null,
  aliquotaIva: null,
  ritenutaAmount: null,
  ritenutaType: null,
  fiscalYear: null,
  supplierPiva: null,
  supplierName: null,
  xmlDocumentId: null,
  paymentMethod: null,
  paymentNote: null,
  paidAt: null,
  buildingId: 'b1',
  building: { name: 'Aurora', studioId: 'st1' },
  supplierId: 's1',
  supplier: { company: 'Idraulica Test' },
  maintenanceId: null,
  paidTransactionId: null,
  createdAt: new Date('2026-01-15'),
};

function createMocks(): {
  prisma: {
    client: {
      invoice: {
        findMany: jest.Mock;
        findUnique: jest.Mock;
        findFirst: jest.Mock;
        create: jest.Mock;
        update: jest.Mock;
        delete: jest.Mock;
        count: jest.Mock;
      };
      building: { findUnique: jest.Mock };
      supplier: { findUnique: jest.Mock };
      maintenance: { findUnique: jest.Mock };
      transaction: { create: jest.Mock };
      $transaction: jest.Mock;
    };
  };
} {
  return {
    prisma: {
      client: {
        invoice: {
          findMany: jest.fn(() => Promise.resolve([MOCK_INVOICE])),
          findUnique: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
          findFirst: jest.fn(() => Promise.resolve(null)),
          create: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
          update: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
          delete: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
          count: jest.fn(() => Promise.resolve(1)),
        },
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        supplier: { findUnique: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)) },
        maintenance: { findUnique: jest.fn(() => Promise.resolve(null)) },
        transaction: { create: jest.fn(() => Promise.resolve({ id: 't1' })) },
        $transaction: jest.fn((fn: (tx: unknown) => Promise<unknown>) =>
          fn({
            transaction: { create: jest.fn(() => Promise.resolve({ id: 't1' })) },
            invoice: { update: jest.fn(() => Promise.resolve({ ...MOCK_INVOICE, status: 'paid' })) },
          }),
        ),
      },
    },
  };
}

describe('InvoicesService', () => {
  let service: InvoicesService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new InvoicesService(mocks.prisma as never);
  });

  it('list returns invoices for studio', async () => {
    const res = await service.list('st1', {} as never);
    expect(res.data).toHaveLength(1);
    expect(res.data[0]?.number).toBe('INV-001');
  });

  it('create checks building and supplier ownership', async () => {
    const res = await service.create('st1', {
      number: 'INV-002',
      issueDate: '2026-02-01',
      amount: 500,
      buildingId: 'b1',
      supplierId: 's1',
    } as never);
    expect(res.id).toBe('inv1');
    expect(mocks.prisma.client.invoice.create).toHaveBeenCalled();
  });

  it('create throws if building not in studio', async () => {
    mocks.prisma.client.building.findUnique.mockResolvedValueOnce({ ...MOCK_BUILDING, studioId: 'other' });
    await expect(
      service.create('st1', {
        number: 'X',
        issueDate: '2026-02-01',
        amount: 500,
        buildingId: 'b1',
        supplierId: 's1',
      } as never),
    ).rejects.toThrow(NotFoundException);
  });

  it('markPaid throws if already paid', async () => {
    mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({ ...MOCK_INVOICE, status: 'paid' });
    await expect(service.markPaid('inv1', 'st1', { paidAt: '2026-02-10' } as never)).rejects.toThrow(ConflictException);
  });

  it('markPaid creates transaction in transaction', async () => {
    const res = await service.markPaid('inv1', 'st1', { paidAt: '2026-02-10', paymentMethod: 'bonifico' });
    expect(res.id).toBe('inv1');
    expect(mocks.prisma.client.$transaction).toHaveBeenCalled();
  });

  it('delete throws if has payment', async () => {
    mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({ ...MOCK_INVOICE, paidTransactionId: 't1' });
    await expect(service.delete('inv1', 'st1')).rejects.toThrow(ConflictException);
  });

  it('create throws when the same invoice already exists', async () => {
    mocks.prisma.client.invoice.findFirst.mockResolvedValueOnce({ id: 'other' });
    await expect(
      service.create('st1', {
        number: 'INV-001',
        issueDate: '2026-02-01',
        amount: 500,
        buildingId: 'b1',
        supplierId: 's1',
      } as never),
    ).rejects.toThrow('INVOICE_NUMBER_ALREADY_EXISTS');
  });

  it('markPaid blocks suspended invoices (payment inhibited)', async () => {
    mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({
      ...MOCK_INVOICE,
      state: 'suspended',
      supplierId: null,
      supplier: null,
    });
    await expect(service.markPaid('inv1', 'st1', { paidAt: '2026-02-10' } as never)).rejects.toThrow(
      'INVOICE_NOT_ACQUIRED',
    );
  });

  it('markPaid blocks potential duplicates until unlocked', async () => {
    mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({ ...MOCK_INVOICE, state: 'duplicate' });
    await expect(service.markPaid('inv1', 'st1', { paidAt: '2026-02-10' } as never)).rejects.toThrow(
      'INVOICE_NOT_ACQUIRED',
    );
  });
});
