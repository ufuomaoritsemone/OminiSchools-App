import { Controller, Get, Post, Body, Param, Req, Headers, UnauthorizedException } from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { JwtService } from '@nestjs/jwt';

@Controller('calendar')
export class CalendarController {
  constructor(
    private readonly service: CalendarService,
    private readonly jwtService: JwtService,
  ) {}

  private getUserIdFromHeader(authHeader: string): string {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    const token = authHeader.split(' ')[1];
    try {
      const payload = this.jwtService.verify(token);
      return payload.sub;
    } catch (err) {
      throw new UnauthorizedException('Invalid JWT session token');
    }
  }

  @Post('event')
  async createEvent(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Body() body: {
      classId: string;
      title: string;
      description?: string;
      scheduledDate: string;
      syncToGoogle?: boolean;
    },
  ) {
    const teacherId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.createEvent(schoolId, teacherId, body);
  }

  @Get('class/:classId')
  async findAllEvents(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Param('classId') classId: string,
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.findAllEvents(schoolId, classId, userId);
  }
}
