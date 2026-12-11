/* eslint-disable prettier/prettier */
import { ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { TripService } from './trip.service';

const lean = (v: any) => ({ lean: async () => v });

// The driver app signs out on any 401, so a van reassigned mid-trip must
// answer something else when the old driver's phone sends its next point.
describe('TripService.updateLocationAndBroadcastETA — trip on another van', () => {
  it('answers 403, not 401', async () => {
    const trip = { _id: new Types.ObjectId(), vanId: new Types.ObjectId().toString(), status: 'ongoing' };
    const repos: any = {
      TripModel: { findById: async () => trip },
      VanModel: { findOne: () => lean({ _id: new Types.ObjectId() }) },
    };
    const svc = new TripService({ repositories: repos } as any, {} as any, {} as any, {} as any, {} as any, {} as any);

    await expect(
      svc.updateLocationAndBroadcastETA(new Types.ObjectId().toString(), trip._id.toString(), 24.86, 67.0),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
