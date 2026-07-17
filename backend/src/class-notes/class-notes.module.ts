import { Module } from '@nestjs/common';
import { ClassNotesController } from './class-notes.controller';
import { ClassNotesService } from './class-notes.service';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [ClassNotesController],
  providers: [ClassNotesService],
  exports: [ClassNotesService],
})
export class ClassNotesModule {}
