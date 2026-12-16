-- ============================================================
-- 1. TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS content_updates (
    id SMALLINT PRIMARY KEY,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profile (
    id SMALLINT PRIMARY KEY,
    eyebrow VARCHAR(120) NOT NULL,
    name VARCHAR(180) NOT NULL,
    subtitle TEXT NOT NULL,
    birthdate VARCHAR(120) NOT NULL,
    phone VARCHAR(80) NOT NULL,
    email VARCHAR(180) NOT NULL,
    objective TEXT NOT NULL,
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS footer (
    id SMALLINT PRIMARY KEY,
    copyright VARCHAR(180) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(80) NOT NULL,
    linkedin VARCHAR(255) NOT NULL,
    github VARCHAR(255) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS competencies (
    id SERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS education (
    id SERIAL PRIMARY KEY,
    date_range VARCHAR(120) NOT NULL,
    institution VARCHAR(180) NOT NULL,
    course VARCHAR(180) NOT NULL,
    location VARCHAR(180) NOT NULL,
    graduation VARCHAR(80) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS coursework (
    id SERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    certificate VARCHAR(180) NOT NULL,
    date_label VARCHAR(80) NOT NULL,
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    technologies VARCHAR(255) NOT NULL,
    achievement TEXT NOT NULL,
    link VARCHAR(255) NOT NULL,
    date_label VARCHAR(80) NOT NULL,
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    demo_url VARCHAR(500) NOT NULL DEFAULT '',
    source_url VARCHAR(500) NOT NULL DEFAULT '',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leadership (
    id SERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    role VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    achievement TEXT NOT NULL,
    date_label VARCHAR(80) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_links (
    id SERIAL PRIMARY KEY,
    label VARCHAR(100) NOT NULL,
    url VARCHAR(255) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_references (
    id SERIAL PRIMARY KEY,
    name VARCHAR(180) NOT NULL,
    position VARCHAR(180) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(80) NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skill_groups (
    id SERIAL PRIMARY KEY,
    group_name VARCHAR(180) NOT NULL,
    sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS skill_items (
    id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES skill_groups(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    level VARCHAR(80) NOT NULL,
    sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS portfolio_sections (
    id SERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    intro TEXT NOT NULL,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_section_items (
    id SERIAL PRIMARY KEY,
    section_id INT NOT NULL REFERENCES portfolio_sections(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    image_url VARCHAR(500) NOT NULL DEFAULT '',
    link_url VARCHAR(500) NOT NULL DEFAULT '',
    link_label VARCHAR(100) NOT NULL DEFAULT '',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_portfolio_section_items_section_sort
    ON portfolio_section_items (section_id, sort_order, id);

-- ============================================================
-- 2. AUTO-UPDATE updated_at TRIGGERS (replaces MySQL ON UPDATE)
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_content_updates_updated_at ON content_updates;
CREATE TRIGGER trg_content_updates_updated_at
    BEFORE UPDATE ON content_updates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_profile_updated_at ON profile;
CREATE TRIGGER trg_profile_updated_at
    BEFORE UPDATE ON profile
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_footer_updated_at ON footer;
CREATE TRIGGER trg_footer_updated_at
    BEFORE UPDATE ON footer
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_competencies_updated_at ON competencies;
CREATE TRIGGER trg_competencies_updated_at
    BEFORE UPDATE ON competencies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_education_updated_at ON education;
CREATE TRIGGER trg_education_updated_at
    BEFORE UPDATE ON education
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_coursework_updated_at ON coursework;
CREATE TRIGGER trg_coursework_updated_at
    BEFORE UPDATE ON coursework
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_leadership_updated_at ON leadership;
CREATE TRIGGER trg_leadership_updated_at
    BEFORE UPDATE ON leadership
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_portfolio_links_updated_at ON portfolio_links;
CREATE TRIGGER trg_portfolio_links_updated_at
    BEFORE UPDATE ON portfolio_links
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_portfolio_references_updated_at ON portfolio_references;
CREATE TRIGGER trg_portfolio_references_updated_at
    BEFORE UPDATE ON portfolio_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_portfolio_sections_updated_at ON portfolio_sections;
CREATE TRIGGER trg_portfolio_sections_updated_at
    BEFORE UPDATE ON portfolio_sections
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_portfolio_section_items_updated_at ON portfolio_section_items;
CREATE TRIGGER trg_portfolio_section_items_updated_at
    BEFORE UPDATE ON portfolio_section_items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- 3. SEED DATA
-- ============================================================

INSERT INTO content_updates (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO profile (id, eyebrow, name, subtitle, birthdate, phone, email, objective)
VALUES (
    1,
    'Personal Profile',
    'Khem Micolob Paliqueron',
    'Aspiring professional focused on technology, problem solving, and continuous learning.',
    '05 September 2005 (20 years old)',
    '+63 930 294 9846',
    'ae202402612@wmsu.edu.ph',
    'To pursue a challenging role where I can apply my knowledge, creativity, and technical skills to contribute to meaningful projects, continue learning, and grow as a dependable professional in the field of technology and development.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO footer (id, copyright, email, phone, linkedin, github)
VALUES (
    1,
    '2025 Khem Micolob Paliqueron',
    'ae202402612@wmsu.edu.ph',
    '+639302949846',
    'https://www.linkedin.com/in/khem-paliqueron-2466aa3a7',
    'https://github.com/Khem-09'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO competencies (title, description, sort_order)
SELECT * FROM (
    VALUES
        ('Communication', 'Effectively explains ideas, collaborates with team members, and presents solutions in a clear and professional manner.', 1),
        ('Problem Solving', 'Approaches tasks with analytical thinking and works toward practical solutions when facing technical or project challenges.', 2),
        ('Adaptability', 'Quickly learns new tools, adjusts to changes in requirements, and remains productive in dynamic environments.', 3)
) AS seed(title, description, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM competencies);

INSERT INTO education (date_range, institution, course, location, graduation, sort_order)
SELECT * FROM (
    VALUES
        ('2022 - Present', 'Western Mindanao State University', 'Bachelor of Science in Computer Science', 'Zamboanga City, Philippines', '2026', 1),
        ('2018 - 2022', 'Kabasalan Science and Technology High School', 'Senior High School', 'Kabasalan, Zamboanga Sibugay', '2022', 2)
) AS seed(date_range, institution, course, location, graduation, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM education);

INSERT INTO coursework (title, description, certificate, date_label, sort_order)
SELECT * FROM (
    VALUES
        ('Web Development', 'Fundamentals of creating responsive websites using HTML, CSS, and structured design principles.', 'Web Fundamentals', '2024', 1),
        ('Database Management', 'Introduction to database systems, data organization, queries, and efficient data handling.', 'Database Essentials', '2024', 2),
        ('Programming Logic', 'Core concepts in problem solving, logic design, algorithms, and coding structure.', 'Intro to Programming', '2023', 3)
) AS seed(title, description, certificate, date_label, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM coursework);

INSERT INTO projects (title, description, technologies, achievement, link, date_label, sort_order)
SELECT * FROM (
    VALUES
        ('Student Portfolio Website', 'Designed and developed a responsive personal portfolio website to showcase academic background, skills, and contact information.', 'HTML, CSS', 'Built a clean, mobile-friendly personal brand site.', 'https://yourportfolio.example', '2025', 1),
        ('Simple Inventory System', 'Created a basic inventory management platform to track products, stock counts, and item records.', 'PHP, MySQL, HTML, CSS', 'Improved data organization and simplified item tracking workflows.', 'https://github.com/Khem-09/garment_ordering_system', 'October-December 2025', 2)
) AS seed(title, description, technologies, achievement, link, date_label, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM projects);

INSERT INTO leadership (title, role, description, achievement, date_label, sort_order)
SELECT * FROM (
    VALUES
        ('GDG on Campus Western Mindanao State University', 'Member', 'Participated in coding activities and workshops to enhance programming and software development skills. Contributed to team projects and collaborative coding challenges.', 'Supported student technology-related events.', '2024 - Present', 1),
        ('GDG on Campus WMSU - InfoSession 2025', 'Participant', 'Learned the fundamentals of hackathons and the importance of active engagement and collaboration in team-based problem-solving.', 'Collaborated and engaged in learning new technologies.', '2025', 2)
) AS seed(title, role, description, achievement, date_label, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM leadership);

INSERT INTO portfolio_links (label, url, sort_order)
SELECT * FROM (
    VALUES
        ('GitHub', 'https://github.com/Khem-09', 1),
        ('LinkedIn', 'https://www.linkedin.com/in/khem-paliqueron-2466aa3a7', 2)
) AS seed(label, url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM portfolio_links);

INSERT INTO portfolio_references (name, position, email, phone, sort_order)
SELECT 'Professor Name', 'Computer Science Instructor', 'professor.name@email.com', '+63 912 000 0000', 1
WHERE NOT EXISTS (SELECT 1 FROM portfolio_references);

INSERT INTO skill_groups (group_name, sort_order)
SELECT 'Programming', 1
WHERE NOT EXISTS (SELECT 1 FROM skill_groups WHERE group_name = 'Programming');

INSERT INTO skill_groups (group_name, sort_order)
SELECT 'Design & Tools', 2
WHERE NOT EXISTS (SELECT 1 FROM skill_groups WHERE group_name = 'Design & Tools');

INSERT INTO skill_items (group_id, name, level, sort_order)
SELECT g.id, s.name, s.level, s.position
FROM skill_groups g
JOIN (
    VALUES
        ('Programming', 'HTML', 'Advanced', 1),
        ('Programming', 'CSS', 'Advanced', 2),
        ('Programming', 'PHP', 'Intermediate', 3),
        ('Programming', 'JavaScript', 'Beginner', 4),
        ('Design & Tools', 'UI Design', 'Intermediate', 1),
        ('Design & Tools', 'Responsive Layouts', 'Advanced', 2),
        ('Design & Tools', 'Git/GitHub', 'Intermediate', 3),
        ('Design & Tools', 'Microsoft Office', 'Advanced', 4)
) AS s(group_name, name, level, position)
    ON s.group_name = g.group_name
WHERE NOT EXISTS (SELECT 1 FROM skill_items);