import { useState, useEffect } from 'react';
import { supabase, Session, TutorProfile, Profile } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Clock, MapPin, Monitor, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

type SessionWithDetails = Session & {
  tutor_profiles: TutorProfile & {
    profiles: Profile;
  };
};

export default function MySessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('sessions')
      .select('*, tutor_profiles(*, profiles(*))')
      .eq('student_id', user.id)
      .order('scheduled_at', { ascending: false });

    if (error) {
      console.error('Error loading sessions:', error);
    } else {
      setSessions(data as SessionWithDetails[]);
    }
    setLoading(false);
  };

  const cancelSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to cancel this session?')) return;

    const { error } = await supabase
      .from('sessions')
      .update({ status: 'cancelled' })
      .eq('id', sessionId);

    if (error) {
      console.error('Error canceling session:', error);
      alert('Failed to cancel session');
    } else {
      loadSessions();
    }
  };

  const filteredSessions = sessions.filter((session) => {
    if (filter === 'all') return true;
    return session.status === filter;
  });

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: AlertCircle },
      accepted: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle },
      declined: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle },
      completed: { bg: 'bg-blue-100', text: 'text-blue-700', icon: CheckCircle },
      cancelled: { bg: 'bg-gray-100', text: 'text-gray-700', icon: XCircle },
    };

    const badge = badges[status as keyof typeof badges] || badges.pending;
    const Icon = badge.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${badge.bg} ${badge.text}`}>
        <Icon className="w-4 h-4" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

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
        <h2 className="text-2xl font-bold text-gray-900 mb-4">My Sessions</h2>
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
                  {session.subject} with {session.tutor_profiles.profiles.full_name}
                </h3>
                <div className="mt-2">{getStatusBadge(session.status)}</div>
              </div>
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
                <p className="text-sm text-gray-600">{session.notes}</p>
              </div>
            )}

            {session.status === 'pending' && (
              <button
                onClick={() => cancelSession(session.id)}
                className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-100 transition"
              >
                Cancel Session
              </button>
            )}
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
