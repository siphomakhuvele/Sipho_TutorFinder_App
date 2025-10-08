import { useState, useEffect } from 'react';
import { supabase, TutorProfile } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getCurrentLocation } from '../../utils/location';
import { MapPin, DollarSign, BookOpen, Clock, Save } from 'lucide-react';

const COMMON_SUBJECTS = [
  'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English',
  'History', 'Geography', 'Computer Science', 'Economics', 'Spanish',
  'French', 'Music', 'Art', 'Physical Education'
];

export default function TutorProfileComponent() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<TutorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    bio: '',
    hourly_rate: '',
    qualifications: '',
    experience_years: '',
    is_available: false,
  });
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [customSubject, setCustomSubject] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('tutor_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error loading profile:', error);
    } else if (data) {
      setProfile(data);
      setFormData({
        bio: data.bio || '',
        hourly_rate: data.hourly_rate?.toString() || '',
        qualifications: data.qualifications || '',
        experience_years: data.experience_years?.toString() || '',
        is_available: data.is_available,
      });
      setSelectedSubjects(data.subjects || []);
    }
    setLoading(false);
  };

  const updateLocation = async () => {
    try {
      const location = await getCurrentLocation();

      const { error } = await supabase
        .from('tutor_profiles')
        .update({
          latitude: location.latitude,
          longitude: location.longitude,
          location_updated_at: new Date().toISOString(),
        })
        .eq('user_id', user!.id);

      if (error) throw error;

      alert('Location updated successfully!');
      loadProfile();
    } catch (error) {
      console.error('Error updating location:', error);
      alert('Failed to update location. Please enable location permissions.');
    }
  };

  const handleSubjectToggle = (subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : [...prev, subject]
    );
  };

  const addCustomSubject = () => {
    if (customSubject && !selectedSubjects.includes(customSubject)) {
      setSelectedSubjects([...selectedSubjects, customSubject]);
      setCustomSubject('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    const { error } = await supabase
      .from('tutor_profiles')
      .update({
        bio: formData.bio,
        hourly_rate: formData.hourly_rate ? parseFloat(formData.hourly_rate) : null,
        qualifications: formData.qualifications,
        experience_years: formData.experience_years ? parseInt(formData.experience_years) : 0,
        is_available: formData.is_available,
        subjects: selectedSubjects,
      })
      .eq('user_id', user.id);

    setSaving(false);

    if (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile');
    } else {
      alert('Profile updated successfully!');
      loadProfile();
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">My Tutor Profile</h2>
        {profile && !profile.is_approved && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
            Your profile is pending admin approval. You won't be visible to students until approved.
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 space-y-6">
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
            <BookOpen className="w-4 h-4" />
            Bio
          </label>
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            rows={4}
            placeholder="Tell students about yourself, your teaching style, and experience..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
              <DollarSign className="w-4 h-4" />
              Hourly Rate
            </label>
            <input
              type="number"
              value={formData.hourly_rate}
              onChange={(e) => setFormData({ ...formData, hourly_rate: e.target.value })}
              placeholder="25.00"
              step="0.01"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
              <Clock className="w-4 h-4" />
              Years of Experience
            </label>
            <input
              type="number"
              value={formData.experience_years}
              onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
              placeholder="3"
              min="0"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Qualifications
          </label>
          <textarea
            value={formData.qualifications}
            onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
            rows={3}
            placeholder="Bachelor's in Mathematics, Teaching Certificate, etc."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Subjects I Teach
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
            {COMMON_SUBJECTS.map((subject) => (
              <button
                key={subject}
                type="button"
                onClick={() => handleSubjectToggle(subject)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                  selectedSubjects.includes(subject)
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {subject}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="Add custom subject"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              type="button"
              onClick={addCustomSubject}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Add
            </button>
          </div>

          {selectedSubjects.filter((s) => !COMMON_SUBJECTS.includes(s)).length > 0 && (
            <div className="mt-3">
              <p className="text-sm text-gray-600 mb-2">Custom subjects:</p>
              <div className="flex flex-wrap gap-2">
                {selectedSubjects
                  .filter((s) => !COMMON_SUBJECTS.includes(s))
                  .map((subject) => (
                    <span
                      key={subject}
                      className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm flex items-center gap-2"
                    >
                      {subject}
                      <button
                        type="button"
                        onClick={() => setSelectedSubjects(selectedSubjects.filter((s) => s !== subject))}
                        className="text-green-700 hover:text-green-900"
                      >
                        ×
                      </button>
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t pt-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.is_available}
              onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
              className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <div>
              <span className="text-sm font-medium text-gray-900">I am currently available for sessions</span>
              <p className="text-xs text-gray-500">Students can only see you when you're available</p>
            </div>
          </label>
        </div>

        <div className="border-t pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <MapPin className="w-4 h-4" />
                Location
              </label>
              <p className="text-xs text-gray-500 mt-1">
                {profile?.latitude && profile?.longitude
                  ? `Last updated: ${new Date(profile.location_updated_at || '').toLocaleString()}`
                  : 'Location not set'}
              </p>
            </div>
            <button
              type="button"
              onClick={updateLocation}
              className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition"
            >
              Update Location
            </button>
          </div>
          <p className="text-xs text-gray-500">
            Students will see how far you are from them. Make sure to enable location permissions in your browser.
          </p>
        </div>

        <div className="flex justify-end pt-6">
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
