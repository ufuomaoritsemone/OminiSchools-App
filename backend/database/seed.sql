-- Seed file for Omni Schools Database

-- 1. Insert Schools
INSERT INTO schools (id, name, domain) VALUES
('11111111-1111-1111-1111-111111111111', 'Greenwood Academy', 'greenwood.edu'),
('22222222-2222-2222-2222-222222222222', 'Summit International', 'summit.school');

-- 2. Insert Users (Super Admins, Admins, Teachers, Students, Parents)
-- School 1: Greenwood Academy
INSERT INTO users (id, school_id, email, role, first_name, last_name, phone, auth_provider_id) VALUES
-- Admin
('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'admin@greenwood.edu', 'admin', 'Charles', 'Xavier', '555-0101', 'clerk_admin_1'),
-- Teachers
('t1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'ororo.munroe@greenwood.edu', 'teacher', 'Ororo', 'Munroe', '555-0102', 'clerk_teacher_1'),
('t1111112-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'logan.howlett@greenwood.edu', 'teacher', 'Logan', 'Howlett', '555-0103', 'clerk_teacher_2'),
-- Students
('s1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'scott.summers@greenwood.edu', 'student', 'Scott', 'Summers', '555-0104', 'clerk_student_1'),
('s1111112-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'jean.grey@greenwood.edu', 'student', 'Jean', 'Grey', '555-0105', 'clerk_student_2'),
-- Parents
('p1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'parent.grey@gmail.com', 'parent', 'John', 'Grey', '555-0106', 'clerk_parent_1');

-- School 2: Summit International
INSERT INTO users (id, school_id, email, role, first_name, last_name, phone, auth_provider_id) VALUES
-- Admin
('a2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'director@summit.school', 'admin', 'Bruce', 'Wayne', '555-0201', 'clerk_admin_2'),
-- Teachers
('t2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'selina.kyle@summit.school', 'teacher', 'Selina', 'Kyle', '555-0202', 'clerk_teacher_3'),
-- Students
('s2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'dick.grayson@summit.school', 'student', 'Dick', 'Grayson', '555-0204', 'clerk_student_3');

-- 3. Insert Classes
-- Greenwood Academy Classes
INSERT INTO classes (id, school_id, name, grade_level, term, teacher_id) VALUES
('c1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'AP Physics', 'Grade 11', 'Fall 2026', 't1111111-1111-1111-1111-111111111111'),
('c1111112-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Close Combat Tactics', 'Grade 10', 'Fall 2026', 't1111112-1111-1111-1111-111111111111');
-- Summit Classes
INSERT INTO classes (id, school_id, name, grade_level, term, teacher_id) VALUES
('c2222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', 'Advanced Gymnastics', 'Grade 12', 'Fall 2026', 't2222222-2222-2222-2222-222222222222');

-- 4. Enrollments
INSERT INTO enrollments (student_id, class_id, status) VALUES
('s1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'active'),
('s1111112-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'active'),
('s1111112-1111-1111-1111-111111111111', 'c1111112-1111-1111-1111-111111111111', 'active'),
('s2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'active');

-- 5. Parent Student Mapping
INSERT INTO parent_student_mappings (parent_id, student_id, relationship_type) VALUES
('p1111111-1111-1111-1111-111111111111', 's1111112-1111-1111-1111-111111111111', 'Father');

-- 6. Assignments
INSERT INTO assignments (id, class_id, title, description, max_points, due_date, syllabus_week) VALUES
('e1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Kinematics & Wind Fields', 'Calculate particle trajectory adjusting for pressure variances.', 100, '2026-07-20 23:59:00+01', 1),
('e1111112-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Thermodynamics of Storms', 'Write a paper on low pressure systems.', 100, '2026-07-28 23:59:00+01', 2);

-- 7. Grades
INSERT INTO grades (assignment_id, student_id, submission_url, score, feedback, graded_by, graded_at) VALUES
('e1111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', 'https://s3.amazonaws.com/submissions/scott_kinematics.pdf', 92.50, 'Excellent form, but watch rounding issues.', 't1111111-1111-1111-1111-111111111111', '2026-07-11 14:00:00+01');

-- 8. Invoices
INSERT INTO invoices (school_id, student_id, amount, balance_due, description, status, due_date, term) VALUES
('11111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', 5000.00, 1500.00, 'Fall Term Tuition', 'partially_paid', '2026-08-01', 'Fall 2026');

-- 9. Merits
INSERT INTO merits (student_id, teacher_id, title, points, description) VALUES
('s1111112-1111-1111-1111-111111111111', 't1111111-1111-1111-1111-111111111111', 'Outstanding Focus', 10, 'Showed impressive mental shield control during stress simulations.');
