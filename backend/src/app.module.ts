import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { SchoolsModule } from './schools/schools.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ClassesModule } from './classes/classes.module';
import { GoogleClassroomModule } from './google-classroom/google-classroom.module';
import { AssignmentsModule } from './assignments/assignments.module';
import { ClassNotesModule } from './class-notes/class-notes.module';
import { CalendarModule } from './calendar/calendar.module';
import { GoogleFormsModule } from './google-forms/google-forms.module';
import { TenantMiddleware } from './common/middleware/tenant.middleware';

@Module({
  imports: [
    DatabaseModule,
    SchoolsModule,
    UsersModule,
    AuthModule,
    ClassesModule,
    GoogleClassroomModule,
    GoogleFormsModule,
    AssignmentsModule,
    ClassNotesModule,
    CalendarModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .forRoutes('*');
  }
}
