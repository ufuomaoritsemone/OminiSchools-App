import { Controller, Get, Post, Put, Delete, Body, Param, Req, Headers, UnauthorizedException } from '@nestjs/common';
import { ClassNotesService } from './class-notes.service';
import { JwtService } from '@nestjs/jwt';

@Controller('class-notes')
export class ClassNotesController {
  constructor(
    private readonly service: ClassNotesService,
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
      topic: string;
      content: string;
      resources?: any[];
    },
  ) {
    const teacherId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.create(schoolId, teacherId, body);
  }

  @Get('class/:classId')
  async findAll(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Param('classId') classId: string,
  ) {
    this.getUserIdFromHeader(authHeader); // Validate authenticated session
    const schoolId = req.schoolId;
    return this.service.findAll(schoolId, classId);
  }

  @Get(':id')
  async findOne(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Param('id') id: string,
  ) {
    this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.findOne(schoolId, id);
  }

  @Put(':id')
  async update(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: {
      topic?: string;
      content?: string;
      resources?: any[];
    },
  ) {
    const teacherId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.update(schoolId, id, teacherId, body);
  }

  @Delete(':id')
  async remove(
    @Headers('authorization') authHeader: string,
    @Req() req: any,
    @Param('id') id: string,
  ) {
    const teacherId = this.getUserIdFromHeader(authHeader);
    const schoolId = req.schoolId;
    return this.service.remove(schoolId, id, teacherId);
  }
}
