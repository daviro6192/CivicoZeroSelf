import { toResponse, buildUpdateData } from '../invoices.mappers';

const BASE_INVOICE = {
  id: 'inv1',
  number: '42/2026',
  issueDate: new Date('2026-06-15'),
  dueDate: null,
  amount: 1220 as never,
  description: null,
  status: 'unpaid' as const,
  state: 'suspended' as const,
  imponibile: 1000 as never,
  iva: 220 as never,
  aliquotaIva: 22 as never,
  ritenutaAmount: null,
  ritenutaType: null,
  fiscalYear: 2026,
  supplierPiva: '01234567890',
  supplierName: 'Pulizie Splendide Srl',
  xmlDocumentId: 'doc1',
  paymentMethod: null,
  paymentNote: null,
  paidAt: null,
  buildingId: 'b1',
  building: { name: 'Aurora' },
  supplierId: null,
  supplier: null,
  maintenanceId: null,
  paidTransactionId: null,
  createdAt: new Date('2026-06-15T10:00:00Z'),
};

describe('invoices mappers', () => {
  describe('toResponse', () => {
    it('falls back to the raw xml supplier name for suspended invoices', () => {
      const dto = toResponse(BASE_INVOICE);
      expect(dto.supplierId).toBeNull();
      expect(dto.supplierName).toBe('Pulizie Splendide Srl');
      expect(dto.state).toBe('suspended');
      expect(dto.imponibile).toBe(1000);
      expect(dto.iva).toBe(220);
      expect(dto.aliquotaIva).toBe(22);
      expect(dto.fiscalYear).toBe(2026);
      expect(dto.xmlDocumentId).toBe('doc1');
    });

    it('prefers the registered supplier company when linked', () => {
      const dto = toResponse({ ...BASE_INVOICE, supplierId: 's1', supplier: { company: 'Registrata Srl' } });
      expect(dto.supplierName).toBe('Registrata Srl');
    });
  });

  describe('buildUpdateData', () => {
    it('includes only defined keys and trims the number', () => {
      const data = buildUpdateData({ number: ' 43/2026 ', amount: 500 });
      expect(data).toEqual({ number: '43/2026', amount: 500 });
    });

    it('clears the due date when empty', () => {
      const data = buildUpdateData({ dueDate: '' });
      expect(data.dueDate).toBeNull();
    });
  });
});
