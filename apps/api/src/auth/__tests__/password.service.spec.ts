import { UnauthorizedException } from '@nestjs/common';
import { PasswordService } from '../password.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(() => Promise.resolve(true)),
}));

const bcrypt = jest.requireMock('bcrypt');

function createMocks() {
  return {
    prisma: {
      client: {
        user: {
          findUnique: jest.fn(() => Promise.resolve({ id: 'u1', passwordHash: 'hashed' })),
        },
      },
    },
  };
}

describe('PasswordService', () => {
  let service: PasswordService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new PasswordService(mocks.prisma as any);
    bcrypt.compare.mockResolvedValue(true);
  });

  it('resolves when password is valid', async () => {
    await expect(service.verify('u1', 'correct')).resolves.toBeUndefined();
    expect(bcrypt.compare).toHaveBeenCalledWith('correct', 'hashed');
  });

  it('throws INVALID_PASSWORD when user not found', async () => {
    (mocks.prisma.client.user.findUnique as jest.Mock).mockResolvedValue(null);
    await expect(service.verify('bad', 'pw')).rejects.toThrow(new UnauthorizedException('INVALID_PASSWORD'));
  });

  it('throws INVALID_PASSWORD when password is wrong', async () => {
    bcrypt.compare.mockResolvedValue(false);
    await expect(service.verify('u1', 'wrong')).rejects.toThrow(new UnauthorizedException('INVALID_PASSWORD'));
  });
});
