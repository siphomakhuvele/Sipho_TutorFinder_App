import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthForm from './components/AuthForm';
import Layout from './components/Layout';
import FindTutors from './components/student/FindTutors';
import MySessions from './components/student/MySessions';
import TutorProfile from './components/tutor/TutorProfile';
import TutorSessions from './components/tutor/TutorSessions';
import AdminUsers from './components/admin/AdminUsers';
import AdminTutors from './components/admin/AdminTutors';
import AdminSessions from './components/admin/AdminSessions';
import Chat from './components/Chat';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user || !profile) {
    return <AuthForm />;
  }

  const getDefaultTab = () => {
    if (profile.user_type === 'student') return 'find';
    if (profile.user_type === 'tutor') return 'profile';
    if (profile.user_type === 'admin') return 'users';
    return '';
  };

  const currentTab = activeTab || getDefaultTab();

  const renderContent = () => {
    if (profile.user_type === 'student') {
      switch (currentTab) {
        case 'find':
          return <FindTutors />;
        case 'sessions':
          return <MySessions />;
        case 'chats':
          return <Chat />;
        default:
          return <FindTutors />;
      }
    } else if (profile.user_type === 'tutor') {
      switch (currentTab) {
        case 'profile':
          return <TutorProfile />;
        case 'sessions':
          return <TutorSessions />;
        case 'chats':
          return <Chat />;
        default:
          return <TutorProfile />;
      }
    } else if (profile.user_type === 'admin') {
      switch (currentTab) {
        case 'users':
          return <AdminUsers />;
        case 'tutors':
          return <AdminTutors />;
        case 'sessions':
          return <AdminSessions />;
        default:
          return <AdminUsers />;
      }
    }
    return null;
  };

  return (
    <Layout activeTab={currentTab} onTabChange={setActiveTab}>
      {renderContent()}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
