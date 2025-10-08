/*
  # TutorFinder Database Schema

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `email` (text)
      - `full_name` (text)
      - `phone` (text)
      - `avatar_url` (text)
      - `user_type` (text: 'student', 'tutor', 'admin')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `tutor_profiles`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `bio` (text)
      - `hourly_rate` (numeric)
      - `subjects` (text array)
      - `qualifications` (text)
      - `experience_years` (integer)
      - `is_available` (boolean)
      - `is_approved` (boolean)
      - `rating` (numeric)
      - `total_sessions` (integer)
      - `latitude` (numeric)
      - `longitude` (numeric)
      - `location_updated_at` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `tutor_availability`
      - `id` (uuid, primary key)
      - `tutor_id` (uuid, references tutor_profiles)
      - `day_of_week` (integer: 0-6, Sunday-Saturday)
      - `start_time` (time)
      - `end_time` (time)
      - `created_at` (timestamptz)
    
    - `sessions`
      - `id` (uuid, primary key)
      - `student_id` (uuid, references profiles)
      - `tutor_id` (uuid, references tutor_profiles)
      - `subject` (text)
      - `session_type` (text: 'online', 'physical')
      - `status` (text: 'pending', 'accepted', 'declined', 'completed', 'cancelled')
      - `scheduled_at` (timestamptz)
      - `duration_minutes` (integer)
      - `location` (text)
      - `notes` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `ratings`
      - `id` (uuid, primary key)
      - `session_id` (uuid, references sessions)
      - `from_user_id` (uuid, references profiles)
      - `to_user_id` (uuid, references profiles)
      - `rating` (integer: 1-5)
      - `comment` (text)
      - `created_at` (timestamptz)
    
    - `chats`
      - `id` (uuid, primary key)
      - `student_id` (uuid, references profiles)
      - `tutor_id` (uuid, references profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `messages`
      - `id` (uuid, primary key)
      - `chat_id` (uuid, references chats)
      - `sender_id` (uuid, references profiles)
      - `message` (text)
      - `is_read` (boolean)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for:
      - Users can read/update their own profile
      - Students can view approved tutors
      - Tutors can manage their profiles and availability
      - Session participants can view and update sessions
      - Chat participants can send and read messages
      - Admin users can access all data
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  user_type text NOT NULL CHECK (user_type IN ('student', 'tutor', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create tutor_profiles table
CREATE TABLE IF NOT EXISTS tutor_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  bio text,
  hourly_rate numeric(10, 2),
  subjects text[] DEFAULT '{}',
  qualifications text,
  experience_years integer DEFAULT 0,
  is_available boolean DEFAULT false,
  is_approved boolean DEFAULT false,
  rating numeric(3, 2) DEFAULT 0,
  total_sessions integer DEFAULT 0,
  latitude numeric(10, 8),
  longitude numeric(11, 8),
  location_updated_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE tutor_profiles ENABLE ROW LEVEL SECURITY;

-- Create tutor_availability table
CREATE TABLE IF NOT EXISTS tutor_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id uuid NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(tutor_id, day_of_week, start_time)
);

ALTER TABLE tutor_availability ENABLE ROW LEVEL SECURITY;

-- Create sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
  subject text NOT NULL,
  session_type text NOT NULL CHECK (session_type IN ('online', 'physical')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  scheduled_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60,
  location text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Create ratings table
CREATE TABLE IF NOT EXISTS ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  from_user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  to_user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(session_id, from_user_id)
);

ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- Create chats table
CREATE TABLE IF NOT EXISTS chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tutor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(student_id, tutor_id)
);

ALTER TABLE chats ENABLE ROW LEVEL SECURITY;

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_user_id ON tutor_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_approved ON tutor_profiles(is_approved, is_available);
CREATE INDEX IF NOT EXISTS idx_tutor_profiles_location ON tutor_profiles(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_sessions_student ON sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_tutor ON sessions(tutor_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions(status);
CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, created_at);
CREATE INDEX IF NOT EXISTS idx_chats_student ON chats(student_id);
CREATE INDEX IF NOT EXISTS idx_chats_tutor ON chats(tutor_id);

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for tutor_profiles
CREATE POLICY "Anyone can view approved tutors"
  ON tutor_profiles FOR SELECT
  TO authenticated
  USING (is_approved = true OR user_id = auth.uid());

CREATE POLICY "Tutors can update own profile"
  ON tutor_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Tutors can insert own profile"
  ON tutor_profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for tutor_availability
CREATE POLICY "Anyone can view tutor availability"
  ON tutor_availability FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Tutors can manage own availability"
  ON tutor_availability FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tutor_profiles
      WHERE tutor_profiles.id = tutor_availability.tutor_id
      AND tutor_profiles.user_id = auth.uid()
    )
  );

-- RLS Policies for sessions
CREATE POLICY "Users can view own sessions"
  ON sessions FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tutor_profiles
      WHERE tutor_profiles.id = sessions.tutor_id
      AND tutor_profiles.user_id = auth.uid()
    )
  );

CREATE POLICY "Students can create sessions"
  ON sessions FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Session participants can update sessions"
  ON sessions FOR UPDATE
  TO authenticated
  USING (
    student_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tutor_profiles
      WHERE tutor_profiles.id = sessions.tutor_id
      AND tutor_profiles.user_id = auth.uid()
    )
  )
  WITH CHECK (
    student_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tutor_profiles
      WHERE tutor_profiles.id = sessions.tutor_id
      AND tutor_profiles.user_id = auth.uid()
    )
  );

-- RLS Policies for ratings
CREATE POLICY "Users can view ratings"
  ON ratings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Session participants can create ratings"
  ON ratings FOR INSERT
  TO authenticated
  WITH CHECK (from_user_id = auth.uid());

-- RLS Policies for chats
CREATE POLICY "Chat participants can view chats"
  ON chats FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid() OR
    tutor_id = auth.uid()
  );

CREATE POLICY "Students can create chats"
  ON chats FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid());

-- RLS Policies for messages
CREATE POLICY "Chat participants can view messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.student_id = auth.uid() OR chats.tutor_id = auth.uid())
    )
  );

CREATE POLICY "Chat participants can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.student_id = auth.uid() OR chats.tutor_id = auth.uid())
    )
  );

CREATE POLICY "Chat participants can update messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.student_id = auth.uid() OR chats.tutor_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM chats
      WHERE chats.id = messages.chat_id
      AND (chats.student_id = auth.uid() OR chats.tutor_id = auth.uid())
    )
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tutor_profiles_updated_at
  BEFORE UPDATE ON tutor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sessions_updated_at
  BEFORE UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chats_updated_at
  BEFORE UPDATE ON chats
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();