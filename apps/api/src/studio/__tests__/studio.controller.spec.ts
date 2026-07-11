jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  UpdateStudioDto: class {},
  StudioResponseDto: class {},
  SmtpConfigDto: class {},
  SmtpConfigResponseDto: class {},
  InviteStaffDto: class {},
  StaffResponseDto: class {},
  StudioInviteCondominoDto: class {},
}));

import { StudioController } from '../studio.controller';

function createMocks() {
  return {
    studioService: {
      getStudio: jest.fn(() => Promise.resolve({ id: 'st1', name: 'Test Studio' })),
      updateStudio: jest.fn(() => Promise.resolve({ id: 'st1', name: 'Updated' })),
      getStaff: jest.fn(() => Promise.resolve([{ id: 'u1', role: 'staff' }])),
      inviteStaff: jest.fn(() => Promise.resolve({ id: 'u2', role: 'staff' })),
      removeStaff: jest.fn(() => Promise.resolve()),
      getSmtpConfig: jest.fn(() => Promise.resolve(null)),
      updateSmtpConfig: jest.fn(() => Promise.resolve({ smtpHost: 'smtp.test.com' })),
      inviteCondomino: jest.fn(() => Promise.resolve({ id: 'c1' })),
      resendStaffInvite: jest.fn(() => Promise.resolve({ message: 'Invite resent' })),
    },
    planFeatures: {
      get: jest.fn(() => Promise.resolve({ planId: 'p1', planName: 'Pro', config: { moduleFinance: true } })),
    },
  };
}

function mockReq(studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId, sessionId: 's1' },
  } as any;
}

describe('StudioController', () => {
  let controller: StudioController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const prisma = {
      client: {
        condomino: { findUnique: jest.fn(() => Promise.resolve(null)) },
        building: { findUnique: jest.fn(() => Promise.resolve(null)) },
      },
    };
    controller = new StudioController(mocks.studioService as any, mocks.planFeatures as any, prisma as any);
  });

  it('getStudio delegates to studioService', async () => {
    const result = await controller.getStudio(mockReq());
    expect(result).toEqual({ id: 'st1', name: 'Test Studio' });
  });

  it('getStudio throws when no studio associated', async () => {
    await expect(controller.getStudio(mockReq(null))).rejects.toThrow('NO_STUDIO');
  });

  it('updateStudio delegates to studioService', async () => {
    const result = await controller.updateStudio(mockReq(), { name: 'Updated' } as any);
    expect(result).toEqual({ id: 'st1', name: 'Updated' });
  });

  it('removeStaff returns success message', async () => {
    const result = await controller.removeStaff(mockReq(), 'u2');
    expect(result).toEqual({ message: 'Staff member deactivated' });
    expect(mocks.studioService.removeStaff).toHaveBeenCalledWith('st1', 'u2');
  });

  it('getPlanFeatures delegates to planFeatures service', async () => {
    const result = await controller.getPlanFeatures(mockReq());
    expect(result.planName).toBe('Pro');
    expect(mocks.planFeatures.get).toHaveBeenCalledWith('st1');
  });

  it('getPlanFeatures returns superuser godmode without db query', async () => {
    const req = { user: { id: 'u1', role: 'superuser', studioId: null, sessionId: 's1', email: 'a@b.com' } } as any;
    const result = await controller.getPlanFeatures(req);
    expect(result.planName).toBe('Superuser');
    expect(result.config.moduleFinance).toBe(true);
    expect(mocks.planFeatures.get).not.toHaveBeenCalled();
  });

  it('getPlanFeatures throws when no studio associated and not superuser', async () => {
    await expect(controller.getPlanFeatures(mockReq(null))).rejects.toThrow('No studio associated');
  });
});
