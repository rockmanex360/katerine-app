import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: { findUnique: jest.fn() },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: { sign: () => 'signed-jwt' } },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects register when email already exists', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: '1' });

    await expect(
      service.register({
        email: 'a@a.com',
        password: 'password1',
        name: 'A',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('checkEmail reports whether the email is registered', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({ id: '1' });
    await expect(service.checkEmail('a@a.com')).resolves.toEqual({
      exists: true,
    });
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(service.checkEmail('b@a.com')).resolves.toEqual({
      exists: false,
    });
  });

  it('rejects login for unknown email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'nope@a.com', password: 'whatever' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('getProfile never leaks passwordHash', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: '1',
      email: 'a@a.com',
      name: 'A',
      role: 'CUSTOMER',
      companyId: null,
      company: null,
      passwordHash: 'secret-hash',
      createdAt: new Date(),
    });

    const profile = await service.getProfile('1');

    expect(profile).not.toHaveProperty('passwordHash');
  });
});
