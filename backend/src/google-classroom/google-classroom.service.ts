import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { google } from 'googleapis';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class GoogleClassroomService {
  private clientId = process.env.GOOGLE_CLIENT_ID || 'mock-client-id';
  private clientSecret = process.env.GOOGLE_CLIENT_SECRET || 'mock-client-secret';
  private redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/google/callback';

  constructor(private readonly db: DatabaseService) {}

  private getOAuth2Client() {
    return new google.auth.OAuth2(this.clientId, this.clientSecret, this.redirectUri);
  }

  // Retrieve stored credentials for a user
  private async getStoredCredentials(userId: string) {
    const result = await this.db.query(
      'SELECT * FROM user_google_credentials WHERE user_id = $1',
      [userId],
    );
    if (result.rows.length === 0) {
      throw new UnauthorizedException('Google Classroom account not connected');
    }
    return result.rows[0];
  }

  // Construct client with token refresh logic
  private async getAuthenticatedClient(userId: string) {
    const creds = await this.getStoredCredentials(userId);
    const oauth2Client = this.getOAuth2Client();

    oauth2Client.setCredentials({
      access_token: creds.access_token,
      refresh_token: creds.refresh_token,
      expiry_date: new Date(creds.expires_at).getTime(),
    });

    // Check and refresh token if expired
    const isExpired = new Date(creds.expires_at).getTime() < Date.now();
    if (isExpired) {
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        const expiresAt = new Date(credentials.expiry_date);

        await this.db.query(
          `UPDATE user_google_credentials 
           SET access_token = $1, expires_at = $2, updated_at = NOW() 
           WHERE user_id = $3`,
          [credentials.access_token, expiresAt, userId],
        );
      } catch (err) {
        console.error('Failed to refresh Google token:', err);
        throw new UnauthorizedException('Google credentials expired. Please reconnect.');
      }
    }

    return oauth2Client;
  }

  // Generate Consent URL
  getAuthUrl(userId: string) {
    const oauth2Client = this.getOAuth2Client();
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/classroom.courses',
        'https://www.googleapis.com/auth/classroom.announcements',
        'https://www.googleapis.com/auth/classroom.rosters',
        'https://www.googleapis.com/auth/classroom.coursework.students',
        'https://www.googleapis.com/auth/forms.body',
        'https://www.googleapis.com/auth/forms.responses.readonly',
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ],
      prompt: 'consent',
      state: userId,
    });
  }

  // Process Callback
  async handleCallback(userId: string, code: string) {
    // If mock credentials are used, bypass exchange
    if (code === 'mock-auth-code') {
      const mockExpiry = new Date(Date.now() + 3600 * 1000);
      await this.db.query(
        `INSERT INTO user_google_credentials (user_id, google_email, google_user_id, access_token, refresh_token, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO UPDATE 
         SET google_email = EXCLUDED.google_email, access_token = EXCLUDED.access_token, expires_at = EXCLUDED.expires_at, updated_at = NOW()`,
        [userId, 'teacher@google-mock.com', 'google-mock-id-123', 'mock-access-token', 'mock-refresh-token', mockExpiry],
      );
      return { success: true, email: 'teacher@google-mock.com' };
    }

    try {
      const oauth2Client = this.getOAuth2Client();
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();

      const expiresAt = new Date(tokens.expiry_date || Date.now() + 3600 * 1000);

      await this.db.query(
        `INSERT INTO user_google_credentials (user_id, google_email, google_user_id, access_token, refresh_token, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO UPDATE 
         SET google_email = EXCLUDED.google_email, access_token = EXCLUDED.access_token, 
             refresh_token = COALESCE(EXCLUDED.refresh_token, user_google_credentials.refresh_token),
             expires_at = EXCLUDED.expires_at, updated_at = NOW()`,
        [userId, userInfo.data.email, userInfo.data.id, tokens.access_token, tokens.refresh_token || '', expiresAt],
      );

      // Save google_user_id back to users profile
      await this.db.query(
        'UPDATE users SET google_user_id = $1 WHERE id = $2',
        [userInfo.data.id, userId]
      );

      return { success: true, email: userInfo.data.email };
    } catch (err) {
      console.error('OAuth Callback exchange error:', err);
      throw new BadRequestException('Failed to exchange Google OAuth code');
    }
  }

  // Retrieve classroom courses
  async getCourses(userId: string) {
    if (this.clientId === 'mock-client-id') {
      // Mock Fallback
      return [
        { id: 'google-course-101', name: 'AP Calculus BC', section: 'Period 2', enrollmentCode: 'ax76df' },
        { id: 'google-course-102', name: 'Introduction to Physics', section: 'Period 5', enrollmentCode: 'py89we' }
      ];
    }

    try {
      const auth = await this.getAuthenticatedClient(userId);
      const classroom = google.classroom({ version: 'v1', auth });
      const res = await classroom.courses.list({ teacherId: 'me' });
      return res.data.courses || [];
    } catch (err) {
      console.error('List courses error:', err);
      throw new BadRequestException('Failed to retrieve Google Courses');
    }
  }

  // Link OminiSchools class to Google Course
  async linkCourse(classId: string, googleCourseId: string) {
    const result = await this.db.query(
      'UPDATE classes SET google_course_id = $1 WHERE id = $2 RETURNING *',
      [googleCourseId, classId],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Class not found');
    }
    return result.rows[0];
  }

  // Create a new Google Classroom Course for an existing OminiSchools class
  async createCourse(userId: string, classId: string) {
    const classResult = await this.db.query('SELECT * FROM classes WHERE id = $1', [classId]);
    if (classResult.rows.length === 0) {
      throw new BadRequestException('Class not found');
    }
    const classRecord = classResult.rows[0];

    let googleCourseId = '';
    if (this.clientId === 'mock-client-id') {
      googleCourseId = 'gc-mock-course-' + Math.random().toString(36).substring(2, 8);
    } else {
      try {
        const auth = await this.getAuthenticatedClient(userId);
        const classroom = google.classroom({ version: 'v1', auth });
        const res = await classroom.courses.create({
          requestBody: {
            name: `${classRecord.name} (${classRecord.term})`,
            section: classRecord.grade_level,
            descriptionHeading: 'OminiSchools Integrated Course',
            ownerId: 'me',
            courseState: 'PROVISIONED',
          },
        });
        googleCourseId = res.data.id || '';
      } catch (err) {
        console.error('Failed to create course in Google Classroom:', err);
        throw new BadRequestException('Failed to provision Google Classroom course');
      }
    }

    const updateRes = await this.db.query(
      'UPDATE classes SET google_course_id = $1 WHERE id = $2 RETURNING *',
      [googleCourseId, classId],
    );
    return {
      success: true,
      googleCourseId,
      class: updateRes.rows[0],
    };
  }

  // Post announcement to Google Classroom stream
  async postAnnouncement(userId: string, classId: string, text: string) {
    const classResult = await this.db.query('SELECT * FROM classes WHERE id = $1', [classId]);
    if (classResult.rows.length === 0) {
      throw new BadRequestException('Class not found');
    }
    const classRecord = classResult.rows[0];
    if (!classRecord.google_course_id) {
      throw new BadRequestException('Class is not linked to Google Classroom');
    }

    if (this.clientId === 'mock-client-id') {
      return { success: true, announcementId: 'mock-announcement-' + Date.now() };
    }

    try {
      const auth = await this.getAuthenticatedClient(userId);
      const classroom = google.classroom({ version: 'v1', auth });
      const res = await classroom.courses.announcements.create({
        courseId: classRecord.google_course_id,
        requestBody: {
          text,
          state: 'PUBLISHED',
        },
      });
      return { success: true, announcementId: res.data.id };
    } catch (err) {
      console.error('Failed to post announcement to Google Classroom:', err);
      throw new BadRequestException('Failed to post announcement');
    }
  }

  // Sync class roster from Google Classroom
  async syncRoster(classId: string, userId: string) {
    const classResult = await this.db.query('SELECT * FROM classes WHERE id = $1', [classId]);
    if (classResult.rows.length === 0) {
      throw new BadRequestException('Class not found');
    }
    const classRecord = classResult.rows[0];
    if (!classRecord.google_course_id) {
      throw new BadRequestException('Class is not linked to any Google Course');
    }

    let students = [];
    if (this.clientId === 'mock-client-id') {
      // Mock Fallback
      students = [
        { profile: { emailAddress: 'scott.summers@greenwood.edu', name: { fullName: 'Scott Summers' }, id: 'google-stud-scott' } },
        { profile: { emailAddress: 'jean.grey@greenwood.edu', name: { fullName: 'Jean Grey' }, id: 'google-stud-jean' } }
      ];
    } else {
      try {
        const auth = await this.getAuthenticatedClient(userId);
        const classroom = google.classroom({ version: 'v1', auth });
        const res = await classroom.courses.students.list({ courseId: classRecord.google_course_id });
        students = res.data.students || [];
      } catch (err) {
        console.error('Roster sync error:', err);
        throw new BadRequestException('Failed to retrieve student list from Google Classroom');
      }
    }

    let enrolledCount = 0;
    for (const student of students) {
      const email = student.profile?.emailAddress;
      const googleStudentId = student.profile?.id;
      if (!email) continue;

      // Find student in OminiSchools users table
      const userRes = await this.db.query(
        'SELECT id FROM users WHERE email = $1 AND role = $2 AND school_id = $3',
        [email, 'student', classRecord.school_id],
      );

      if (userRes.rows.length > 0) {
        const studentId = userRes.rows[0].id;
        
        // Update user google_user_id
        await this.db.query(
          'UPDATE users SET google_user_id = $1 WHERE id = $2',
          [googleStudentId, studentId]
        );

        // Enroll student in class
        try {
          await this.db.query(
            'INSERT INTO enrollments (student_id, class_id, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
            [studentId, classId, 'active'],
          );
          enrolledCount++;
        } catch (e) {
          // ignore conflicts
        }
      }
    }

    return { success: true, syncedStudents: students.length, newlyEnrolled: enrolledCount };
  }

  // Sync assignments from Google Classroom
  async syncAssignments(classId: string, userId: string) {
    const classResult = await this.db.query('SELECT * FROM classes WHERE id = $1', [classId]);
    if (classResult.rows.length === 0) {
      throw new BadRequestException('Class not found');
    }
    const classRecord = classResult.rows[0];
    if (!classRecord.google_course_id) {
      throw new BadRequestException('Class is not linked to any Google Course');
    }

    let coursework = [];
    if (this.clientId === 'mock-client-id') {
      coursework = [
        {
          id: 'mock-cw-1',
          title: 'Forces and Acceleration lab report',
          description: 'Submit your lab report detailing Newton second law equations.',
          maxPoints: 100,
          dueDate: { year: 2026, month: 8, day: 25 },
          dueTime: { hours: 23, minutes: 59 },
          alternateLink: 'https://classroom.google.com/c/mock-course/a/mock-cw-1'
        }
      ];
    } else {
      try {
        const auth = await this.getAuthenticatedClient(userId);
        const classroom = google.classroom({ version: 'v1', auth });
        const res = await classroom.courses.courseWork.list({ courseId: classRecord.google_course_id });
        coursework = res.data.courseWork || [];
      } catch (err) {
        console.error('Sync coursework error:', err);
        throw new BadRequestException('Failed to retrieve coursework from Google Classroom');
      }
    }

    let syncedCount = 0;
    for (const cw of coursework) {
      // Determine due date timestamp
      let dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7); // Default fallback: 1 week from now
      
      if (cw.dueDate) {
        const year = cw.dueDate.year;
        const month = cw.dueDate.month - 1; // JS months are 0-indexed
        const day = cw.dueDate.day;
        const hours = cw.dueTime?.hours || 23;
        const minutes = cw.dueTime?.minutes || 59;
        dueDate = new Date(year, month, day, hours, minutes);
      }

      const checkRes = await this.db.query(
        'SELECT id FROM assignments WHERE class_id = $1 AND google_coursework_id = $2',
        [classId, cw.id],
      );

      if (checkRes.rows.length === 0) {
        // Insert new assignment
        await this.db.query(
          `INSERT INTO assignments (class_id, title, description, max_points, due_date, google_coursework_id, google_coursework_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [classId, cw.title, cw.description || '', cw.maxPoints || 100, dueDate, cw.id, cw.alternateLink || ''],
        );
        syncedCount++;
      } else {
        // Update existing assignment
        await this.db.query(
          `UPDATE assignments 
           SET title = $1, description = $2, max_points = $3, due_date = $4, google_coursework_url = $5
           WHERE class_id = $6 AND google_coursework_id = $7`,
          [cw.title, cw.description || '', cw.maxPoints || 100, dueDate, cw.alternateLink || '', classId, cw.id],
        );
        syncedCount++;
      }
    }

    return { success: true, totalClassroomAssignments: coursework.length, syncedOrUpdated: syncedCount };
  }

  // Sync grades from Google Classroom for a specific assignment
  async syncGrades(assignmentId: string, userId: string) {
    const assignResult = await this.db.query(
      `SELECT a.*, c.google_course_id 
       FROM assignments a 
       JOIN classes c ON a.class_id = c.id 
       WHERE a.id = $1`,
      [assignmentId],
    );
    if (assignResult.rows.length === 0) {
      throw new BadRequestException('Assignment not found');
    }
    const assignment = assignResult.rows[0];
    if (!assignment.google_coursework_id || !assignment.google_course_id) {
      throw new BadRequestException('Assignment or Class is not linked to Google Classroom');
    }

    let submissions = [];
    if (this.clientId === 'mock-client-id') {
      submissions = [
        {
          userId: 'google-stud-scott',
          draftGrade: 95.0,
          assignedGrade: 95.0,
          state: 'RETURNED'
        }
      ];
    } else {
      try {
        const auth = await this.getAuthenticatedClient(userId);
        const classroom = google.classroom({ version: 'v1', auth });
        const res = await classroom.courses.courseWork.studentSubmissions.list({
          courseId: assignment.google_course_id,
          courseWorkId: assignment.google_coursework_id,
        });
        submissions = res.data.studentSubmissions || [];
      } catch (err) {
        console.error('Grades sync error:', err);
        throw new BadRequestException('Failed to retrieve student submissions');
      }
    }

    let syncedCount = 0;
    for (const sub of submissions) {
      const googleStudentId = sub.userId;
      const score = sub.assignedGrade !== undefined ? sub.assignedGrade : sub.draftGrade;
      if (score === undefined || score === null) continue;

      // Find student by google_user_id
      const studentRes = await this.db.query(
        'SELECT id FROM users WHERE google_user_id = $1 AND role = $2',
        [googleStudentId, 'student'],
      );

      if (studentRes.rows.length > 0) {
        const studentId = studentRes.rows[0].id;
        
        // Insert or update grade in grades table
        await this.db.query(
          `INSERT INTO grades (assignment_id, student_id, score, feedback, graded_by, graded_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           ON CONFLICT (student_id, assignment_id) DO UPDATE 
           SET score = EXCLUDED.score, feedback = COALESCE(EXCLUDED.feedback, grades.feedback), 
               graded_by = EXCLUDED.graded_by, graded_at = NOW(), updated_at = NOW()`,
          [assignmentId, studentId, score, 'Imported from Google Classroom', userId],
        );
        syncedCount++;
      }
    }

    return { success: true, totalSubmissions: submissions.length, gradesSynced: syncedCount };
  }

  // Retrieve authenticated client publicly for sub-services
  async getAuthClientForUser(userId: string) {
    return this.getAuthenticatedClient(userId);
  }

  // Publish coursework from OminiSchools to Google Classroom
  async publishCoursework(
    userId: string,
    classId: string,
    title: string,
    description: string,
    maxPoints: number,
    dueDateStr: string,
  ) {
    const classResult = await this.db.query('SELECT * FROM classes WHERE id = $1', [classId]);
    if (classResult.rows.length === 0) {
      return null;
    }
    const classRecord = classResult.rows[0];
    if (!classRecord.google_course_id) {
      return null;
    }

    const dueDate = new Date(dueDateStr);

    if (this.clientId === 'mock-client-id') {
      return {
        googleCourseworkId: 'mock-google-cw-' + Math.random().toString(36).substr(2, 9),
        googleCourseworkUrl: 'https://classroom.google.com/c/mock-course-id/a/mock-cw-id',
      };
    }

    try {
      const auth = await this.getAuthenticatedClient(userId);
      const classroom = google.classroom({ version: 'v1', auth });

      const res = await classroom.courses.courseWork.create({
        courseId: classRecord.google_course_id,
        requestBody: {
          title,
          description,
          maxPoints,
          workType: 'ASSIGNMENT',
          state: 'PUBLISHED',
          dueDate: {
            year: dueDate.getFullYear(),
            month: dueDate.getMonth() + 1,
            day: dueDate.getDate(),
          },
          dueTime: {
            hours: 23,
            minutes: 59,
          },
        },
      });

      return {
        googleCourseworkId: res.data.id,
        googleCourseworkUrl: res.data.alternateLink,
      };
    } catch (err) {
      console.error('Failed to create coursework in Google Classroom:', err);
      return null;
    }
  }
}
