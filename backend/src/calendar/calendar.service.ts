import { Injectable, BadRequestException } from '@nestjs/common';
import { google } from 'googleapis';
import { DatabaseService } from '../database/database.service';
import { GoogleClassroomService } from '../google-classroom/google-classroom.service';

@Injectable()
export class CalendarService {
  constructor(
    private readonly db: DatabaseService,
    private readonly googleClassroomService: GoogleClassroomService,
  ) {}

  async createEvent(
    schoolId: string,
    teacherId: string,
    data: {
      classId: string;
      title: string;
      description?: string;
      scheduledDate: string;
      syncToGoogle?: boolean;
    },
  ) {
    // Validate target class
    const classCheck = await this.db.query(
      'SELECT id, google_course_id FROM classes WHERE id = $1 AND school_id = $2',
      [data.classId, schoolId],
    );
    if (classCheck.rows.length === 0) {
      throw new BadRequestException('Target class not found in this school context');
    }
    const classRecord = classCheck.rows[0];

    let googleEventId = null;

    if (data.syncToGoogle && classRecord.google_course_id) {
      try {
        const auth = await this.googleClassroomService.getAuthClientForUser(teacherId);
        
        // If client is mock, generate a mock google event id
        const clientId = process.env.GOOGLE_CLIENT_ID || 'mock-client-id';
        if (clientId === 'mock-client-id') {
          googleEventId = 'mock-google-event-' + Math.random().toString(36).substr(2, 9);
        } else {
          const classroom = google.classroom({ version: 'v1', auth });
          const courseRes = await classroom.courses.get({ id: classRecord.google_course_id });
          const calendarId = courseRes.data.calendarId;

          if (calendarId) {
            const calendar = google.calendar({ version: 'v3', auth });
            const eventRes = await calendar.events.insert({
              calendarId,
              requestBody: {
                summary: data.title,
                description: data.description,
                start: { date: data.scheduledDate },
                end: { date: data.scheduledDate },
              },
            });
            googleEventId = eventRes.data.id;
          }
        }
      } catch (err) {
        console.error('Failed to sync event to Google Calendar:', err);
        // Continue and save locally even if sync fails
      }
    }

    const result = await this.db.query(
      `INSERT INTO syllabus_events (
        school_id, class_id, teacher_id, title, description, scheduled_date, google_event_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        schoolId,
        data.classId,
        teacherId,
        data.title,
        data.description || null,
        data.scheduledDate,
        googleEventId,
      ],
    );

    return result.rows[0];
  }

  async findAllEvents(schoolId: string, classId: string, userId: string) {
    // 1. Fetch local syllabus events
    const localRes = await this.db.query(
      `SELECT e.*, u.first_name || ' ' || u.last_name as teacher_name
       FROM syllabus_events e
       JOIN users u ON e.teacher_id = u.id
       WHERE e.class_id = $1 AND e.school_id = $2
       ORDER BY e.scheduled_date ASC`,
      [classId, schoolId],
    );

    const localEvents = localRes.rows.map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      date: row.scheduled_date instanceof Date ? row.scheduled_date.toISOString().split('T')[0] : row.scheduled_date,
      teacherName: row.teacher_name,
      source: 'local',
      googleEventId: row.google_event_id,
    }));

    // 2. Fetch class mapping to Google Classroom
    const classCheck = await this.db.query(
      'SELECT google_course_id, teacher_id FROM classes WHERE id = $1 AND school_id = $2',
      [classId, schoolId],
    );

    if (classCheck.rows.length === 0) {
      return localEvents;
    }
    const classRecord = classCheck.rows[0];

    // If linked, pull down google calendar events
    if (classRecord.google_course_id) {
      try {
        const googleEvents = [];
        const clientId = process.env.GOOGLE_CLIENT_ID || 'mock-client-id';

        if (clientId === 'mock-client-id') {
          // Mock Google Calendar Events
          googleEvents.push({
            id: 'mock-gcal-1',
            title: '📅 AP Physics Midterm Prep Session',
            description: 'Online Google Meet revision session covering mechanical dynamics.',
            date: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString().split('T')[0], // 2 days from now
            source: 'google',
          });
          googleEvents.push({
            id: 'mock-gcal-2',
            title: '📅 Science Lab Practical Exam',
            description: 'Classroom laboratory exercise testing force vectors. Bring writing pad.',
            date: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0], // 5 days from now
            source: 'google',
          });
        } else {
          // Use class teacher's credentials to query course calendar
          const auth = await this.googleClassroomService.getAuthClientForUser(classRecord.teacher_id);
          const classroom = google.classroom({ version: 'v1', auth });
          const courseRes = await classroom.courses.get({ id: classRecord.google_course_id });
          const calendarId = courseRes.data.calendarId;

          if (calendarId) {
            const calendar = google.calendar({ version: 'v3', auth });
            const listRes = await calendar.events.list({
              calendarId,
              timeMin: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
              singleEvents: true,
              maxResults: 30,
            });

            for (const item of listRes.data.items || []) {
              const dateStr = item.start?.date || item.start?.dateTime?.split('T')[0];
              if (dateStr) {
                // Deduplicate if already present in local db
                const existsLocally = localEvents.some((le) => le.googleEventId === item.id);
                if (!existsLocally) {
                  googleEvents.push({
                    id: item.id,
                    title: item.summary || 'Google Calendar Event',
                    description: item.description || '',
                    date: dateStr,
                    source: 'google',
                  });
                }
              }
            }
          }
        }

        return [...localEvents, ...googleEvents];
      } catch (err) {
        console.error('Failed to load Google Calendar events:', err);
        return localEvents;
      }
    }

    return localEvents;
  }
}
