import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserType = 'student' | 'tutor' | 'admin';

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  user_type: UserType;
  created_at: string;
  updated_at: string;
};

export type TutorProfile = {
  id: string;
  user_id: string;
  bio?: string;
  hourly_rate?: number;
  subjects: string[];
  qualifications?: string;
  experience_years: number;
  is_available: boolean;
  is_approved: boolean;
  rating: number;
  total_sessions: number;
  latitude?: number;
  longitude?: number;
  location_updated_at?: string;
  created_at: string;
  updated_at: string;
};

export type Session = {
  id: string;
  student_id: string;
  tutor_id: string;
  subject: string;
  session_type: 'online' | 'physical';
  status: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
  scheduled_at: string;
  duration_minutes: number;
  location?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
};

export type Chat = {
  id: string;
  student_id: string;
  tutor_id: string;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  chat_id: string;
  sender_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
};
