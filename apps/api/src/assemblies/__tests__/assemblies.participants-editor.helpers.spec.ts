import { ConflictException } from '@nestjs/common';
import {
  assertEditableForParticipantChange,
  assertNotAlreadyParticipant,
  sumMillesimi,
} from '../assemblies.participants-editor.helpers';

describe('assertEditableForParticipantChange', () => {
  const baseAssembly: any = {
    status: 'bozza',
    date: new Date('2099-01-01T00:00:00Z'),
    time: '10:00',
    participants: [],
  };

  it('passes for a bozza assembly', () => {
    expect(() => assertEditableForParticipantChange(baseAssembly)).not.toThrow();
  });

  it('passes for a bozza whose planned date has already elapsed', () => {
    const past = { ...baseAssembly, date: new Date('2000-01-01T00:00:00Z'), time: '10:00' };
    expect(() => assertEditableForParticipantChange(past)).not.toThrow();
  });

  it('throws when status is not bozza', () => {
    expect(() => assertEditableForParticipantChange({ ...baseAssembly, status: 'convocata' })).toThrow(
      ConflictException,
    );
  });
});

describe('assertNotAlreadyParticipant', () => {
  it('passes when condomino not in list', () => {
    const a: any = { participants: [{ condominoId: 'a' }] };
    expect(() => assertNotAlreadyParticipant(a, 'b')).not.toThrow();
  });

  it('throws when condomino already a participant', () => {
    const a: any = { participants: [{ condominoId: 'a' }] };
    expect(() => assertNotAlreadyParticipant(a, 'a')).toThrow();
  });
});

describe('sumMillesimi', () => {
  const ownerLink = (id: string) => ({ condominoId: id, titolo: 'proprietario', isMain: true });

  it('sums only the units the condomino holds', () => {
    const c: any = {
      id: 'c1',
      unitCondomini: [
        { unit: { millesimi: 100, unitCondomini: [ownerLink('c1')] } },
        { unit: { millesimi: 50, unitCondomini: [ownerLink('c1')] } },
      ],
    };
    expect(sumMillesimi(c)).toBe(150);
  });

  it('handles Decimal toNumber values', () => {
    const c: any = {
      id: 'c1',
      unitCondomini: [{ unit: { millesimi: { toNumber: () => 275 }, unitCondomini: [ownerLink('c1')] } }],
    };
    expect(sumMillesimi(c)).toBe(275);
  });

  it('ignores units where the condomino is a non-main co-owner', () => {
    const c: any = {
      id: 'c1',
      unitCondomini: [
        {
          unit: {
            millesimi: 100,
            unitCondomini: [
              { condominoId: 'main', titolo: 'comproprietario', isMain: true },
              { condominoId: 'c1', titolo: 'comproprietario', isMain: false },
            ],
          },
        },
      ],
    };
    expect(sumMillesimi(c)).toBe(0);
  });
});
