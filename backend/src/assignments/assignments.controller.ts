import { Controller, Get, Post, Body, Param, Req, Headers, UnauthorizedException, Query } from '@nestjs/common';
import { AssignmentsService } from './assignments.service';
import { JwtService } from '@nestjs/jwt';

@Controller('assignments')
export class AssignmentsController {
  constructor(
    private readonly service: AssignmentsService,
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

  @Post()
  async create(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Body() body: {
      classId: string;
      title: string;
      description: string;
      maxPoints: number;
      dueDate: string;
      syllabusWeek?: number;
      resources?: any[];
      publishToGoogle?: boolean;
    },
  ) {
    const userId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.create(userId, schoolId, body);
  }

  @Get()
  async findAll(
    @Req() req: any,
    @Query('classId') classId?: string,
  ) {
    const schoolId = req.schoolId;
    return this.service.findAll(schoolId, classId);
  }

  @Get(':id')
  async findOne(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    const schoolId = req.schoolId;
    return this.service.findOne(schoolId, id);
  }

  @Post('generate-suggestions')
  async generateSuggestions(
    @Headers('authorization') authHeader: string,
    @Body() body: {
      topic: string;
      gradeLevel: string;
      subject: string;
      syllabusWeek?: number;
    },
  ) {
    this.getUserIdFromHeader(authHeader); // Ensure authenticated
    if (!body.topic || !body.subject || !body.gradeLevel) {
      throw new BadRequestException('Missing topic, subject, or gradeLevel in suggestions request');
    }
    return this.service.generateSuggestions(
      body.topic,
      body.gradeLevel,
      body.subject,
      body.syllabusWeek,
    );
  }
}

// Add BadRequestException wrapper
import { BadRequestException } from '@nestjs/common';
