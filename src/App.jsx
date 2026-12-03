import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { BlotTrackProvider } from './context/BlotTrackContext';
import ProtectedLuponRoute from './components/ProtectedLuponRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ResidentHome from './pages/ResidentHome';
import FileComplaintStep1 from './pages/FileComplaintStep1';
import FileComplaintStep2 from './pages/FileComplaintStep2';
import FileComplaintStep3 from './pages/FileComplaintStep3';
import FileComplaintStep4 from './pages/FileComplaintStep4';
import FileComplaintStep5 from './pages/FileComplaintStep5';
import FileComplaintStep6 from './pages/FileComplaintStep6';
import FileComplaintSubmitted from './pages/FileComplaintSubmitted';
import TrackCase from './pages/TrackCase';
import TrackCaseResult from './pages/TrackCaseResult';
import LuponLogin from './pages/LuponLogin';
import LuponRegister from './pages/LuponRegister';
import LuponRegisterSubmitted from './pages/LuponRegisterSubmitted';
import LuponDashboard from './pages/LuponDashboard';
import LuponAllCases from './pages/LuponAllCases';
import LuponCaseView from './pages/LuponCaseView';
import LuponHearings from './pages/LuponHearings';
import LuponMembers from './pages/LuponMembers';
import LuponProfile from './pages/LuponProfile';
import LuponArchive from './pages/LuponArchive';
import LuponAbout from './pages/LuponAbout';
import PageLoader from './components/PageLoader';
import './App.css';

function AppShell({ language, setLanguage }) {
  const location = useLocation();

  const handleOpenReportModal = () => {
    console.log('Report problem clicked');
  };

  const isLuponWorkspace =
    location.pathname.startsWith('/lupon-dashboard') ||
    location.pathname.startsWith('/lupon-cases') ||
    location.pathname.startsWith('/lupon-hearings') ||
    location.pathname.startsWith('/lupon-members') ||
    location.pathname.startsWith('/lupon-settings');

  // Show Footer only on Resident Home
  const showFooter = location.pathname === '/';

  return (
    <div className="app-layout">
      {!isLuponWorkspace && (
        <Navbar language={language} onLanguageChange={setLanguage} />
      )}

      <Routes>
        <Route path="/" element={<ResidentHome language={language} />} />
        <Route
          path="/file-complaint"
          element={<FileComplaintStep1 language={language} />}
        />
        <Route
          path="/file-complaint/step-2"
          element={<FileComplaintStep2 language={language} />}
        />
        <Route
          path="/file-complaint/step-3"
          element={<FileComplaintStep3 language={language} />}
        />
        <Route
          path="/file-complaint/step-4"
          element={<FileComplaintStep4 language={language} />}
        />
        <Route
          path="/file-complaint/step-5"
          element={<FileComplaintStep5 language={language} />}
        />
        <Route
          path="/file-complaint/step-6"
          element={<FileComplaintStep6 language={language} />}
        />
        <Route
          path="/file-complaint/submitted"
          element={<FileComplaintSubmitted language={language} />}
        />
        <Route
          path="/track-case"
          element={<TrackCase language={language} />}
        />
        <Route
          path="/track-case/status"
          element={<TrackCaseResult language={language} />}
        />
        <Route
          path="/lupon-login"
          element={<LuponLogin language={language} />}
        />
        <Route
          path="/lupon-register"
          element={<LuponRegister language={language} />}
        />
        <Route
          path="/lupon-register/submitted"
          element={<LuponRegisterSubmitted language={language} />}
        />
        <Route
          path="/lupon-dashboard"
          element={
            <ProtectedLuponRoute>
              <LuponDashboard
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-cases"
          element={
            <ProtectedLuponRoute>
              <LuponAllCases
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-cases/:caseId"
          element={
            <ProtectedLuponRoute>
              <LuponCaseView
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-hearings"
          element={
            <ProtectedLuponRoute>
              <LuponHearings
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-members"
          element={
            <ProtectedLuponRoute>
              <LuponMembers
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-settings"
          element={
            <ProtectedLuponRoute>
              <LuponProfile
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-settings/profile"
          element={
            <ProtectedLuponRoute>
              <LuponProfile
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-settings/archive"
          element={
            <ProtectedLuponRoute>
              <LuponArchive
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
        <Route
          path="/lupon-settings/about"
          element={
            <ProtectedLuponRoute>
              <LuponAbout
                language={language}
                onLanguageChange={setLanguage}
              />
            </ProtectedLuponRoute>
          }
        />
      </Routes>

      {showFooter && (
        <Footer
          language={language}
          onOpenReportModal={handleOpenReportModal}
        />
      )}
    </div>
  );
}

function App() {
  const [language, setLanguage] = useState('bikol');
  const [isReloading, setIsReloading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReloading(false);
    }, 750);

    return () => clearTimeout(timer);
  }, []);

  return (
    <BlotTrackProvider>
      {isReloading ? (
        <PageLoader language={language} />
      ) : (
        <BrowserRouter>
          <AppShell language={language} setLanguage={setLanguage} />
        </BrowserRouter>
      )}
    </BlotTrackProvider>
  );
}

export default App;