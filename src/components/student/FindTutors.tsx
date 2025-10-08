import { useState, useEffect } from 'react';
import { supabase, TutorProfile, Profile } from '../../lib/supabase';
import { getCurrentLocation, calculateDistance } from '../../utils/location';
import { MapPin, Star, DollarSign, Clock, Search, MessageSquare, Calendar } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

type TutorWithProfile = TutorProfile & {
  profiles: Profile;
  distance?: number;
};

export default function FindTutors() {
  const { user } = useAuth();
  const [tutors, setTutors] = useState<TutorWithProfile[]>([]);
  const [filteredTutors, setFilteredTutors] = useState<TutorWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchSubject, setSearchSubject] = useState('');
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [selectedTutor, setSelectedTutor] = useState<TutorWithProfile | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  useEffect(() => {
    loadTutors();
    getUserLocation();
  }, []);

  useEffect(() => {
    filterTutors();
  }, [searchSubject, tutors]);

  const getUserLocation = async () => {
    try {
      const location = await getCurrentLocation();
      setUserLocation(location);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const loadTutors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('tutor_profiles')
      .select('*, profiles(*)')
      .eq('is_approved', true)
      .eq('is_available', true);

    if (error) {
      console.error('Error loading tutors:', error);
    } else {
      setTutors(data as TutorWithProfile[]);
    }
    setLoading(false);
  };

  const filterTutors = () => {
    let filtered = tutors;

    if (searchSubject) {
      filtered = filtered.filter((tutor) =>
        tutor.subjects.some((subject) =>
          subject.toLowerCase().includes(searchSubject.toLowerCase())
        )
      );
    }

    if (userLocation) {
      filtered = filtered.map((tutor) => ({
        ...tutor,
        distance: tutor.latitude && tutor.longitude
          ? calculateDistance(
              userLocation.latitude,
              userLocation.longitude,
              tutor.latitude,
              tutor.longitude
            )
          : undefined,
      }));

      filtered.sort((a, b) => {
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });
    }

    setFilteredTutors(filtered);
  };

  const openBookingModal = (tutor: TutorWithProfile) => {
    setSelectedTutor(tutor);
    setBookingModalOpen(true);
  };

  const createChat = async (tutorUserId: string) => {
    if (!user) return;

    const { data: existingChat } = await supabase
      .from('chats')
      .select('*')
      .eq('student_id', user.id)
      .eq('tutor_id', tutorUserId)
      .maybeSingle();

    if (existingChat) {
      alert('Chat already exists! Check your Messages tab.');
      return;
    }

    const { error } = await supabase
      .from('chats')
      .insert({
        student_id: user.id,
        tutor_id: tutorUserId,
      });

    if (error) {
      console.error('Error creating chat:', error);
      alert('Failed to create chat');
    } else {
      alert('Chat created! Check your Messages tab.');
    }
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
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Find Tutors</h2>
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by subject (e.g., Math, Physics)"
              value={searchSubject}
              onChange={(e) => setSearchSubject(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTutors.map((tutor) => (
          <div key={tutor.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900">{tutor.profiles.full_name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span className="text-sm text-gray-600">{tutor.rating.toFixed(1)} ({tutor.total_sessions} sessions)</span>
                  </div>
                </div>
              </div>

              {tutor.bio && (
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{tutor.bio}</p>
              )}

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>{tutor.experience_years} years experience</span>
                </div>
                {tutor.hourly_rate && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <DollarSign className="w-4 h-4" />
                    <span>${tutor.hourly_rate}/hour</span>
                  </div>
                )}
                {tutor.distance !== undefined && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>{tutor.distance} km away</span>
                  </div>
                )}
              </div>

              <div className="mb-4">
                <p className="text-xs font-medium text-gray-500 mb-2">Subjects:</p>
                <div className="flex flex-wrap gap-1">
                  {tutor.subjects.map((subject) => (
                    <span
                      key={subject}
                      className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full"
                    >
                      {subject}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => createChat(tutor.user_id)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200 transition flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Chat
                </button>
                <button
                  onClick={() => openBookingModal(tutor)}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  Book
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredTutors.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No tutors found. Try adjusting your search criteria.</p>
        </div>
      )}

      {bookingModalOpen && selectedTutor && (
        <BookingModal
          tutor={selectedTutor}
          onClose={() => setBookingModalOpen(false)}
          onSuccess={() => {
            setBookingModalOpen(false);
            alert('Booking request sent!');
          }}
        />
      )}
    </div>
  );
}

type BookingModalProps = {
  tutor: TutorWithProfile;
  onClose: () => void;
  onSuccess: () => void;
};

function BookingModal({ tutor, onClose, onSuccess }: BookingModalProps) {
  const { user } = useAuth();
  const [subject, setSubject] = useState(tutor.subjects[0] || '');
  const [sessionType, setSessionType] = useState<'online' | 'physical'>('online');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState(60);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    const { error } = await supabase.from('sessions').insert({
      student_id: user.id,
      tutor_id: tutor.id,
      subject,
      session_type: sessionType,
      scheduled_at: scheduledAt,
      duration_minutes: duration,
      location: sessionType === 'physical' ? location : null,
      notes,
      status: 'pending',
    });

    setLoading(false);

    if (error) {
      console.error('Error creating session:', error);
      alert('Failed to create booking');
    } else {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Book Session with {tutor.profiles.full_name}</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {tutor.subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Session Type</label>
            <div className="flex gap-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="online"
                  checked={sessionType === 'online'}
                  onChange={(e) => setSessionType(e.target.value as 'online' | 'physical')}
                  className="mr-2"
                />
                Online
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="physical"
                  checked={sessionType === 'physical'}
                  onChange={(e) => setSessionType(e.target.value as 'online' | 'physical')}
                  className="mr-2"
                />
                In Person
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              required
              min={30}
              step={15}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {sessionType === 'physical' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Meeting Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="Enter address or meeting place"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Any special requirements or topics to cover"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
