import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string) {
    const formattedEmail = email.trim().toLowerCase();
    
    const result = await this.db.query(
      'SELECT u.*, s.name as school_name FROM users u JOIN schools s ON u.school_id = s.id WHERE u.email = $1',
      [formattedEmail],
    );

    if (result.rows.length === 0) {
      throw new UnauthorizedException('Invalid email or credentials');
    }

    const user = result.rows[0];

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      schoolId: user.school_id,
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        schoolId: user.school_id,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        schoolName: user.school_name,
      },
    };
  }

  async validateToken(token: string) {
    try {
      return this.jwtService.verify(token);
    } catch (err) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
