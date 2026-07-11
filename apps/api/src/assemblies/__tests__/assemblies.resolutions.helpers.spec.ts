import { BadRequestException } from '@nestjs/common';
import { assertValidDelegate, toResolutionDto } from '../assemblies.resolutions.helpers';
import { AssemblyRecord } from '../assemblies.mappers';

describe('assertValidDelegate', () => {
  const assembly = {
    participants: [{ condominoId: 'c1' }, { condominoId: 'c2' }],
  } as unknown as AssemblyRecord;

  it('passes when delegate is another participant', () => {
    expect(() => assertValidDelegate(assembly, 'c1', 'c2')).not.toThrow();
  });

  it('rejects self delegation', () => {
    expect(() => assertValidDelegate(assembly, 'c1', 'c1')).toThrow(BadRequestException);
  });

  it('rejects delegate that is not a participant', () => {
    expect(() => assertValidDelegate(assembly, 'c1', 'c9')).toThrow(BadRequestException);
  });
});

describe('toResolutionDto', () => {
  it('maps a resolution row and normalizes decimals', () => {
    const dto = toResolutionDto({
      id: 'r1',
      assemblyId: 'a1',
      title: 'Delibera',
      description: null,
      majorityType: 'ordinaria',
      approved: true,
      votesFor: { toNumber: () => 600 },
      votesAgainst: 100,
    });
    expect(dto.votesFor).toBe(600);
    expect(dto.votesAgainst).toBe(100);
    expect(dto.description).toBeUndefined();
    expect(dto.approved).toBe(true);
  });
});
