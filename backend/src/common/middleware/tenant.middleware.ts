import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const schoolId = req.headers['x-school-id'] || req.headers['x-tenant-id'];
    
    const path = req.path || req.baseUrl;
    const isPublic = 
      path === '/' ||
      path === '/api' ||
      path.startsWith('/api/auth') ||
      path.startsWith('/auth') ||
      (path === '/api/schools' && req.method === 'POST') ||
      (path === '/schools' && req.method === 'POST');

    if (!schoolId && !isPublic) {
      throw new BadRequestException('Missing X-School-Id tenant header');
    }

    if (schoolId) {
      req['schoolId'] = schoolId as string;
    }
    
    next();
  }
}
