import { useState, useEffect } from 'react';
import { supabase, TutorProfile, Profile } from '../../lib/supabase';
import { CheckCircle, XCircle, DollarSign, Star } from 'lucide-react';

type TutorWithProfile = TutorProfile & {
  profiles: Profile;
};

export default function AdminTutors() {
  const [tutors, setTutors] = useState<TutorWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('pending');

  useEffect(() => {
    loadTutors();
  }, []);

  const loadTutors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('tutor_profiles')
      .select('*, profiles(*)')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading tutors:', error);
    } else {
      setTutors(data as TutorWithProfile[]);
    }
    setLoading(false);
  };

  const updateApprovalStatus = async (tutorId: string, isApproved: boolean) => {
    const { error } = await supabase
      .from('tutor_profiles')
      .update({ is_approved: isApproved })
      .eq('id', tutorId);

    if (error) {
      console.error('Error updating tutor:', error);
      alert('Failed to update tutor status');
    } else {
      loadTutors();
    }
  };

  const filteredTutors = tutors.filter((tutor) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return !tutor.is_approved;
    if (filter === 'approved') return tutor.is_approved;
    return true;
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
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Tutor Approvals</h2>
        <div className="flex gap-2">
          {['pending', 'approved', 'all'].map((f) => (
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
        {filteredTutors.map((tutor) => (
          <div key={tutor.id} className="bg-white rounded-xl shadow-md p-6">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{tutor.profiles.full_name}</h3>
                  {tutor.is_approved ? (
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                      Approved
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                      Pending
                    </span>
                  )}
                </div>
                <p className="text-gray-600 text-sm">{tutor.profiles.email}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="flex items-center gap-1 text-yellow-500">
                    <Star className="w-4 h-4 fill-yellow-500" />
                    <span className="text-sm font-medium">{tutor.rating.toFixed(1)}</span>
                  </div>
                  <p className="text-xs text-gray-500">{tutor.total_sessions} sessions</p>
                </div>
              </div>
            </div>

            {tutor.bio && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-1">Bio:</p>
                <p className="text-sm text-gray-600">{tutor.bio}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Experience</p>
                <p className="text-sm text-gray-900">{tutor.experience_years} years</p>
              </div>
              {tutor.hourly_rate && (
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">Hourly Rate</p>
                  <div className="flex items-center gap-1 text-sm text-gray-900">
                    <DollarSign className="w-4 h-4" />
                    <span>{tutor.hourly_rate}/hour</span>
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Status</p>
                <p className="text-sm text-gray-900">
                  {tutor.is_available ? 'Available' : 'Not Available'}
                </p>
              </div>
            </div>

            {tutor.qualifications && (
              <div className="mb-4">
                <p className="text-xs font-medium text-gray-500 mb-1">Qualifications:</p>
                <p className="text-sm text-gray-600">{tutor.qualifications}</p>
              </div>
            )}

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

            {!tutor.is_approved && (
              <div className="flex gap-2 pt-4 border-t">
                <button
                  onClick={() => updateApprovalStatus(tutor.id, true)}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve Tutor
                </button>
                <button
                  onClick={() => updateApprovalStatus(tutor.id, false)}
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700 transition flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredTutors.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No tutors found.</p>
        </div>
      )}
    </div>
  );
}
