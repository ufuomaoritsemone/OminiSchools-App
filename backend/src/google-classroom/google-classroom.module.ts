import { Module } from '@nestjs/common';
import { GoogleClassroomController } from './google-classroom.controller';
import { GoogleClassroomService } from './google-classroom.service';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [GoogleClassroomController],
  providers: [GoogleClassroomService],
  exports: [GoogleClassroomService],
})
export class GoogleClassroomModule {}
