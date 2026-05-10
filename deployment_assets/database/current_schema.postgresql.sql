-- EduMinds PostgreSQL schema snapshot generated from SQLAlchemy metadata.
-- Use Alembic for subsequent upgrades; this file is the static bootstrap snapshot.


CREATE TABLE mentors (
	id SERIAL NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	expertise VARCHAR(100) NOT NULL, 
	location VARCHAR(100) DEFAULT 'Bayelsa' NOT NULL, 
	bio TEXT, 
	rate_ngn INTEGER, 
	is_active BOOLEAN DEFAULT 'true' NOT NULL, 
	auth_id VARCHAR(255), 
	profile_image VARCHAR(500), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);


CREATE TABLE skill_roadmaps (
	id SERIAL NOT NULL, 
	skill_name VARCHAR(100) NOT NULL, 
	roadmap TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);


CREATE TABLE skills (
	id SERIAL NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	description VARCHAR(255), 
	is_free BOOLEAN, 
	price_ngn FLOAT, 
	price_usd FLOAT, 
	is_featured BOOLEAN, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);


CREATE TABLE users (
	id SERIAL NOT NULL, 
	username VARCHAR(100) NOT NULL, 
	email VARCHAR(150) NOT NULL, 
	hashed_password VARCHAR(255) NOT NULL, 
	is_admin BOOLEAN, 
	role VARCHAR(50), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);


CREATE TABLE vocational_skills (
	id SERIAL NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	category VARCHAR(100) NOT NULL, 
	bayelsa_focus BOOLEAN DEFAULT 'false' NOT NULL, 
	PRIMARY KEY (id)
);


CREATE TABLE barbing_submissions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	image_filename VARCHAR(255) NOT NULL, 
	ai_score FLOAT, 
	ai_tips TEXT, 
	ai_summary TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);


CREATE TABLE catering_submissions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	image_filename VARCHAR(255) NOT NULL, 
	ai_score FLOAT, 
	ai_tips TEXT, 
	ai_summary TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);


CREATE TABLE instructor_broadcasts (
	id SERIAL NOT NULL, 
	skill_id INTEGER NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	content TEXT NOT NULL, 
	video_url VARCHAR(1000), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id)
);


CREATE TABLE lessons (
	id SERIAL NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	description TEXT, 
	video_url VARCHAR(255), 
	order_index INTEGER, 
	skill_id INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id)
);


CREATE TABLE mentor_reviews (
	id SERIAL NOT NULL, 
	submission_id INTEGER NOT NULL, 
	submission_type VARCHAR(20) NOT NULL, 
	reviewer_id INTEGER NOT NULL, 
	comment TEXT NOT NULL, 
	voice_note_url VARCHAR(500), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(reviewer_id) REFERENCES users (id)
);


CREATE TABLE message_queue (
	id SERIAL NOT NULL, 
	sender_id INTEGER NOT NULL, 
	receiver_id INTEGER NOT NULL, 
	content TEXT NOT NULL, 
	client_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	queued_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	synced_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(sender_id) REFERENCES users (id), 
	FOREIGN KEY(receiver_id) REFERENCES users (id)
);


CREATE TABLE messages (
	id SERIAL NOT NULL, 
	sender_id INTEGER NOT NULL, 
	receiver_id INTEGER NOT NULL, 
	content TEXT NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	is_read BOOLEAN DEFAULT false NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(sender_id) REFERENCES users (id), 
	FOREIGN KEY(receiver_id) REFERENCES users (id)
);


CREATE TABLE solar_calculations (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	daily_kwh FLOAT NOT NULL, 
	autonomy_days FLOAT NOT NULL, 
	panel_watts FLOAT NOT NULL, 
	panel_count INTEGER NOT NULL, 
	battery_kwh FLOAT NOT NULL, 
	battery_count INTEGER NOT NULL, 
	peak_sun_hours FLOAT NOT NULL, 
	ai_summary TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);


CREATE TABLE students (
	id SERIAL NOT NULL, 
	full_name VARCHAR(100) NOT NULL, 
	email VARCHAR(150) NOT NULL, 
	enrollment_id VARCHAR(50) NOT NULL, 
	is_active BOOLEAN, 
	ai_approved BOOLEAN, 
	ai_feedback TEXT, 
	needs_correction BOOLEAN, 
	skill_id INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (enrollment_id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id)
);


CREATE TABLE tailoring_submissions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	image_filename VARCHAR(255) NOT NULL, 
	ai_score FLOAT, 
	ai_tips TEXT, 
	ai_summary TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);


CREATE TABLE transactions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	skill_id INTEGER NOT NULL, 
	amount FLOAT NOT NULL, 
	currency VARCHAR(10) NOT NULL, 
	reference VARCHAR(255) NOT NULL, 
	status VARCHAR(50), 
	provider VARCHAR(50) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id)
);


CREATE TABLE user_progress (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	roadmap_id INTEGER NOT NULL, 
	stage_index INTEGER NOT NULL, 
	is_completed BOOLEAN DEFAULT false NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_user_progress_stage UNIQUE (user_id, roadmap_id, stage_index), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(roadmap_id) REFERENCES skill_roadmaps (id)
);


CREATE TABLE user_skill_access (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	skill_id INTEGER NOT NULL, 
	active BOOLEAN, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	assignment_video_url VARCHAR(1000), 
	assignment_blob_name VARCHAR(255), 
	status VARCHAR(50), 
	ai_score FLOAT, 
	ai_feedback TEXT, 
	graded_at TIMESTAMP WITH TIME ZONE, 
	certificate_hash VARCHAR(255), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id), 
	UNIQUE (certificate_hash)
);


CREATE TABLE video_chapters (
	id SERIAL NOT NULL, 
	vocational_skill_id INTEGER NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	week_number INTEGER, 
	video_url VARCHAR(1000), 
	reading_material TEXT, 
	start_time FLOAT NOT NULL, 
	order_index INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(vocational_skill_id) REFERENCES vocational_skills (id)
);


CREATE TABLE broadcast_read_status (
	id SERIAL NOT NULL, 
	broadcast_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	read_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(broadcast_id) REFERENCES instructor_broadcasts (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);


CREATE TABLE checklist_items (
	id SERIAL NOT NULL, 
	chapter_id INTEGER NOT NULL, 
	text VARCHAR(300) NOT NULL, 
	order_index INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(chapter_id) REFERENCES video_chapters (id)
);


CREATE TABLE submissions (
	id SERIAL NOT NULL, 
	student_id INTEGER, 
	video_url VARCHAR(1000), 
	blob_name VARCHAR(255), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(student_id) REFERENCES students (id)
);


CREATE TABLE video_submissions (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	skill_id INTEGER NOT NULL, 
	lesson_id INTEGER NOT NULL, 
	blob_name VARCHAR(255) NOT NULL, 
	video_url VARCHAR(1000), 
	status VARCHAR(50), 
	preferred_language VARCHAR(10), 
	ai_score FLOAT, 
	ai_feedback VARCHAR(1000), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(skill_id) REFERENCES skills (id), 
	FOREIGN KEY(lesson_id) REFERENCES lessons (id)
);

CREATE UNIQUE INDEX ix_mentors_auth_id ON mentors (auth_id);

CREATE INDEX ix_mentors_expertise ON mentors (expertise);

CREATE INDEX ix_mentors_id ON mentors (id);

CREATE INDEX ix_skill_roadmaps_id ON skill_roadmaps (id);

CREATE INDEX ix_skill_roadmaps_skill_name ON skill_roadmaps (skill_name);

CREATE INDEX ix_skills_id ON skills (id);

CREATE UNIQUE INDEX ix_users_email ON users (email);

CREATE INDEX ix_users_id ON users (id);

CREATE UNIQUE INDEX ix_users_username ON users (username);

CREATE INDEX ix_vocational_skills_category ON vocational_skills (category);

CREATE INDEX ix_vocational_skills_id ON vocational_skills (id);

CREATE INDEX ix_vocational_skills_title ON vocational_skills (title);

CREATE INDEX ix_barbing_submissions_id ON barbing_submissions (id);

CREATE INDEX ix_barbing_submissions_user_id ON barbing_submissions (user_id);

CREATE INDEX ix_catering_submissions_id ON catering_submissions (id);

CREATE INDEX ix_catering_submissions_user_id ON catering_submissions (user_id);

CREATE INDEX ix_instructor_broadcasts_id ON instructor_broadcasts (id);

CREATE INDEX ix_lessons_id ON lessons (id);

CREATE INDEX ix_mentor_reviews_id ON mentor_reviews (id);

CREATE INDEX ix_mentor_reviews_reviewer_id ON mentor_reviews (reviewer_id);

CREATE INDEX ix_mentor_reviews_submission_id ON mentor_reviews (submission_id);

CREATE INDEX ix_message_queue_id ON message_queue (id);

CREATE INDEX ix_message_queue_receiver_id ON message_queue (receiver_id);

CREATE INDEX ix_message_queue_sender_id ON message_queue (sender_id);

CREATE INDEX ix_messages_id ON messages (id);

CREATE INDEX ix_messages_receiver_id ON messages (receiver_id);

CREATE INDEX ix_messages_sender_id ON messages (sender_id);

CREATE INDEX ix_solar_calculations_id ON solar_calculations (id);

CREATE INDEX ix_solar_calculations_user_id ON solar_calculations (user_id);

CREATE UNIQUE INDEX ix_students_email ON students (email);

CREATE INDEX ix_students_id ON students (id);

CREATE INDEX ix_tailoring_submissions_id ON tailoring_submissions (id);

CREATE INDEX ix_tailoring_submissions_user_id ON tailoring_submissions (user_id);

CREATE INDEX ix_transactions_id ON transactions (id);

CREATE UNIQUE INDEX ix_transactions_reference ON transactions (reference);

CREATE INDEX ix_user_progress_id ON user_progress (id);

CREATE INDEX ix_user_progress_roadmap_id ON user_progress (roadmap_id);

CREATE INDEX ix_user_progress_user_id ON user_progress (user_id);

CREATE INDEX ix_user_skill_access_id ON user_skill_access (id);

CREATE INDEX ix_video_chapters_id ON video_chapters (id);

CREATE INDEX ix_broadcast_read_status_id ON broadcast_read_status (id);

CREATE INDEX ix_checklist_items_id ON checklist_items (id);

CREATE INDEX ix_submissions_id ON submissions (id);

CREATE INDEX ix_video_submissions_id ON video_submissions (id);
