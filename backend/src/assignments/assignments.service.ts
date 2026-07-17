import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GoogleClassroomService } from '../google-classroom/google-classroom.service';

interface Resource {
  type: 'video' | 'pdf' | 'website';
  title: string;
  url: string;
}

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly googleClassroomService: GoogleClassroomService,
  ) {}

  async create(
    userId: string,
    schoolId: string,
    data: {
      classId: string;
      title: string;
      description: string;
      maxPoints: number;
      dueDate: string;
      syllabusWeek?: number;
      resources?: Resource[];
      publishToGoogle?: boolean;
    },
  ) {
    let googleCwId: string | null = null;
    let googleCwUrl: string | null = null;

    // Optional Google Classroom publish hook
    if (data.publishToGoogle) {
      try {
        const googleRes = await this.googleClassroomService.publishCoursework(
          userId,
          data.classId,
          data.title,
          data.description,
          data.maxPoints,
          data.dueDate,
        );
        if (googleRes) {
          googleCwId = googleRes.googleCourseworkId;
          googleCwUrl = googleRes.googleCourseworkUrl;
        }
      } catch (err) {
        console.error('Bypassed Google coursework publish error:', err);
      }
    }

    const resourcesJson = JSON.stringify(data.resources || []);

    const result = await this.db.query(
      `INSERT INTO assignments (
        class_id, title, description, max_points, due_date, 
        syllabus_week, resources, google_coursework_id, google_coursework_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        data.classId,
        data.title,
        data.description,
        data.maxPoints || 100,
        data.dueDate,
        data.syllabusWeek || null,
        resourcesJson,
        googleCwId,
        googleCwUrl,
      ],
    );

    return result.rows[0];
  }

  async findAll(schoolId: string, classId?: string) {
    if (classId) {
      const result = await this.db.query(
        `SELECT a.*, c.name as class_name 
         FROM assignments a 
         JOIN classes c ON a.class_id = c.id 
         WHERE c.id = $1 AND c.school_id = $2
         ORDER BY a.due_date ASC`,
        [classId, schoolId],
      );
      return result.rows;
    }

    const result = await this.db.query(
      `SELECT a.*, c.name as class_name 
       FROM assignments a 
       JOIN classes c ON a.class_id = c.id 
       WHERE c.school_id = $1
       ORDER BY a.due_date ASC`,
      [schoolId],
    );
    return result.rows;
  }

  async findOne(schoolId: string, id: string) {
    const result = await this.db.query(
      `SELECT a.*, c.name as class_name 
       FROM assignments a 
       JOIN classes c ON a.class_id = c.id 
       WHERE a.id = $1 AND c.school_id = $2`,
      [id, schoolId],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Assignment not found');
    }
    return result.rows[0];
  }

  // AI Coursework Suggestion Engine
  async generateSuggestions(
    topic: string,
    gradeLevel: string,
    subject: string,
    syllabusWeek?: number,
  ) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return this.generateMockSuggestions(topic, gradeLevel, subject, syllabusWeek);
    }

    try {
      const prompt = `
        You are an expert AI curriculum planner.
        Create an academic coursework/assignment for:
        Topic: "${topic}"
        Grade Level: "${gradeLevel}"
        Subject: "${subject}"
        Syllabus Week: ${syllabusWeek || 'Any'}

        Format the output strictly as a JSON object with:
        - "title": string,
        - "description": string (detailed description of assignment tasks, instructions, and objectives),
        - "maxPoints": number (standard total points, e.g. 50, 100),
        - "resources": Array of objects:
            - "type": string (exactly either "video", "pdf", or "website")
            - "title": string (descriptive name of the suggested resource)
            - "url": string (a realistic placeholder educational link)
        Do NOT wrap the response in any markdown symbols or formatting. Respond only with the raw JSON.
      `;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
        },
      );

      if (!response.ok) {
        throw new Error('Gemini API request failed');
      }

      const resData = await response.json();
      const textResponse = resData.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!textResponse) {
        throw new Error('Empty response from Gemini');
      }

      return JSON.parse(textResponse);
    } catch (err) {
      console.warn('Gemini API error, falling back to mock generator:', err);
      return this.generateMockSuggestions(topic, gradeLevel, subject, syllabusWeek);
    }
  }

  // Fallback high-fidelity local generator
  private generateMockSuggestions(
    topic: string,
    gradeLevel: string,
    subject: string,
    syllabusWeek?: number,
  ) {
    const cleanedTopic = topic.trim().toLowerCase();
    
    // Physics / Science Fallback
    if (cleanedTopic.includes('force') || cleanedTopic.includes('newton') || cleanedTopic.includes('physic') || cleanedTopic.includes('motion')) {
      return {
        title: `Lab Report: Newton's Laws of Motion in Action`,
        description: `Perform simple home/classroom experiments demonstrating inertia, force acceleration, and action-reaction. Draft a detailed laboratory report mapping observations to math formulas (F = ma) and explain the structural importance of mass.`,
        maxPoints: 100,
        resources: [
          {
            type: 'video',
            title: `Understanding Newton's Laws of Motion - CrashCourse Physics`,
            url: `https://www.youtube.com/watch?v=kKKM8Y-g7lk`
          },
          {
            type: 'pdf',
            title: `AP Physics 1 Textbook - Chapter 4: Dynamics & Forces`,
            url: `https://openstax.org/details/books/college-physics-ap-courses`
          },
          {
            type: 'website',
            title: `Interactive Forces Sandbox - PhET Simulations`,
            url: `https://phet.colorado.edu/en/simulations/forces-and-motion-basics`
          }
        ]
      };
    }

    // Math / Algebra Fallback
    if (cleanedTopic.includes('algebra') || cleanedTopic.includes('equation') || cleanedTopic.includes('math') || cleanedTopic.includes('calculus')) {
      return {
        title: `Comprehensive Guide: Solving Systems of Linear Equations`,
        description: `Complete the exercise sheet solving systems of equations using Substitution, Elimination, and Graphing methods. Write a short explanation of what the intersection point represents in a real-world supply/demand scenario.`,
        maxPoints: 50,
        resources: [
          {
            type: 'video',
            title: `Khan Academy: Systems of Equations Intro`,
            url: `https://www.youtube.com/watch?v=nok99JOhcjo`
          },
          {
            type: 'pdf',
            title: `Linear Algebra Practice Sheet & Answer Key`,
            url: `https://www.math.utah.edu/online/1010/linear`
          },
          {
            type: 'website',
            title: `Systems of Equations Solver Tool - Symbolab`,
            url: `https://www.symbolab.com/solver/system-of-equations-calculator`
          }
        ]
      };
    }

    // Default general response
    return {
      title: `Project Research: Overview of ${topic}`,
      description: `Draft a 3-page research paper detailing the foundational concepts, history, and real-world applications of "${topic}" in ${subject}. Incorporate at least 3 citation sources and explain how this aligns with ${gradeLevel} curriculum standards for week ${syllabusWeek || 1}.`,
      maxPoints: 100,
      resources: [
        {
          type: 'video',
          title: `Introductory Seminar: ${topic} Fundamentals`,
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}`
        },
        {
          type: 'pdf',
          title: `Curriculum Syllabus Guide & Notes: ${topic}`,
          url: `https://en.wikipedia.org/wiki/Special:ExportPDF/${encodeURIComponent(topic)}`
        },
        {
          type: 'website',
          title: `Comprehensive Article & References: ${topic}`,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(topic)}`
        }
      ]
    };
  }
}
