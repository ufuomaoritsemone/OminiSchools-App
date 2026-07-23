import { Controller, Get, Post, Body, Param, Headers, UnauthorizedException } from '@nestjs/common';
import { GoogleFormsService, CreateQuizDto } from './google-forms.service';
import { JwtService } from '@nestjs/jwt';

@Controller('google-forms')
export class GoogleFormsController {
  constructor(
    private readonly service: GoogleFormsService,
    private readonly jwtService: JwtService,
  ) {}

  private getUserAndSchoolFromHeader(authHeader: string, schoolHeader?: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }
    const token = authHeader.split(' ')[1];
    try {
      const payload = this.jwtService.verify(token);
      const schoolId = schoolHeader || payload.schoolId || '00000000-0000-0000-0000-000000000000';
      return { userId: payload.sub as string, schoolId: schoolId as string };
    } catch (err) {
      throw new UnauthorizedException('Invalid JWT session token');
    }
  }

  @Post('create-quiz')
  async createQuiz(
    @Headers('authorization') authHeader: string,
    @Headers('x-school-id') schoolHeader: string,
    @Body() dto: CreateQuizDto,
  ) {
    const { userId, schoolId } = this.getUserAndSchoolFromHeader(authHeader, schoolHeader);
    return this.service.createQuiz(userId, schoolId, dto);
  }

  @Get('class/:classId')
  async getQuizzesByClass(
    @Headers('authorization') authHeader: string,
    @Param('classId') classId: string,
  ) {
    this.getUserAndSchoolFromHeader(authHeader);
    return this.service.getQuizzesByClass(classId);
  }

  @Post('quizzes/:id/sync-grades')
  async syncQuizGrades(
    @Headers('authorization') authHeader: string,
    @Param('id') quizId: string,
  ) {
    const { userId } = this.getUserAndSchoolFromHeader(authHeader);
    return this.service.syncQuizGrades(quizId, userId);
  }
}
