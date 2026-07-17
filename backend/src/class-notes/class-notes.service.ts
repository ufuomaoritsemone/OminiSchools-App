import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

interface Resource {
  type: 'video' | 'pdf' | 'website';
  title: string;
  url: string;
}

@Injectable()
export class ClassNotesService {
  constructor(private readonly db: DatabaseService) {}

  async create(
    schoolId: string,
    teacherId: string,
    data: {
      classId: string;
      topic: string;
      content: string;
      resources?: Resource[];
    },
  ) {
    // Validate target class is under schoolId
    const classCheck = await this.db.query(
      'SELECT id FROM classes WHERE id = $1 AND school_id = $2',
      [data.classId, schoolId],
    );
    if (classCheck.rows.length === 0) {
      throw new BadRequestException('Target class not found in this school context');
    }

    const resourcesJson = JSON.stringify(data.resources || []);

    const result = await this.db.query(
      `INSERT INTO class_notes (
        school_id, class_id, teacher_id, topic, content, resources
      ) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [schoolId, data.classId, teacherId, data.topic, data.content, resourcesJson],
    );

    return result.rows[0];
  }

  async findAll(schoolId: string, classId: string) {
    const result = await this.db.query(
      `SELECT n.*, u.first_name || ' ' || u.last_name as teacher_name 
       FROM class_notes n 
       JOIN users u ON n.teacher_id = u.id
       WHERE n.class_id = $1 AND n.school_id = $2
       ORDER BY n.created_at DESC`,
      [classId, schoolId],
    );
    return result.rows;
  }

  async findOne(schoolId: string, id: string) {
    const result = await this.db.query(
      `SELECT n.*, u.first_name || ' ' || u.last_name as teacher_name 
       FROM class_notes n 
       JOIN users u ON n.teacher_id = u.id
       WHERE n.id = $1 AND n.school_id = $2`,
      [id, schoolId],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Class Note not found');
    }
    return result.rows[0];
  }

  async update(
    schoolId: string,
    id: string,
    teacherId: string,
    data: {
      topic?: string;
      content?: string;
      resources?: Resource[];
    },
  ) {
    // Verify owner
    const note = await this.findOne(schoolId, id);
    if (note.teacher_id !== teacherId) {
      throw new UnauthorizedException('You do not have permission to update this note');
    }

    const topic = data.topic !== undefined ? data.topic : note.topic;
    const content = data.content !== undefined ? data.content : note.content;
    const resourcesJson = data.resources !== undefined ? JSON.stringify(data.resources) : JSON.stringify(note.resources);

    const result = await this.db.query(
      `UPDATE class_notes 
       SET topic = $1, content = $2, resources = $3, updated_at = NOW() 
       WHERE id = $4 AND school_id = $5 RETURNING *`,
      [topic, content, resourcesJson, id, schoolId],
    );

    return result.rows[0];
  }

  async remove(schoolId: string, id: string, teacherId: string) {
    const note = await this.findOne(schoolId, id);
    if (note.teacher_id !== teacherId) {
      throw new UnauthorizedException('You do not have permission to delete this note');
    }

    await this.db.query(
      'DELETE FROM class_notes WHERE id = $1 AND school_id = $2',
      [id, schoolId],
    );

    return { success: true };
  }
}
