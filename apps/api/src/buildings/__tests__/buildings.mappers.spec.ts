import { mapToResponse, buildBuildingUpdateData } from '../buildings.mappers';

const MOCK_BUILDING = {
  id: 'b1',
  name: 'Condominio Aurora',
  address: 'Via Roma 15',
  city: 'Milano',
  cap: '20100',
  province: 'MI',
  country: 'IT',
  cf: '80123456789',
  iban: 'IT60X0542811101000000123456',
  floors: 5,
  unitsCount: 12,
  elevator: true,
  heating: 'centralizzato' as const,
  yearBuilt: 1985,
  fiscalYearStartMonth: 1,
  lateInterestRate: 2,
  balance: 100,
  reserveFund: 50,
  delinquencyTotal: 0,
  isActive: true,
  qrTokenVersion: 0,
  revisoreObbligatorio: true,
  cciaaDepositDate: new Date('2026-05-30'),
  cciaaDepositOutcome: 'depositato',
  dedicatedAccountVerified: true,
  studioId: 'st1',
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-01'),
};

describe('buildings mappers', () => {
  describe('mapToResponse', () => {
    it('maps fiscal compliance fields', () => {
      const dto = mapToResponse(MOCK_BUILDING as never);
      expect(dto.revisoreObbligatorio).toBe(true);
      expect(dto.cciaaDepositDate).toBe('2026-05-30');
      expect(dto.cciaaDepositOutcome).toBe('depositato');
      expect(dto.dedicatedAccountVerified).toBe(true);
    });

    it('maps empty fiscal fields as undefined', () => {
      const dto = mapToResponse({
        ...MOCK_BUILDING,
        revisoreObbligatorio: false,
        cciaaDepositDate: null,
        cciaaDepositOutcome: null,
        dedicatedAccountVerified: false,
      } as never);
      expect(dto.revisoreObbligatorio).toBe(false);
      expect(dto.cciaaDepositDate).toBeUndefined();
      expect(dto.cciaaDepositOutcome).toBeUndefined();
      expect(dto.dedicatedAccountVerified).toBe(false);
    });
  });

  describe('buildBuildingUpdateData', () => {
    it('includes only defined keys', () => {
      const data = buildBuildingUpdateData({ name: 'Nuovo nome', dedicatedAccountVerified: true });
      expect(data).toEqual({ name: 'Nuovo nome', dedicatedAccountVerified: true });
    });

    it('converts the cciaa deposit date to a Date', () => {
      const data = buildBuildingUpdateData({ cciaaDepositDate: '2026-05-30' });
      expect(data.cciaaDepositDate).toEqual(new Date('2026-05-30'));
    });

    it('clears the cciaa deposit date when null is sent', () => {
      const data = buildBuildingUpdateData({ cciaaDepositDate: null as never });
      expect(data.cciaaDepositDate).toBeNull();
    });

    it('leaves the cciaa deposit date untouched when omitted', () => {
      const data = buildBuildingUpdateData({ name: 'x' });
      expect('cciaaDepositDate' in data).toBe(false);
    });
  });
});
