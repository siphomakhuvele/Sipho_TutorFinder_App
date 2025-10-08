import { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Users, BookOpen, Calendar, MessageSquare } from 'lucide-react';

type LayoutProps = {
  children: ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
};

export default function Layout({ children, activeTab, onTabChange }: LayoutProps) {
  const { profile, signOut } = useAuth();

  const getTabs = () => {
    if (profile?.user_type === 'student') {
      return [
        { id: 'find', label: 'Find Tutors', icon: Users },
        { id: 'sessions', label: 'My Sessions', icon: Calendar },
        { id: 'chats', label: 'Messages', icon: MessageSquare },
      ];
    } else if (profile?.user_type === 'tutor') {
      return [
        { id: 'profile', label: 'My Profile', icon: Users },
        { id: 'sessions', label: 'Sessions', icon: Calendar },
        { id: 'chats', label: 'Messages', icon: MessageSquare },
      ];
    } else if (profile?.user_type === 'admin') {
      return [
        { id: 'users', label: 'Users', icon: Users },
        { id: 'tutors', label: 'Tutor Approvals', icon: BookOpen },
        { id: 'sessions', label: 'All Sessions', icon: Calendar },
      ];
    }
    return [];
  };

  const tabs = getTabs();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <BookOpen className="w-8 h-8 text-blue-600 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">TutorFinder</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{profile?.full_name}</p>
                <p className="text-xs text-gray-500 capitalize">{profile?.user_type}</p>
              </div>
              <button
                onClick={signOut}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-6 py-3 font-medium transition border-b-2 ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="inline-block w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
