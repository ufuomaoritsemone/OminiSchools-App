import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SchoolsService {
  constructor(private readonly db: DatabaseService) {}

  async create(name: string, domain?: string) {
    const result = await this.db.query(
      'INSERT INTO schools (name, domain) VALUES ($1, $2) RETURNING *',
      [name, domain || null],
    );
    return result.rows[0];
  }

  async findAll() {
    const result = await this.db.query('SELECT * FROM schools ORDER BY created_at DESC');
    return result.rows;
  }

  async findOne(id: string) {
    const result = await this.db.query('SELECT * FROM schools WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException(`School with ID ${id} not found`);
    }
    return result.rows[0];
  }

  async update(id: string, name: string, domain?: string) {
    const result = await this.db.query(
      'UPDATE schools SET name = $1, domain = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      [name, domain || null, id],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`School with ID ${id} not found`);
    }
    return result.rows[0];
  }

  async remove(id: string) {
    const result = await this.db.query('DELETE FROM schools WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      throw new NotFoundException(`School with ID ${id} not found`);
    }
    return { message: 'School successfully deleted' };
  }
}
