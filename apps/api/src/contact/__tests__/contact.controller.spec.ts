jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  CreateContactDto: class {},
}));

import { ContactController } from '../contact.controller';

describe('ContactController', () => {
  let controller: ContactController;
  let contactService: { submit: jest.Mock };

  beforeEach(() => {
    contactService = {
      submit: jest.fn(() => Promise.resolve({ message: 'Contact request submitted' })),
    };
    controller = new ContactController(contactService as any);
  });

  it('delegates submit to contactService with ip', async () => {
    const req = {
      headers: {},
      ip: '10.0.0.1',
    } as any;

    const result = await controller.submit(
      { name: 'A', email: 'a@b.com', message: 'Hi', turnstileToken: 'tok' } as any,
      req,
    );
    expect(result).toEqual({ message: 'Contact request submitted' });
    expect(contactService.submit).toHaveBeenCalledWith(expect.objectContaining({ name: 'A' }), '10.0.0.1');
  });

  it('uses req.ip', async () => {
    const req = { headers: {}, ip: '192.168.1.1' } as any;
    await controller.submit({ name: 'B', email: 'b@b.com', message: 'Hi', turnstileToken: 'tok' } as any, req);
    expect(contactService.submit).toHaveBeenCalledWith(expect.anything(), '192.168.1.1');
  });

  it('falls back to 0.0.0.0 when no ip available', async () => {
    const req = { headers: {}, ip: undefined } as any;
    await controller.submit({ name: 'C', email: 'c@c.com', message: 'Hi', turnstileToken: 'tok' } as any, req);
    expect(contactService.submit).toHaveBeenCalledWith(expect.anything(), '0.0.0.0');
  });
});
