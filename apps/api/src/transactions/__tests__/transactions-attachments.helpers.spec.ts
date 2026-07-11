import { attachDocumentsToTransaction } from '../transactions-attachments.helpers';

describe('attachDocumentsToTransaction', () => {
  it('creates rows only for documents matching the building', async () => {
    const prisma = {
      client: {
        document: { findMany: jest.fn(() => Promise.resolve([{ id: 'doc-1' }, { id: 'doc-2' }])) },
        transactionAttachment: { createMany: jest.fn(() => Promise.resolve({ count: 2 })) },
      },
    } as any;
    await attachDocumentsToTransaction(prisma, {
      transactionId: 'tx-1',
      buildingId: 'b-1',
      documentIds: ['doc-1', 'doc-2'],
      userId: 'user-1',
    });
    expect(prisma.client.transactionAttachment.createMany).toHaveBeenCalledWith({
      data: [
        { transactionId: 'tx-1', documentId: 'doc-1', addedById: 'user-1' },
        { transactionId: 'tx-1', documentId: 'doc-2', addedById: 'user-1' },
      ],
      skipDuplicates: true,
    });
  });

  it('does nothing when no documents match the building', async () => {
    const prisma = {
      client: {
        document: { findMany: jest.fn(() => Promise.resolve([])) },
        transactionAttachment: { createMany: jest.fn() },
      },
    } as any;
    await attachDocumentsToTransaction(prisma, {
      transactionId: 'tx-1',
      buildingId: 'b-1',
      documentIds: ['doc-x'],
      userId: 'user-1',
    });
    expect(prisma.client.transactionAttachment.createMany).not.toHaveBeenCalled();
  });
});
