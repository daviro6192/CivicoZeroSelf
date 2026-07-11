import { recomputeRevisoreObbligatorio, REVISORE_UNITS_THRESHOLD } from '../revisore.helpers';

function createMocks(building: { unitsCount: number; revisoreObbligatorio: boolean } | null, actualUnits: number) {
  return {
    client: {
      building: {
        findUnique: jest.fn(() => Promise.resolve(building)),
        update: jest.fn(() => Promise.resolve({})),
      },
      unit: {
        count: jest.fn(() => Promise.resolve(actualUnits)),
      },
    },
  };
}

describe('recomputeRevisoreObbligatorio', () => {
  it('exposes the 20 units threshold', () => {
    expect(REVISORE_UNITS_THRESHOLD).toBe(20);
  });

  it('activates the flag when actual units exceed the threshold', async () => {
    const prisma = createMocks({ unitsCount: 10, revisoreObbligatorio: false }, 21);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).toHaveBeenCalledWith({
      where: { id: 'b1' },
      data: { revisoreObbligatorio: true },
    });
  });

  it('activates the flag when the declared units count exceeds the threshold', async () => {
    const prisma = createMocks({ unitsCount: 25, revisoreObbligatorio: false }, 0);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).toHaveBeenCalledWith({
      where: { id: 'b1' },
      data: { revisoreObbligatorio: true },
    });
  });

  it('does not activate the flag at exactly the threshold', async () => {
    const prisma = createMocks({ unitsCount: 20, revisoreObbligatorio: false }, 20);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).not.toHaveBeenCalled();
  });

  it('deactivates the flag when units drop back under the threshold', async () => {
    const prisma = createMocks({ unitsCount: 10, revisoreObbligatorio: true }, 15);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).toHaveBeenCalledWith({
      where: { id: 'b1' },
      data: { revisoreObbligatorio: false },
    });
  });

  it('skips the update when the flag is already correct', async () => {
    const prisma = createMocks({ unitsCount: 25, revisoreObbligatorio: true }, 30);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).not.toHaveBeenCalled();
  });

  it('does nothing for missing buildings', async () => {
    const prisma = createMocks(null, 0);
    await recomputeRevisoreObbligatorio(prisma as never, 'b1');
    expect(prisma.client.building.update).not.toHaveBeenCalled();
  });
});
