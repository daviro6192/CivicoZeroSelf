import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { confirmInvoiceRitenuta } from '../invoices-ritenuta';

const MOCK_INVOICE = {
  id: 'i1',
  state: 'acquired',
  status: 'unpaid',
  imponibile: 1000,
  ritenutaType: null,
  ritenutaAmount: null,
  building: { studioId: 'st1' },
  _count: { movementMatches: 0 },
};

function createMocks() {
  return {
    prisma: {
      client: {
        invoice: {
          findUnique: jest.fn(() => Promise.resolve(MOCK_INVOICE)),
          update: jest.fn(() => Promise.resolve({})),
        },
      },
    },
  };
}

describe('confirmInvoiceRitenuta', () => {
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
  });

  it('computes the withholding amount from the imponibile', async () => {
    await confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 20 });
    expect(mocks.prisma.client.invoice.update).toHaveBeenCalledWith({
      where: { id: 'i1' },
      data: { ritenutaType: 20, ritenutaAmount: 200 },
    });
  });

  it('clears the withholding when confirmed as 0', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      ritenutaType: 20,
      ritenutaAmount: 200,
    });
    await confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 0 });
    expect(mocks.prisma.client.invoice.update).toHaveBeenCalledWith({
      where: { id: 'i1' },
      data: { ritenutaType: 0, ritenutaAmount: null },
    });
  });

  it('keeps the xml-declared amount when the confirmed rate matches', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      ritenutaType: 4,
      ritenutaAmount: 41.5,
    });
    await confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 });
    expect(mocks.prisma.client.invoice.update).not.toHaveBeenCalled();
  });

  it('rejects rates other than 0, 4 and 20', async () => {
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 10 })).rejects.toThrow(
      'INVALID_RITENUTA_TYPE',
    );
  });

  it('rejects invoices without an imponibile', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      imponibile: null,
    });
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 })).rejects.toThrow(
      'INVOICE_MISSING_IMPONIBILE',
    );
  });

  it('rejects invoices that are not acquired and unpaid', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      status: 'paid',
    });
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 })).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects invoices already matched in reconciliation', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      _count: { movementMatches: 2 },
    });
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 })).rejects.toThrow(
      'INVOICE_ALREADY_MATCHED',
    );
  });

  it('rejects invoices of another studio', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce({
      ...MOCK_INVOICE,
      building: { studioId: 'other' },
    });
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('rejects unknown invoices', async () => {
    (mocks.prisma.client.invoice.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(confirmInvoiceRitenuta(mocks.prisma as never, 'i1', 'st1', { ritenutaType: 4 })).rejects.toThrow(
      NotFoundException,
    );
  });
});
