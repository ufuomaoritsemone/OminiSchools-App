import { Controller, Get, Post, Body, Param, Put, Delete, Req, Query } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@Req() req: any, @Body() body: {
    email: string;
    role: string;
    firstName: string;
    lastName: string;
    phone?: string;
    authProviderId?: string;
  }) {
    const schoolId = req.schoolId;
    return this.usersService.create(schoolId, body);
  }

  @Get()
  findAll(@Req() req: any, @Query('role') role?: string) {
    const schoolId = req.schoolId;
    return this.usersService.findAll(schoolId, role);
  }

  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    const schoolId = req.schoolId;
    return this.usersService.findOne(schoolId, id);
  }

  @Put(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() body: {
    email?: string;
    role?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    authProviderId?: string;
  }) {
    const schoolId = req.schoolId;
    return this.usersService.update(schoolId, id, body);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    const schoolId = req.schoolId;
    return this.usersService.remove(schoolId, id);
  }
}
