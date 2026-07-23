import { Controller, Get, Post, Body, Headers, UnauthorizedException, Query } from '@nestjs/common';
import { GoogleClassroomService } from './google-classroom.service';
import { JwtService } from '@nestjs/jwt';

@Controller('google-classroom')
export class GoogleClassroomController {
  constructor(
    private readonly service: GoogleClassroomService,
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

  @Get('auth-url')
  getAuthUrl(@Headers('authorization') authHeader: string) {
    const userId = this.getUserIdFromHeader(authHeader);
    const url = this.service.getAuthUrl(userId);
    return { url };
  }

  @Post('callback')
  async callback(
    @Headers('authorization') authHeader: string,
    @Body() body: { code: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.handleCallback(userId, body.code);
  }

  @Get('courses')
  async getCourses(@Headers('authorization') authHeader: string) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.getCourses(userId);
  }

  @Post('link')
  async linkCourse(
    @Headers('authorization') authHeader: string,
    @Body() body: { classId: string; googleCourseId: string },
  ) {
    this.getUserIdFromHeader(authHeader); // Validate user session
    return this.service.linkCourse(body.classId, body.googleCourseId);
  }

  @Post('sync-roster')
  async syncRoster(
    @Headers('authorization') authHeader: string,
    @Body() body: { classId: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.syncRoster(body.classId, userId);
  }

  @Post('sync-assignments')
  async syncAssignments(
    @Headers('authorization') authHeader: string,
    @Body() body: { classId: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.syncAssignments(body.classId, userId);
  }

  @Post('sync-grades')
  async syncGrades(
    @Headers('authorization') authHeader: string,
    @Body() body: { assignmentId: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.syncGrades(body.assignmentId, userId);
  }

  @Post('create-course')
  async createCourse(
    @Headers('authorization') authHeader: string,
    @Body() body: { classId: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.createCourse(userId, body.classId);
  }

  @Post('announcement')
  async postAnnouncement(
    @Headers('authorization') authHeader: string,
    @Body() body: { classId: string; text: string },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    return this.service.postAnnouncement(userId, body.classId, body.text);
  }
}
