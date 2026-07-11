import { TicketsAttachmentsController } from '../tickets.attachments.controller';

function makeReq() {
  return { user: { id: 'u1', role: 'admin', studioId: 'st1' } } as unknown as never;
}

describe('TicketsAttachmentsController', () => {
  const attachments = {
    listForMessage: jest.fn().mockResolvedValue([]),
    uploadToMessage: jest.fn().mockResolvedValue({ id: 'a1' }),
    remove: jest.fn().mockResolvedValue(undefined),
  };
  const tickets = {
    getFirstMessageId: jest.fn().mockResolvedValue('first-msg-1'),
  };
  const controller = new TicketsAttachmentsController(attachments as never, tickets as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates list to service', async () => {
    await controller.list(makeReq(), 'msg-1');
    expect(attachments.listForMessage).toHaveBeenCalledWith('msg-1', expect.anything());
  });

  it('delegates upload to message', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'f', size: 1, mimetype: 'image/jpeg' };
    const dto = { name: 'f' };
    await controller.upload(makeReq(), 'msg-1', file, dto);
    expect(attachments.uploadToMessage).toHaveBeenCalledWith('msg-1', expect.anything(), dto, file);
  });

  it('uploadToTicket resolves first message and forwards', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'f', size: 1, mimetype: 'image/jpeg' };
    const dto = { name: 'f' };
    await controller.uploadToTicket(makeReq(), 't1', file, dto);
    expect(tickets.getFirstMessageId).toHaveBeenCalledWith('t1', expect.anything());
    expect(attachments.uploadToMessage).toHaveBeenCalledWith('first-msg-1', expect.anything(), dto, file);
  });

  it('delegates remove', async () => {
    await controller.remove(makeReq(), 'msg-1', 'att-1');
    expect(attachments.remove).toHaveBeenCalledWith('msg-1', 'att-1', expect.anything());
  });
});
