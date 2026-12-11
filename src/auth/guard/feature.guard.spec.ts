/* eslint-disable prettier/prettier */
import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { Types } from 'mongoose';
import { FeatureGuard } from './feature.guard';

const lean = (v: any) => ({ lean: async () => v });

function setup(school: any) {
  const schoolId = new Types.ObjectId();
  const repos: any = {
    VanModel: { findOne: jest.fn(() => lean({ _id: new Types.ObjectId(), schoolId })) },
    SchoolModel: {
      findById: jest.fn(() => lean(school)),
      findOne: jest.fn(() => lean(school)),
    },
  };
  const reflector: any = { getAllAndOverride: () => 'route_optimization' };
  const guard = new FeatureGuard(reflector, { repositories: repos } as any);
  const ctx = (user: any): any => ({
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  });
  return { guard, ctx, repos };
}

// Shape of a real driver token after JwtStrategy.validate: role is null.
const driverUser = { userId: new Types.ObjectId().toString(), userType: 'driver', role: null };

describe('FeatureGuard', () => {
  it('lets a driver of a Premium school through, resolving the school via their van', async () => {
    const { guard, ctx, repos } = setup({ featureTier: 'premium' });
    await expect(guard.canActivate(ctx(driverUser))).resolves.toBe(true);
    expect(repos.VanModel.findOne).toHaveBeenCalled();
  });

  it('answers a driver of a Basic school with 402 FEATURE_LOCKED, not a role error', async () => {
    const { guard, ctx } = setup({ featureTier: 'basic' });
    const err = await guard.canActivate(ctx(driverUser)).catch((e) => e);
    expect(err).toBeInstanceOf(HttpException);
    expect(err.getStatus()).toBe(HttpStatus.PAYMENT_REQUIRED);
    expect(err.getResponse().code).toBe('FEATURE_LOCKED');
  });

  it('still rejects a token with neither a known role nor a driver userType', async () => {
    const { guard, ctx } = setup({ featureTier: 'premium' });
    await expect(
      guard.canActivate(ctx({ userId: new Types.ObjectId().toString(), userType: 'parent', role: null })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
