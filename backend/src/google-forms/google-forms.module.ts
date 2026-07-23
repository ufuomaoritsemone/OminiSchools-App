import { Module } from '@nestjs/common';
import { GoogleFormsController } from './google-forms.controller';
import { GoogleFormsService } from './google-forms.service';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';
import { GoogleClassroomModule } from '../google-classroom/google-classroom.module';

@Module({
  imports: [DatabaseModule, AuthModule, GoogleClassroomModule],
  controllers: [GoogleFormsController],
  providers: [GoogleFormsService],
  exports: [GoogleFormsService],
})
export class GoogleFormsModule {}
