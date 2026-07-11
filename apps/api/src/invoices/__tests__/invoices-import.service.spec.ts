import { ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { InvoicesImportService } from '../invoices-import.service';

const VALID_XML = Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2">
  <FatturaElettronicaHeader>
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>01234567890</IdCodice></IdFiscaleIVA>
        <Anagrafica><Denominazione>Pulizie Splendide Srl</Denominazione></Anagrafica>
      </DatiAnagrafici>
    </CedentePrestatore>
  </FatturaElettronicaHeader>
  <FatturaElettronicaBody>
    <DatiGenerali>
      <DatiGeneraliDocumento>
        <Numero>42/2026</Numero><Data>2026-06-15</Data>
        <ImportoTotaleDocumento>1220.00</ImportoTotaleDocumento>
      </DatiGeneraliDocumento>
    </DatiGenerali>
    <DatiBeniServizi>
      <DatiRiepilogo><AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>1000.00</ImponibileImporto><Imposta>220.00</Imposta></DatiRiepilogo>
    </DatiBeniServizi>
  </FatturaElettronicaBody>
</p:FatturaElettronica>`);

const MOCK_BUILDING = { id: 'b1', studioId: 'st1', isActive: true, fiscalYearStartMonth: 1 };
const MOCK_SUPPLIER = { id: 's1', studioId: 'st1', ritenutaType: 4 };
const SUSPENDED_INVOICE = {
  id: 'inv1',
  state: 'suspended',
  number: '42/2026',
  fiscalYear: 2026,
  buildingId: 'b1',
  supplierPiva: '01234567890',
  supplierCf: null,
  building: { studioId: 'st1' },
};

function makeFile(
  buffer: Buffer = VALID_XML,
  name = 'fattura.xml',
): { buffer: Buffer; originalname: string; size: number } {
  return { buffer, originalname: name, size: buffer.length };
}

function createMocks() {
  const txClient = {
    supplier: { create: jest.fn(() => Promise.resolve({ id: 's-new' })) },
    invoice: {
      findFirst: jest.fn(() => Promise.resolve(null)),
      update: jest.fn(() => Promise.resolve({})),
    },
  };
  return {
    txClient,
    prisma: {
      client: {
        building: { findUnique: jest.fn(() => Promise.resolve(MOCK_BUILDING)) },
        supplier: {
          findFirst: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
          findUnique: jest.fn(() => Promise.resolve(MOCK_SUPPLIER)),
        },
        invoice: {
          findFirst: jest.fn(() => Promise.resolve(null)),
          findUnique: jest.fn(() => Promise.resolve(SUSPENDED_INVOICE)),
          create: jest.fn(() => Promise.resolve({ id: 'inv-created' })),
          update: jest.fn(() => Promise.resolve({})),
        },
        $transaction: jest.fn((fn: (tx: typeof txClient) => Promise<unknown>) => fn(txClient)),
      },
    },
    documents: {
      upload: jest.fn(() => Promise.resolve({ id: 'doc1' })),
    },
  };
}

describe('InvoicesImportService', () => {
  let service: InvoicesImportService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new InvoicesImportService(mocks.prisma as never, mocks.documents as never);
  });

  describe('importXml', () => {
    it('acquires an invoice when the supplier matches by piva', async () => {
      const result = await service.importXml('st1', 'u1', 'b1', [makeFile()]);
      expect(result.summary).toMatchObject({ total: 1, acquired: 1, suspended: 0, duplicate: 0, errors: 0 });
      const createArgs = (mocks.prisma.client.invoice.create as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(createArgs.data).toMatchObject({
        number: '42/2026',
        state: 'acquired',
        supplierId: 's1',
        fiscalYear: 2026,
        xmlDocumentId: 'doc1',
        supplierPiva: '01234567890',
      });
      expect(Number(createArgs.data.amount)).toBe(1220);
      expect(Number(createArgs.data.imponibile)).toBe(1000);
      expect(Number(createArgs.data.iva)).toBe(220);
    });

    it('suspends the invoice when the supplier is not registered', async () => {
      mocks.prisma.client.supplier.findFirst.mockResolvedValueOnce(null as never);
      const result = await service.importXml('st1', 'u1', 'b1', [makeFile()]);
      expect(result.summary.suspended).toBe(1);
      const createArgs = (mocks.prisma.client.invoice.create as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(createArgs.data.state).toBe('suspended');
      expect(createArgs.data.supplierId).toBeNull();
      expect(createArgs.data.supplierName).toBe('Pulizie Splendide Srl');
    });

    it('flags a potential duplicate on supplier + number + fiscal year', async () => {
      mocks.prisma.client.invoice.findFirst.mockResolvedValueOnce({ id: 'existing' } as never);
      const result = await service.importXml('st1', 'u1', 'b1', [makeFile()]);
      expect(result.summary.duplicate).toBe(1);
      const createArgs = (mocks.prisma.client.invoice.create as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(createArgs.data.state).toBe('duplicate');
    });

    it('reports invalid xml as a per-file error without failing the batch', async () => {
      const result = await service.importXml('st1', 'u1', 'b1', [
        makeFile(Buffer.from('not xml'), 'broken.xml'),
        makeFile(),
      ]);
      expect(result.summary).toMatchObject({ total: 2, acquired: 1, errors: 1 });
      expect(result.results[0]).toMatchObject({ fileName: 'broken.xml', outcome: 'error' });
    });

    it('rejects an empty batch', async () => {
      await expect(service.importXml('st1', 'u1', 'b1', [])).rejects.toThrow(BadRequestException);
    });

    it('rejects buildings of another studio', async () => {
      mocks.prisma.client.building.findUnique.mockResolvedValueOnce({
        ...MOCK_BUILDING,
        studioId: 'other',
      } as never);
      await expect(service.importXml('st1', 'u1', 'b1', [makeFile()])).rejects.toThrow(NotFoundException);
    });
  });

  describe('assignSupplier', () => {
    it('assigns an existing supplier and acquires the invoice', async () => {
      await service.assignSupplier('inv1', 'st1', { supplierId: 's1' });
      const updateArgs = (mocks.txClient.invoice.update as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(updateArgs.data).toEqual({ supplierId: 's1', state: 'acquired' });
    });

    it('registers an inline supplier with fiscal defaults from the invoice', async () => {
      await service.assignSupplier('inv1', 'st1', {
        supplierCreate: { company: 'Pulizie Splendide Srl', ritenutaType: 4, defaultExpenseAccountCode: '5.10' },
      });
      const createArgs = (mocks.txClient.supplier.create as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(createArgs.data).toMatchObject({
        company: 'Pulizie Splendide Srl',
        piva: '01234567890',
        ritenutaType: 4,
        defaultExpenseAccountCode: '5.10',
      });
      const updateArgs = (mocks.txClient.invoice.update as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(updateArgs.data).toEqual({ supplierId: 's-new', state: 'acquired' });
    });

    it('marks as duplicate when the assigned supplier already has the invoice', async () => {
      mocks.txClient.invoice.findFirst.mockResolvedValueOnce({ id: 'existing' } as never);
      await service.assignSupplier('inv1', 'st1', { supplierId: 's1' });
      const updateArgs = (mocks.txClient.invoice.update as jest.Mock).mock.calls[0]?.[0] as {
        data: Record<string, unknown>;
      };
      expect(updateArgs.data.state).toBe('duplicate');
    });

    it('rejects invoices that are not suspended', async () => {
      mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({
        ...SUSPENDED_INVOICE,
        state: 'acquired',
      } as never);
      await expect(service.assignSupplier('inv1', 'st1', { supplierId: 's1' })).rejects.toThrow(ConflictException);
    });

    it('rejects when neither or both supplier inputs are provided', async () => {
      await expect(service.assignSupplier('inv1', 'st1', {})).rejects.toThrow('SUPPLIER_REQUIRED');
      await expect(
        service.assignSupplier('inv1', 'st1', { supplierId: 's1', supplierCreate: { company: 'X' } }),
      ).rejects.toThrow('SUPPLIER_REQUIRED');
    });

    it('rejects invalid ritenuta on inline registration', async () => {
      await expect(
        service.assignSupplier('inv1', 'st1', { supplierCreate: { company: 'X', ritenutaType: 10 } }),
      ).rejects.toThrow('INVALID_RITENUTA_TYPE');
    });
  });

  describe('unlockDuplicate', () => {
    it('acquires a duplicate invoice', async () => {
      mocks.prisma.client.invoice.findUnique.mockResolvedValueOnce({
        ...SUSPENDED_INVOICE,
        state: 'duplicate',
      } as never);
      await service.unlockDuplicate('inv1', 'st1');
      expect(mocks.prisma.client.invoice.update).toHaveBeenCalledWith({
        where: { id: 'inv1' },
        data: { state: 'acquired' },
      });
    });

    it('rejects invoices that are not duplicates', async () => {
      await expect(service.unlockDuplicate('inv1', 'st1')).rejects.toThrow('INVOICE_NOT_DUPLICATE');
    });
  });
});
