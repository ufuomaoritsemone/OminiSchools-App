import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ClassesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(schoolId: string) {
    const result = await this.db.query(
      `SELECT c.*, u.first_name as teacher_first_name, u.last_name as teacher_last_name 
       FROM classes c 
       LEFT JOIN users u ON c.teacher_id = u.id 
       WHERE c.school_id = $1 
       ORDER BY c.grade_level, c.name`,
      [schoolId],
    );
    return result.rows;
  }

  async findOne(schoolId: string, id: string) {
    const result = await this.db.query(
      'SELECT * FROM classes WHERE school_id = $1 AND id = $2',
      [schoolId, id],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`Class with ID ${id} not found`);
    }
    return result.rows[0];
  }

  async findByTeacher(schoolId: string, teacherId: string) {
    const result = await this.db.query(
      'SELECT * FROM classes WHERE school_id = $1 AND teacher_id = $2 ORDER BY name',
      [schoolId, teacherId],
    );
    return result.rows;
  }

  async updateTeacher(schoolId: string, id: string, teacherId: string | null) {
    // Verify class exists in this school
    await this.findOne(schoolId, id);

    // Verify teacher exists in this school and has teacher role
    if (teacherId) {
      const teacherResult = await this.db.query(
        'SELECT role FROM users WHERE school_id = $1 AND id = $2',
        [schoolId, teacherId],
      );
      if (teacherResult.rows.length === 0) {
        throw new NotFoundException(`Teacher with ID ${teacherId} not found`);
      }
      if (teacherResult.rows[0].role !== 'teacher') {
        throw new BadRequestException(`User with ID ${teacherId} is not a teacher`);
      }
    }

    const result = await this.db.query(
      `UPDATE classes 
       SET teacher_id = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE school_id = $2 AND id = $3 
       RETURNING *`,
      [teacherId, schoolId, id],
    );
    return result.rows[0];
  }

  async getTeacherWorkloads(schoolId: string) {
    const result = await this.db.query(
      `SELECT u.id as teacher_id, COUNT(c.id) as class_count, COALESCE(SUM((SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id)), 0) as student_count
       FROM users u
       LEFT JOIN classes c ON u.id = c.teacher_id
       WHERE u.school_id = $1 AND u.role = 'teacher'
       GROUP BY u.id`,
      [schoolId]
    );
    return result.rows;
  }
}
