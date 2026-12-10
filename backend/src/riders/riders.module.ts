import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RiderProfile, RiderProfileSchema } from './schemas/rider-profile.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { RidersService } from './riders.service';
import { RidersController } from './riders.controller';

@Module({
  imports: [MongooseModule.forFeature([
    { name: RiderProfile.name, schema: RiderProfileSchema },
    { name: User.name, schema: UserSchema },
  ])],
  providers: [RidersService],
  controllers: [RidersController],
  exports: [RidersService, MongooseModule],
})
export class RidersModule {}
