import { Controller, Get, Put, Body, Param, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { ClassesService } from './classes.service';

@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  async findAll(@Req() req: any) {
    const schoolId = req.schoolId;
    return this.classesService.findAll(schoolId);
  }

  @Get('workloads')
  async getWorkloads(@Req() req: any) {
    const schoolId = req.schoolId;
    return this.classesService.getTeacherWorkloads(schoolId);
  }

  @Get('teacher/:teacherId')
  async findByTeacher(@Req() req: any, @Param('teacherId') teacherId: string) {
    const schoolId = req.schoolId;
    return this.classesService.findByTeacher(schoolId, teacherId);
  }

  @Put(':id/teacher')
  @HttpCode(HttpStatus.OK)
  async updateTeacher(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { teacherId: string | null },
  ) {
    const schoolId = req.schoolId;
    return this.classesService.updateTeacher(schoolId, id, body.teacherId);
  }
}
