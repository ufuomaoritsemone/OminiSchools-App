import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  async create(schoolId: string, data: {
    email: string;
    role: string;
    firstName: string;
    lastName: string;
    phone?: string;
    authProviderId?: string;
  }) {
    const validRoles = ['super_admin', 'admin', 'teacher', 'student', 'parent'];
    if (!validRoles.includes(data.role)) {
      throw new BadRequestException(`Invalid role. Allowed roles are: ${validRoles.join(', ')}`);
    }

    try {
      const result = await this.db.query(
        `INSERT INTO users (school_id, email, role, first_name, last_name, phone, auth_provider_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          schoolId,
          data.email.toLowerCase(),
          data.role,
          data.firstName,
          data.lastName,
          data.phone || null,
          data.authProviderId || null,
        ]
      );
      return result.rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw new BadRequestException('User with this email or auth provider ID already exists');
      }
      throw err;
    }
  }

  async findAll(schoolId: string, role?: string) {
    let query = 'SELECT * FROM users WHERE school_id = $1';
    const params: any[] = [schoolId];

    if (role) {
      query += ' AND role = $2';
      params.push(role);
    }

    query += ' ORDER BY created_at DESC';

    const result = await this.db.query(query, params);
    return result.rows;
  }

  async findOne(schoolId: string, id: string) {
    const result = await this.db.query(
      'SELECT * FROM users WHERE school_id = $1 AND id = $2',
      [schoolId, id]
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`User with ID ${id} not found in this school`);
    }
    return result.rows[0];
  }

  async update(schoolId: string, id: string, data: {
    email?: string;
    role?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    authProviderId?: string;
  }) {
    const user = await this.findOne(schoolId, id);

    const email = data.email !== undefined ? data.email.toLowerCase() : user.email;
    const role = data.role !== undefined ? data.role : user.role;
    const firstName = data.firstName !== undefined ? data.firstName : user.first_name;
    const lastName = data.lastName !== undefined ? data.lastName : user.last_name;
    const phone = data.phone !== undefined ? data.phone : user.phone;
    const authProviderId = data.authProviderId !== undefined ? data.authProviderId : user.auth_provider_id;

    const validRoles = ['super_admin', 'admin', 'teacher', 'student', 'parent'];
    if (!validRoles.includes(role)) {
      throw new BadRequestException(`Invalid role. Allowed roles are: ${validRoles.join(', ')}`);
    }

    try {
      const result = await this.db.query(
        `UPDATE users 
         SET email = $1, role = $2, first_name = $3, last_name = $4, phone = $5, auth_provider_id = $6, updated_at = CURRENT_TIMESTAMP 
         WHERE school_id = $7 AND id = $8 RETURNING *`,
        [email, role, firstName, lastName, phone, authProviderId, schoolId, id]
      );
      return result.rows[0];
    } catch (err) {
      if (err.code === '23505') {
        throw new BadRequestException('User with this email or auth provider ID already exists');
      }
      throw err;
    }
  }

  async remove(schoolId: string, id: string) {
    const result = await this.db.query(
      'DELETE FROM users WHERE school_id = $1 AND id = $2 RETURNING *',
      [schoolId, id]
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`User with ID ${id} not found in this school`);
    }
    return { message: 'User successfully deleted' };
  }
}
