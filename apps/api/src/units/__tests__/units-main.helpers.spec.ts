import { ConflictException } from '@nestjs/common';
import { mainGroupTitoli, sameMainGroup, resolveMainOnAttach, promoteSoleMember } from '../units-main.helpers';

function createTx(): any {
  return {
    unitCondomino: {
      count: jest.fn(() => Promise.resolve(0)),
      updateMany: jest.fn(() => Promise.resolve({ count: 0 })),
      findMany: jest.fn(() => Promise.resolve([])),
      update: jest.fn(() => Promise.resolve({})),
    },
  };
}

describe('mainGroupTitoli', () => {
  it('returns the owner group for proprietario and comproprietario', () => {
    expect(mainGroupTitoli('proprietario')).toEqual(['proprietario', 'comproprietario']);
    expect(mainGroupTitoli('comproprietario')).toEqual(['proprietario', 'comproprietario']);
  });

  it('returns the tenant group for affittuario and comodatario', () => {
    expect(mainGroupTitoli('affittuario')).toEqual(['affittuario', 'comodatario']);
    expect(mainGroupTitoli('comodatario')).toEqual(['affittuario', 'comodatario']);
  });

  it('returns null for non-eligible titoli', () => {
    expect(mainGroupTitoli('nudo_proprietario')).toBeNull();
    expect(mainGroupTitoli('usufruttuario')).toBeNull();
  });
});

describe('sameMainGroup', () => {
  it('matches titoli of the same group', () => {
    expect(sameMainGroup('proprietario', 'comproprietario')).toBe(true);
    expect(sameMainGroup('affittuario', 'comodatario')).toBe(true);
  });

  it('does not match across groups or non-eligible titoli', () => {
    expect(sameMainGroup('proprietario', 'affittuario')).toBe(false);
    expect(sameMainGroup('usufruttuario', 'usufruttuario')).toBe(false);
  });
});

describe('resolveMainOnAttach', () => {
  it('returns true for the first member of an empty group', async () => {
    const tx = createTx();
    await expect(resolveMainOnAttach(tx, 'u1', 'proprietario', false)).resolves.toBe(true);
    expect(tx.unitCondomino.updateMany).not.toHaveBeenCalled();
  });

  it('returns false for additional members without explicit request', async () => {
    const tx = createTx();
    tx.unitCondomino.count.mockResolvedValueOnce(2);
    await expect(resolveMainOnAttach(tx, 'u1', 'comproprietario', false)).resolves.toBe(false);
  });

  it('transfers the flag from the current main when explicitly requested', async () => {
    const tx = createTx();
    tx.unitCondomino.count.mockResolvedValueOnce(2);
    await expect(resolveMainOnAttach(tx, 'u1', 'affittuario', true)).resolves.toBe(true);
    expect(tx.unitCondomino.updateMany).toHaveBeenCalledWith({
      where: { unitId: 'u1', titolo: { in: ['affittuario', 'comodatario'] }, isMain: true },
      data: { isMain: false },
    });
  });

  it('rejects an explicit request for a non-eligible titolo', async () => {
    const tx = createTx();
    await expect(resolveMainOnAttach(tx, 'u1', 'usufruttuario', true)).rejects.toThrow(ConflictException);
  });

  it('returns false for a non-eligible titolo without request', async () => {
    const tx = createTx();
    await expect(resolveMainOnAttach(tx, 'u1', 'nudo_proprietario', false)).resolves.toBe(false);
    expect(tx.unitCondomino.count).not.toHaveBeenCalled();
  });
});

describe('promoteSoleMember', () => {
  it('promotes the only remaining member of the group', async () => {
    const tx = createTx();
    tx.unitCondomino.findMany.mockResolvedValueOnce([{ id: 'uc1', isMain: false }]);
    await promoteSoleMember(tx, 'u1', 'proprietario');
    expect(tx.unitCondomino.update).toHaveBeenCalledWith({ where: { id: 'uc1' }, data: { isMain: true } });
  });

  it('does nothing when more than one member remains', async () => {
    const tx = createTx();
    tx.unitCondomino.findMany.mockResolvedValueOnce([
      { id: 'uc1', isMain: false },
      { id: 'uc2', isMain: false },
    ]);
    await promoteSoleMember(tx, 'u1', 'affittuario');
    expect(tx.unitCondomino.update).not.toHaveBeenCalled();
  });

  it('does nothing when the only member is already main', async () => {
    const tx = createTx();
    tx.unitCondomino.findMany.mockResolvedValueOnce([{ id: 'uc1', isMain: true }]);
    await promoteSoleMember(tx, 'u1', 'comodatario');
    expect(tx.unitCondomino.update).not.toHaveBeenCalled();
  });

  it('does nothing for non-eligible titoli', async () => {
    const tx = createTx();
    await promoteSoleMember(tx, 'u1', 'usufruttuario');
    expect(tx.unitCondomino.findMany).not.toHaveBeenCalled();
  });
});
