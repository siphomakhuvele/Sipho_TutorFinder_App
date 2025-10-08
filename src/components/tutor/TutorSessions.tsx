import { useState, useEffect } from 'react';
import { supabase, Session, Profile } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Clock, MapPin, Monitor, CheckCircle, XCircle, User } from 'lucide-react';

type SessionWithStudent = Session & {
  profiles: Profile;
};

export default function TutorSessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionWithStudent[]>([]);
  const [tutorProfileId, setTutorProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');

  useEffect(() => {
    loadTutorProfile();
  }, []);

  useEffect(() => {
    if (tutorProfileId) {
      loadSessions();
    }
  }, [tutorProfileId]);

  const loadTutorProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('tutor_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setTutorProfileId(data.id);
    }
  };

  const loadSessions = async () => {
    if (!tutorProfileId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('sessions')
      .select('*, profiles!sessions_student_id_fkey(*)')
      .eq('tutor_id', tutorProfileId)
      .order('scheduled_at', { ascending: false });

    if (error) {
      console.error('Error loading sessions:', error);
    } else {
      setSessions(data as SessionWithStudent[]);
    }
    setLoading(false);
  };

  const updateSessionStatus = async (sessionId: string, status: 'accepted' | 'declined') => {
    const { error } = await supabase
      .from('sessions')
      .update({ status })
      .eq('id', sessionId);

    if (error) {
      console.error('Error updating session:', error);
      alert('Failed to update session');
    } else {
      loadSessions();
    }
  };

  const markAsCompleted = async (sessionId: string) => {
    const { error } = await supabase
      .from('sessions')
      .update({ status: 'completed' })
      .eq('id', sessionId);

    if (error) {
      console.error('Error updating session:', error);
      alert('Failed to mark as completed');
    } else {
      loadSessions();
    }
  };

  const filteredSessions = sessions.filter((session) => {
    if (filter === 'all') return true;
    return session.status === filter;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Session Requests</h2>
        <div className="flex gap-2">
          {['all', 'pending', 'accepted', 'completed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as typeof filter)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredSessions.map((session) => (
          <div key={session.id} className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  {session.subject}
                </h3>
                <div className="flex items-center gap-2 mt-2 text-gray-600">
                  <User className="w-4 h-4" />
                  <span>{session.profiles.full_name}</span>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                session.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                session.status === 'accepted' ? 'bg-green-100 text-green-700' :
                session.status === 'declined' ? 'bg-red-100 text-red-700' :
                session.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                'bg-gray-100 text-gray-700'
              }`}>
                {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="w-5 h-5" />
                <span>{new Date(session.scheduled_at).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="w-5 h-5" />
                <span>{new Date(session.scheduled_at).toLocaleTimeString()} ({session.duration_minutes} min)</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                {session.session_type === 'online' ? (
                  <>
                    <Monitor className="w-5 h-5" />
                    <span>Online Session</span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-5 h-5" />
                    <span>{session.location || 'In Person'}</span>
                  </>
                )}
              </div>
            </div>

            {session.notes && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-1">Student Notes:</p>
                <p className="text-sm text-gray-600">{session.notes}</p>
              </div>
            )}

            <div className="flex gap-2">
              {session.status === 'pending' && (
                <>
                  <button
                    onClick={() => updateSessionStatus(session.id, 'accepted')}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Accept
                  </button>
                  <button
                    onClick={() => updateSessionStatus(session.id, 'declined')}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Decline
                  </button>
                </>
              )}
              {session.status === 'accepted' && (
                <button
                  onClick={() => markAsCompleted(session.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Mark as Completed
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredSessions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No sessions found.</p>
        </div>
      )}
    </div>
  );
}
