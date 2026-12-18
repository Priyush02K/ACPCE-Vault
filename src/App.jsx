import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import Footer from './components/Footer';
import StudentDashboard from './components/StudentDashboard';
import FacultyDashboard from './components/FacultyDashboard';
import AdminDashboard from './components/AdminDashboard';
import CsesaDashboard from './components/CsesaDashboard';

const DEFAULT_ACADEMIC_YEARS = [
  'AY 2026-27',
  'AY 2025-26',
  'AY 2024-25',
  'AY 2023-24',
  'AY 2022-23',
];

const AY_STORAGE_KEY = 'deptdocs_academic_years';
const USER_STORAGE_KEY = 'deptdocs_current_user';
const HOME_VIEW_STORAGE_KEY = 'deptdocs_view_public_home';

function loadInitialAcademicYears() {
  try {
    const saved = localStorage.getItem(AY_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : DEFAULT_ACADEMIC_YEARS;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACADEMIC_YEARS;
  } catch {
    return DEFAULT_ACADEMIC_YEARS;
  }
}

function loadSavedUser() {
  try {
    const saved = sessionStorage.getItem(USER_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function loadSavedPublicHome() {
  try {
    return sessionStorage.getItem(HOME_VIEW_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function App() {
  const [academicYears, setAcademicYears] = useState(() => loadInitialAcademicYears());
  const [selectedYear, setSelectedYear] = useState('AY 2025-26');
  const [currentUser, setCurrentUser] = useState(() => loadSavedUser());
  const [viewPublicHome, setViewPublicHome] = useState(() => loadSavedPublicHome());

  const [authModal, setAuthModal] = useState({
    isOpen: false,
    role: 'STUDENT',
    mode: 'login',
  });

  useEffect(() => {
    try {
      if (currentUser) {
        sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        sessionStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      sessionStorage.setItem(HOME_VIEW_STORAGE_KEY, String(viewPublicHome));
    } catch {
      // Ignore storage errors
    }
  }, [viewPublicHome]);

  const handleAddAcademicYear = (newYearLabel) => {
    const clean = String(newYearLabel || '').trim();
    if (!clean) return;

    setAcademicYears((prev) => {
      const exists = prev.some((y) => y.toLowerCase() === clean.toLowerCase());
      const updated = exists ? prev : [clean, ...prev];
      try {
        localStorage.setItem(AY_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });

    setSelectedYear(clean);
  };

  const handleOpenAuth = (role, mode = 'login') => {
    setAuthModal({ isOpen: true, role, mode });
  };

  const handleLoginSuccess = (userObj) => {
    const normalizedRole = String(userObj?.role || 'STUDENT').toUpperCase();
    setCurrentUser({
      ...userObj,
      role: normalizedRole,
    });
    setViewPublicHome(false);
    setAuthModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setViewPublicHome(false);
    try {
      sessionStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem(HOME_VIEW_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const normalizedRole = currentUser ? String(currentUser.role || '').toUpperCase() : '';

  return (
    <div className="min-h-screen bg-[#F3EEE8] text-[#17645F] flex flex-col justify-between">
      <Navbar
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        viewPublicHome={viewPublicHome}
        onOpenDashboard={() => setViewPublicHome(false)}
      />

      {currentUser && normalizedRole === 'STUDENT' && !viewPublicHome ? (
        <StudentDashboard
          currentUser={currentUser}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          academicYears={academicYears}
          onBackHome={() => setViewPublicHome(true)}
        />
      ) : currentUser && normalizedRole === 'FACULTY' && !viewPublicHome ? (
        <FacultyDashboard
          currentUser={currentUser}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          academicYears={academicYears}
          onBackHome={() => setViewPublicHome(true)}
        />
      ) : currentUser && normalizedRole === 'ADMIN' && !viewPublicHome ? (
        <AdminDashboard
          currentUser={currentUser}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          academicYears={academicYears}
          onAddAcademicYear={handleAddAcademicYear}
          onBackHome={() => setViewPublicHome(true)}
        />
      ) : currentUser && normalizedRole === 'CSESA' && !viewPublicHome ? (
        <CsesaDashboard
          currentUser={currentUser}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          academicYears={academicYears}
          onBackHome={() => setViewPublicHome(true)}
        />
      ) : (
        <HomePage
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          academicYears={academicYears}
          onOpenAuth={handleOpenAuth}
          authModal={authModal}
          setAuthModal={setAuthModal}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      <Footer onOpenAuth={handleOpenAuth} />
    </div>
  );
}

export default App;