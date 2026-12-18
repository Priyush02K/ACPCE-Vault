import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  FileSpreadsheet,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  Calendar,
  Search,
  Download,
  Printer,
  ArrowLeft,
  Eye,
  ExternalLink,
  X,
  Loader2,
  BarChart3,
  FolderOpen,
  FileText,
  Filter,
  UserPlus,
  CalendarPlus,
} from 'lucide-react';
import {
  fetchAllUsersFromSheet,
  updateUserRoleInSheet,
  createFacultyAccountInSheet,
} from './services/sheetApi';
import {
  fetchAllStudentDocuments,
  verifyStudentDocument,
} from './services/studentSheetApi';
import { fetchAllFacultyDocuments } from './services/facultySheetApi';

const MASTER_SHEET_LINKS = {
  studentSheetUrl: 'https://docs.google.com/spreadsheets/d/1dl2AA10S2o2ODbPc9rBBf0xIX2R7p4nN30hVrP5Hy1Y/edit?usp=sharing',
  facultySheetUrl: 'https://docs.google.com/spreadsheets/d/1O3dpSFky90ip59beiX04p_qY0idMvrWjVegW6jBUi2U/edit?usp=sharing',
  usersSheetUrl: 'https://docs.google.com/spreadsheets/d/1sCisMiLzcpY_-Bu5GZ65BdLoL9ZAr52nlNDdg4Vn6qs/edit?usp=sharing',
  driveVaultUrl: 'https://drive.google.com/drive/folders/1xXQF_RTd68ftKCD3nF_sIUFhjsI8wTBT?usp=sharing',
};

const DEFAULT_YEARS = [
  'AY 2026-27',
  'AY 2025-26',
  'AY 2024-25',
  'AY 2023-24',
  'AY 2022-23',
];

const normalizeAcademicYear = (val) =>
  String(val || '')
    .replace(/[–—]/g, '-')
    .replace(/^ay\s*/i, '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();

const matchesSelectedYear = (doc, selectedYear) => {
  if (!selectedYear || selectedYear === 'ALL') return true;
  const target = normalizeAcademicYear(selectedYear);
  const docYear = normalizeAcademicYear(doc.academicYear);
  if (docYear && docYear === target) return true;
  const folderPrefix = normalizeAcademicYear(String(doc.folderPath || '').split('/')[0]);
  return Boolean(folderPrefix && folderPrefix === target);
};

const AdminDashboard = ({
  currentUser,
  selectedYear,
  setSelectedYear,
  academicYears = DEFAULT_YEARS,
  onAddAcademicYear,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'STUDENTS' | 'FACULTY' | 'USERS' | 'SETUP'
  const [searchQuery, setSearchQuery] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL');
  const [studentCategoryFilter, setStudentCategoryFilter] = useState('ALL');
  const [facultyCategoryFilter, setFacultyCategoryFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [overviewDomain, setOverviewDomain] = useState('ALL');
  const [toastMessage, setToastMessage] = useState('');

  // Aggregated Department Data States
  const [usersList, setUsersList] = useState([]);
  const [studentDocs, setStudentDocs] = useState([]);
  const [facultyDocs, setFacultyDocs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingEmail, setUpdatingEmail] = useState('');

  // Create Academic Year Form State
  const [newYearInput, setNewYearInput] = useState('');
  const [yearError, setYearError] = useState('');

  // Create Faculty Credentials Form State
  const [facultyForm, setFacultyForm] = useState({
    name: '',
    email: '',
    identifier: '',
    semesterOrDesig: 'Assistant Professor',
    password: '',
  });
  const [isCreatingFaculty, setIsCreatingFaculty] = useState(false);
  const [facultyFormStatus, setFacultyFormStatus] = useState({ type: '', message: '' });

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadDepartmentData = async () => {
    setIsLoading(true);
    const [usersRes, stuRes, facRes] = await Promise.all([
      fetchAllUsersFromSheet(),
      fetchAllStudentDocuments(),
      fetchAllFacultyDocuments(),
    ]);

    if (usersRes.status === 'success' && Array.isArray(usersRes.users)) {
      setUsersList(usersRes.users);
    }
    if (stuRes.status === 'success' && Array.isArray(stuRes.records)) {
      setStudentDocs(stuRes.records);
    }
    if (facRes.status === 'success' && Array.isArray(facRes.records)) {
      setFacultyDocs(facRes.records);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadDepartmentData();
  }, []);

  // Create New Academic Year Handler
  const handleCreateAcademicYear = (e) => {
    e.preventDefault();
    setYearError('');
    const raw = newYearInput.trim();
    if (!raw) {
      setYearError('Enter an academic year such as AY 2027-28.');
      return;
    }

    const formatted = /^ay\s*/i.test(raw)
      ? raw.replace(/^ay\s*/i, 'AY ')
      : `AY ${raw}`;

    if (onAddAcademicYear) {
      onAddAcademicYear(formatted);
    } else if (setSelectedYear) {
      setSelectedYear(formatted);
    }

    setNewYearInput('');
    showToast(`Added and selected ${formatted} across dashboards.`);
  };

  // Create Faculty Credentials Handler
  const handleCreateFaculty = async (e) => {
    e.preventDefault();
    setFacultyFormStatus({ type: '', message: '' });

    const payload = {
      name: facultyForm.name.trim(),
      email: facultyForm.email.trim().toLowerCase(),
      identifier: facultyForm.identifier.trim(),
      semesterOrDesig: facultyForm.semesterOrDesig.trim() || 'Assistant Professor',
      password: facultyForm.password,
      role: 'FACULTY',
    };

    if (!payload.name || !payload.email || !payload.identifier || !payload.password) {
      setFacultyFormStatus({
        type: 'error',
        message: 'Fill in faculty name, email, ID, and password.',
      });
      return;
    }

    if (payload.password.length < 8) {
      setFacultyFormStatus({
        type: 'error',
        message: 'Password must contain at least 8 characters.',
      });
      return;
    }

    setIsCreatingFaculty(true);
    const res = await createFacultyAccountInSheet(payload);
    setIsCreatingFaculty(false);

    if (res.status === 'success') {
      setFacultyFormStatus({
        type: 'success',
        message: res.message || `Faculty account created for ${payload.email}.`,
      });
      setFacultyForm({
        name: '',
        email: '',
        identifier: '',
        semesterOrDesig: 'Assistant Professor',
        password: '',
      });
      setUsersList((prev) => [
        {
          role: 'FACULTY',
          name: payload.name,
          email: payload.email,
          identifier: payload.identifier,
          semesterOrDesig: payload.semesterOrDesig,
        },
        ...prev,
      ]);
      showToast(`Provisioned faculty login for ${payload.email}`);
    } else {
      setFacultyFormStatus({
        type: 'error',
        message: res.message || 'Could not create faculty account.',
      });
    }
  };

  // Year-filtered datasets
  const yearStudentDocs = studentDocs.filter((d) =>
    matchesSelectedYear(d, selectedYear)
  );
  const yearFacultyDocs = facultyDocs.filter((d) =>
    matchesSelectedYear(d, selectedYear)
  );

  const approvedStudentCount = yearStudentDocs.filter((d) => d.status === 'Approved').length;
  const pendingStudentCount = yearStudentDocs.filter((d) => d.status === 'Pending').length;
  const facultyCount = usersList.filter((u) => u.role === 'FACULTY').length;
  const studentUserCount = usersList.filter((u) => u.role === 'STUDENT').length;

  const uniqueStudentCategories = [
    'ALL',
    ...new Set(yearStudentDocs.map((d) => d.category).filter(Boolean)),
  ];

  const uniqueFacultyCategories = [
    'ALL',
    ...new Set(yearFacultyDocs.map((d) => d.category).filter(Boolean)),
  ];

  const studentCategoryMap = yearStudentDocs.reduce((acc, doc) => {
    const key = doc.category || 'Uncategorized';
    if (!acc[key]) {
      acc[key] = { source: 'Student', category: key, total: 0, approved: 0, pending: 0 };
    }
    acc[key].total += 1;
    if (doc.status === 'Approved') acc[key].approved += 1;
    if (doc.status === 'Pending') acc[key].pending += 1;
    return acc;
  }, {});

  const facultyCategoryMap = yearFacultyDocs.reduce((acc, doc) => {
    const key = doc.category || 'Uncategorized';
    if (!acc[key]) {
      acc[key] = { source: 'Faculty', category: key, total: 0, approved: 0, pending: 0 };
    }
    acc[key].total += 1;
    acc[key].approved += 1;
    return acc;
  }, {});

  const combinedOverviewRows = [
    ...Object.values(studentCategoryMap),
    ...Object.values(facultyCategoryMap),
  ].filter((row) => {
    const matchesDomain =
      overviewDomain === 'ALL' || row.source.toUpperCase() === overviewDomain;
    const matchesSearch = row.category
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchesDomain && matchesSearch;
  });

  const handleRoleChange = async (email, newRole) => {
    setUpdatingEmail(email);
    const res = await updateUserRoleInSheet(email, newRole);
    if (res.status === 'success') {
      setUsersList(
        usersList.map((u) => (u.email === email ? { ...u, role: newRole } : u))
      );
      showToast(`Updated ${email} role to ${newRole}.`);
    } else {
      showToast(res.message || 'Failed to update user role.');
    }
    setUpdatingEmail('');
  };

  const handleAdminApproveStudentDoc = async (doc) => {
    const remark = `Approved via HOD / Admin Audit Desk (${currentUser?.name || 'Admin'}).`;
    const res = await verifyStudentDocument(doc.id, 'Approved', remark);
    if (res.status === 'success') {
      setStudentDocs(
        studentDocs.map((item) =>
          item.id === doc.id ? { ...item, status: 'Approved', remarks: remark } : item
        )
      );
      showToast(`Approved "${doc.title}"`);
    } else {
      showToast(res.message || 'Approval update failed.');
    }
  };

  const handleExportCSV = ({
    sourceFilter = 'ALL',
    categoryFilter = 'ALL',
    statusFilter = 'ALL',
  } = {}) => {
    const headers = [
      'Source',
      'Record ID',
      'Academic Year',
      'Semester',
      'Category',
      'Owner Name',
      'PRN / Faculty ID',
      'Title',
      'Details / Organization',
      'Outcome',
      'Status',
      'Drive Folder Path',
      'Drive File URL',
    ];

    const includeStudents = sourceFilter === 'ALL' || sourceFilter === 'Student';
    const includeFaculty = sourceFilter === 'ALL' || sourceFilter === 'Faculty';

    const studentRows = includeStudents
      ? yearStudentDocs
          .filter((d) => categoryFilter === 'ALL' || d.category === categoryFilter)
          .filter((d) => statusFilter === 'ALL' || d.status === statusFilter)
          .map((d) => [
            'Student',
            d.id,
            d.academicYear,
            d.semester || '',
            d.category,
            d.studentName,
            d.studentPrn,
            d.title,
            d.organization,
            d.achievementType || '',
            d.status,
            d.folderPath,
            d.fileUrl,
          ])
      : [];

    const facultyRows = includeFaculty
      ? yearFacultyDocs
          .filter((d) => categoryFilter === 'ALL' || d.category === categoryFilter)
          .map((d) => [
            'Faculty',
            d.id,
            d.academicYear,
            d.semester || '',
            d.category,
            d.facultyName,
            d.facultyId,
            d.title,
            d.details,
            '',
            'Archived',
            d.folderPath,
            d.fileUrl,
          ])
      : [];

    const allRows = [headers, ...studentRows, ...facultyRows]
      .map((row) =>
        row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const safeCat =
      categoryFilter === 'ALL'
        ? sourceFilter
        : categoryFilter.replace(/[^a-zA-Z0-9]+/g, '_');

    const blob = new Blob([allRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ACPCE_CSE_${safeCat}_${selectedYear.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded CSV sheet for ${selectedYear}.`);
  };

  const handleExportPDFReport = ({
    sourceFilter = 'ALL',
    categoryFilter = 'ALL',
    statusFilter = 'ALL',
  } = {}) => {
    const includeStudents = sourceFilter === 'ALL' || sourceFilter === 'Student';
    const includeFaculty = sourceFilter === 'ALL' || sourceFilter === 'Faculty';

    const sDocs = includeStudents
      ? yearStudentDocs
          .filter((d) => categoryFilter === 'ALL' || d.category === categoryFilter)
          .filter((d) => statusFilter === 'ALL' || d.status === statusFilter)
      : [];
    const fDocs = includeFaculty
      ? yearFacultyDocs.filter((d) => categoryFilter === 'ALL' || d.category === categoryFilter)
      : [];

    const reportTitle =
      categoryFilter === 'ALL'
        ? `${sourceFilter === 'ALL' ? 'Department NAAC / NBA' : sourceFilter} Audit Report (${selectedYear})`
        : `${sourceFilter} Audit Report: ${categoryFilter} (${selectedYear})`;

    const rowsHtml = [
      ...sDocs.map(
        (d, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${d.academicYear}</td>
          <td>${d.category}</td>
          <td>${d.studentName} (${d.studentPrn})</td>
          <td>${d.title}${d.organization ? ` — ${d.organization}` : ''}</td>
          <td>${d.status}</td>
          <td>${d.fileUrl ? `<a href="${d.fileUrl}">Drive Proof</a>` : '-'}</td>
        </tr>`
      ),
      ...fDocs.map(
        (d, idx) => `
        <tr>
          <td>${sDocs.length + idx + 1}</td>
          <td>${d.academicYear}</td>
          <td>${d.category}</td>
          <td>${d.facultyName} (${d.facultyId})</td>
          <td>${d.title}</td>
          <td>Archived</td>
          <td>${d.fileUrl ? `<a href="${d.fileUrl}">Drive File</a>` : d.externalLink ? `<a href="${d.externalLink}">Sheet Link</a>` : '-'}</td>
        </tr>`
      ),
    ].join('');

    const printWindow = window.open('', '_blank', 'width=1050,height=780');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${reportTitle}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #17645F; }
            h1 { font-size: 18px; margin-bottom: 4px; }
            p { font-size: 12px; color: #555; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 11px; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background: #17645F; color: #fff; }
            tr:nth-child(even) { background: #f8f8f8; }
          </style>
        </head>
        <body>
          <h1>A. C. Patil College of Engineering — CSE (IoT, CS & BCT)</h1>
          <p>${reportTitle} • Total Records: ${sDocs.length + fDocs.length}</p>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Academic Year</th>
                <th>Category</th>
                <th>Name & ID</th>
                <th>Document / Title</th>
                <th>Status</th>
                <th>Proof Link</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="7">No records found.</td></tr>'}</tbody>
          </table>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getEmbedPreviewUrl = (url) => {
    if (!url) return '';
    if (url.includes('drive.google.com') && url.includes('/view')) {
      return url.replace('/view', '/preview');
    }
    return url;
  };

  const filteredStudentDocs = yearStudentDocs.filter((doc) => {
    const matchesStatus =
      studentStatusFilter === 'ALL' || doc.status === studentStatusFilter;
    const matchesCat =
      studentCategoryFilter === 'ALL' || doc.category === studentCategoryFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (doc.title || '').toLowerCase().includes(q) ||
      (doc.studentName || '').toLowerCase().includes(q) ||
      (doc.studentPrn || '').toLowerCase().includes(q) ||
      (doc.category || '').toLowerCase().includes(q) ||
      (doc.organization || '').toLowerCase().includes(q);
    return matchesStatus && matchesCat && matchesSearch;
  });

  const filteredFacultyDocs = yearFacultyDocs.filter((doc) => {
    const matchesCat =
      facultyCategoryFilter === 'ALL' || doc.category === facultyCategoryFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (doc.title || '').toLowerCase().includes(q) ||
      (doc.facultyName || '').toLowerCase().includes(q) ||
      (doc.facultyId || '').toLowerCase().includes(q) ||
      (doc.category || '').toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const filteredUsers = usersList.filter((u) => {
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.identifier || '').toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6 lg:px-8 w-full relative">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-[#17645F] px-4 py-3 text-xs font-extrabold text-[#F3EEE8] shadow-xl border border-white/15">
          <CheckCircle2 className="h-4 w-4 text-[#FF6848] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP HOD / ADMIN COMMAND BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#17645F] to-[#0F4743] p-6 sm:p-8 text-[#F3EEE8] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FF6848] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                <ShieldCheck className="h-3.5 w-3.5" /> HOD & Super Admin Control Center
              </span>
              <button
                onClick={onBackHome}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/10 px-3 py-1 text-xs font-bold text-[#F3EEE8] hover:bg-[#FAF7F2]/20 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Public Home
              </button>
              <button
                onClick={() => handleExportCSV({ sourceFilter: 'ALL', categoryFilter: 'ALL' })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] px-3.5 py-1 text-xs font-extrabold text-[#17645F] hover:bg-[#FFF0EC] hover:text-[#FF6848] transition-colors shadow-sm cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#FF6848]" /> Download Full CSV
              </button>
              <button
                onClick={() => handleExportPDFReport({ sourceFilter: 'ALL', categoryFilter: 'ALL' })}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/15 px-3 py-1 text-xs font-bold text-[#F3EEE8] hover:bg-[#FAF7F2]/25 transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Export Full PDF
              </button>
            </div>

            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
              Department Documentation Governance
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#F3EEE8]/80">
              A. C. Patil College of Engineering • CSE (IoT, Cyber Security & Blockchain Technology)
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#FF6848]" />
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-xl bg-[#FAF7F2] px-3.5 py-2 text-xs font-extrabold text-[#17645F] cursor-pointer shadow-sm"
              >
                <option value="ALL">All Academic Years</option>
                {academicYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-2xl bg-[#FAF7F2]/10 px-3.5 py-2.5 border border-[#FAF7F2]/15">
                <p className="text-xl font-black text-white">{usersList.length}</p>
                <p className="text-[10px] font-bold text-[#F3EEE8]/75">Total Users</p>
              </div>
              <div className="rounded-2xl bg-[#E6F0EF] px-3.5 py-2.5 text-[#17645F]">
                <p className="text-xl font-black">{approvedStudentCount}</p>
                <p className="text-[10px] font-bold">Verified Student</p>
              </div>
              <div className="rounded-2xl bg-[#FFF0EC] px-3.5 py-2.5 text-[#FF6848]">
                <p className="text-xl font-black">{pendingStudentCount}</p>
                <p className="text-[10px] font-bold">Pending Review</p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2]/10 px-3.5 py-2.5 border border-[#FAF7F2]/15">
                <p className="text-xl font-black text-amber-300">{yearFacultyDocs.length}</p>
                <p className="text-[10px] font-bold text-[#F3EEE8]/75">Faculty Files</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
          <button
            onClick={() => {
              setActiveTab('OVERVIEW');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'OVERVIEW'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>NAAC / NBA Sheets & Export Overview</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('STUDENTS');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'STUDENTS'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            <span>All Student Records ({yearStudentDocs.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('FACULTY');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'FACULTY'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            <span>Faculty Portfolio Archive ({yearFacultyDocs.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('SETUP');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'SETUP'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Create AY & Faculty Credentials</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('USERS');
              setSearchQuery('');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'USERS'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>User & Role Directory ({usersList.length})</span>
          </button>
        </div>
      </section>

      {isLoading ? (
        <div className="mt-8 rounded-3xl bg-[#FAF7F2] p-14 text-center border border-[#17645F]/15">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#17645F]" />
          <p className="mt-3 text-sm font-extrabold text-[#17645F]">
            Syncing Users, StudentDashboard & FacultyDashboard Google Sheets...
          </p>
        </div>
      ) : (
        <>
          {/* =============================================================== */}
          {/* TAB 1: MASTER SHEET LINKS + COMPACT CATEGORY EXPORT MATRIX       */}
          {/* =============================================================== */}
          {activeTab === 'OVERVIEW' && (
            <section className="mt-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#FAF7F2] p-5 border border-[#17645F]/15 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="rounded-md bg-[#E6F0EF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17645F]">
                      LIVE GOOGLE SHEET
                    </span>
                    <h4 className="mt-2 text-sm font-black text-[#17645F]">
                      StudentDashboard Sheet
                    </h4>
                    <p className="mt-1 text-xs text-[#17645F]/70">
                      {yearStudentDocs.length} records ({approvedStudentCount} approved)
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={MASTER_SHEET_LINKS.studentSheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#124E4A]"
                    >
                      <ExternalLink className="h-3 w-3" /> Open Sheet
                    </a>
                    <button
                      onClick={() => handleExportCSV({ sourceFilter: 'Student' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F3EEE8] px-2.5 py-1.5 text-[11px] font-bold text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
                    >
                      <Download className="h-3 w-3" /> CSV
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF7F2] p-5 border border-[#17645F]/15 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848]">
                      LIVE GOOGLE SHEET
                    </span>
                    <h4 className="mt-2 text-sm font-black text-[#17645F]">
                      FacultyDashboard Sheet
                    </h4>
                    <p className="mt-1 text-xs text-[#17645F]/70">
                      {yearFacultyDocs.length} records across 19 categories
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={MASTER_SHEET_LINKS.facultySheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#124E4A]"
                    >
                      <ExternalLink className="h-3 w-3" /> Open Sheet
                    </a>
                    <button
                      onClick={() => handleExportCSV({ sourceFilter: 'Faculty' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F3EEE8] px-2.5 py-1.5 text-[11px] font-bold text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
                    >
                      <Download className="h-3 w-3" /> CSV
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF7F2] p-5 border border-[#17645F]/15 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="rounded-md bg-[#E6F0EF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17645F]">
                      GOOGLE DRIVE VAULT
                    </span>
                    <h4 className="mt-2 text-sm font-black text-[#17645F]">
                      DeptDocs_Central_Vault
                    </h4>
                    <p className="mt-1 text-xs text-[#17645F]/70">
                      Year-wise folders ({selectedYear}) & PDF proofs
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={MASTER_SHEET_LINKS.driveVaultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FF6848] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#E85535]"
                    >
                      <FolderOpen className="h-3 w-3" /> Open Drive Vault
                    </a>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF7F2] p-5 border border-[#17645F]/15 shadow-xs flex flex-col justify-between">
                  <div>
                    <span className="rounded-md bg-[#E6F0EF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17645F]">
                      USER DIRECTORY
                    </span>
                    <h4 className="mt-2 text-sm font-black text-[#17645F]">
                      Users & Roles Sheet
                    </h4>
                    <p className="mt-1 text-xs text-[#17645F]/70">
                      {studentUserCount} Students • {facultyCount} Faculty
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={MASTER_SHEET_LINKS.usersSheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#124E4A]"
                    >
                      <ExternalLink className="h-3 w-3" /> Open Users Sheet
                    </a>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-[#17645F]">
                      Category-Wise Sheet & PDF Export ({selectedYear})
                    </h3>
                    <p className="text-xs text-[#17645F]/70">
                      Filter any category and download its dedicated CSV sheet or printable PDF report in one click
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['ALL', 'STUDENT', 'FACULTY'].map((dom) => (
                      <button
                        key={dom}
                        onClick={() => setOverviewDomain(dom)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                          overviewDomain === dom
                            ? 'bg-[#17645F] text-white'
                            : 'bg-[#F3EEE8] text-[#17645F]'
                        }`}
                      >
                        {dom}
                      </button>
                    ))}

                    <div className="relative w-full sm:w-60">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                      <input
                        type="text"
                        placeholder="Filter category..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-1.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-[#FAF7F2]">
                      <tr className="border-b border-[#17645F]/15 text-[11px] font-extrabold uppercase text-[#17645F]/70">
                        <th className="py-2.5 px-3">Source</th>
                        <th className="py-2.5 px-3">Documentation Category</th>
                        <th className="py-2.5 px-3">Total</th>
                        <th className="py-2.5 px-3">Verified / Archived</th>
                        <th className="py-2.5 px-3 text-right">Instant Export</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#17645F]/10">
                      {combinedOverviewRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-[#17645F]/65">
                            No records found for {selectedYear}.
                          </td>
                        </tr>
                      ) : (
                        combinedOverviewRows.map((row) => (
                          <tr
                            key={`${row.source}-${row.category}`}
                            className="hover:bg-[#F3EEE8]/70"
                          >
                            <td className="py-2.5 px-3">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-extrabold ${
                                  row.source === 'Student'
                                    ? 'bg-[#E6F0EF] text-[#17645F]'
                                    : 'bg-[#FFF0EC] text-[#FF6848]'
                                }`}
                              >
                                {row.source}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-extrabold text-[#17645F]">
                              {row.category}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-[#17645F]">
                              {row.total}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-[#17645F]">
                              {row.approved}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() =>
                                    handleExportCSV({
                                      sourceFilter: row.source,
                                      categoryFilter: row.category,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EF] px-2.5 py-1 text-[11px] font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                                >
                                  <FileSpreadsheet className="h-3 w-3" /> Sheet (CSV)
                                </button>
                                <button
                                  onClick={() =>
                                    handleExportPDFReport({
                                      sourceFilter: row.source,
                                      categoryFilter: row.category,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#FFF0EC] px-2.5 py-1 text-[11px] font-extrabold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
                                >
                                  <FileText className="h-3 w-3" /> PDF
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* TAB 2: ALL STUDENT RECORDS                                      */}
          {/* =============================================================== */}
          {activeTab === 'STUDENTS' && (
            <section className="mt-8 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
                <div>
                  <h3 className="text-lg font-extrabold text-[#17645F]">
                    Student Records Master Sheet ({selectedYear})
                  </h3>
                  <p className="text-xs text-[#17645F]/70">
                    Year-wise tabular view of student submissions • Export filtered CSV or printable PDF report
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F3EEE8] px-3 py-1.5 border border-[#17645F]/15">
                    <Calendar className="h-3.5 w-3.5 text-[#FF6848]" />
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="bg-transparent text-xs font-extrabold text-[#17645F] focus:outline-none cursor-pointer"
                    >
                      <option value="ALL">All Academic Years</option>
                      {academicYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <a
                    href={MASTER_SHEET_LINKS.studentSheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Live Sheet
                  </a>

                  <button
                    onClick={() =>
                      handleExportCSV({
                        sourceFilter: 'Student',
                        categoryFilter: studentCategoryFilter,
                        statusFilter: studentStatusFilter,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-3.5 py-2 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Download CSV
                  </button>

                  <button
                    onClick={() =>
                      handleExportPDFReport({
                        sourceFilter: 'Student',
                        categoryFilter: studentCategoryFilter,
                        statusFilter: studentStatusFilter,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6848] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#E85535] transition-colors cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#17645F]/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {['ALL', 'Approved', 'Pending', 'Revision Needed'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setStudentStatusFilter(st)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                        studentStatusFilter === st
                          ? 'bg-[#FF6848] text-white'
                          : 'bg-[#F3EEE8] text-[#17645F]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}

                  <div className="relative inline-flex items-center">
                    <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6848]" />
                    <select
                      value={studentCategoryFilter}
                      onChange={(e) => setStudentCategoryFilter(e.target.value)}
                      className="rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-1.5 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 cursor-pointer"
                    >
                      {uniqueStudentCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === 'ALL' ? 'All Categories' : cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                  <input
                    type="text"
                    placeholder="Search student, PRN, title..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-4 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15"
                  />
                </div>
              </div>

              <div className="mt-5 overflow-x-auto max-h-[520px] overflow-y-auto rounded-2xl border border-[#17645F]/15 bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#17645F] text-white">
                    <tr className="text-[11px] font-extrabold uppercase tracking-wider">
                      <th className="py-3 px-3">AY & Sem</th>
                      <th className="py-3 px-3">Student & PRN</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Title & Organization</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#17645F]/10">
                    {filteredStudentDocs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#17645F]/65">
                          No student records found for the selected year and filters.
                        </td>
                      </tr>
                    ) : (
                      filteredStudentDocs.map((doc) => (
                        <tr key={doc.id} className="hover:bg-[#FAF7F2]">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="rounded bg-[#17645F]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#17645F]">
                              {doc.academicYear}
                            </span>
                            <div className="text-[10px] text-[#17645F]/65 mt-0.5">
                              {doc.semester || '-'}
                            </div>
                          </td>

                          <td className="py-3 px-3">
                            <div className="font-extrabold text-[#17645F]">
                              {doc.studentName || 'Student'}
                            </div>
                            <div className="text-[11px] font-bold text-[#17645F]/65">
                              {doc.studentPrn || '-'}
                            </div>
                          </td>

                          <td className="py-3 px-3">
                            <span className="rounded bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-extrabold text-[#FF6848]">
                              {doc.category}
                            </span>
                          </td>

                          <td className="py-3 px-3 max-w-xs">
                            <div className="font-extrabold text-[#17645F]">{doc.title}</div>
                            <div className="text-[11px] text-[#17645F]/75">
                              {doc.organization}
                              {doc.achievementType ? ` • ${doc.achievementType}` : ''}
                            </div>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                doc.status === 'Approved'
                                  ? 'bg-[#E6F0EF] text-[#17645F]'
                                  : doc.status === 'Pending'
                                  ? 'bg-[#FFF0EC] text-[#FF6848]'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {doc.status}
                            </span>
                          </td>

                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setPreviewDoc(doc)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#F3EEE8] px-2.5 py-1 text-[11px] font-bold text-[#17645F] hover:bg-[#17645F] hover:text-white cursor-pointer"
                              >
                                <Eye className="h-3 w-3" /> Inspect
                              </button>
                              {doc.fileUrl && (
                                <a
                                  href={doc.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EF] px-2.5 py-1 text-[11px] font-bold text-[#17645F] hover:bg-[#17645F] hover:text-white"
                                >
                                  <Download className="h-3 w-3" /> File
                                </a>
                              )}
                              {doc.status !== 'Approved' && (
                                <button
                                  onClick={() => handleAdminApproveStudentDoc(doc)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-[#124E4A] cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3 w-3" /> Approve
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* TAB 3: FACULTY PORTFOLIO ARCHIVE                                */}
          {/* =============================================================== */}
          {activeTab === 'FACULTY' && (
            <section className="mt-8 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
                <div>
                  <h3 className="text-lg font-extrabold text-[#17645F]">
                    Faculty Portfolio Archive ({selectedYear})
                  </h3>
                  <p className="text-xs text-[#17645F]/70">
                    Year-wise faculty submissions across all 19 categories • Open live sheet or export CSV/PDF
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F3EEE8] px-3 py-1.5 border border-[#17645F]/15">
                    <Calendar className="h-3.5 w-3.5 text-[#FF6848]" />
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="bg-transparent text-xs font-extrabold text-[#17645F] focus:outline-none cursor-pointer"
                    >
                      <option value="ALL">All Academic Years</option>
                      {academicYears.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <a
                    href={MASTER_SHEET_LINKS.facultySheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Open Faculty Sheet
                  </a>

                  <button
                    onClick={() =>
                      handleExportCSV({
                        sourceFilter: 'Faculty',
                        categoryFilter: facultyCategoryFilter,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-3.5 py-2 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Download CSV
                  </button>

                  <button
                    onClick={() =>
                      handleExportPDFReport({
                        sourceFilter: 'Faculty',
                        categoryFilter: facultyCategoryFilter,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6848] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#E85535] transition-colors cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#17645F]/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative inline-flex items-center">
                    <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6848]" />
                    <select
                      value={facultyCategoryFilter}
                      onChange={(e) => setFacultyCategoryFilter(e.target.value)}
                      className="rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-1.5 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 cursor-pointer"
                    >
                      {uniqueFacultyCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === 'ALL' ? 'All Faculty Categories' : cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <span className="text-xs font-bold text-[#17645F]/75">
                    Showing <strong className="text-[#FF6848]">{filteredFacultyDocs.length}</strong> of{' '}
                    <strong>{facultyDocs.length}</strong> total records
                  </span>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                  <input
                    type="text"
                    placeholder="Search faculty name, category, title..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-4 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15"
                  />
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {filteredFacultyDocs.length === 0 ? (
                  <div className="rounded-2xl bg-[#F3EEE8] p-8 text-center border border-dashed border-[#17645F]/20">
                    <p className="text-xs font-extrabold text-[#17645F]">
                      No faculty portfolio records found for {selectedYear}.
                    </p>
                    {selectedYear !== 'ALL' && (
                      <button
                        onClick={() => setSelectedYear('ALL')}
                        className="mt-3 rounded-xl bg-[#17645F] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Show All Academic Years ({facultyDocs.length})
                      </button>
                    )}
                  </div>
                ) : (
                  filteredFacultyDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-2xl bg-[#F3EEE8] p-4 border border-[#17645F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#17645F] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            {doc.academicYear || 'Unassigned Year'}
                          </span>
                          <span className="rounded bg-[#FFF0EC] px-2 py-0.5 text-[10px] font-extrabold text-[#FF6848]">
                            {doc.category}
                          </span>
                          <span className="text-xs font-extrabold text-[#17645F]">
                            Prof. {doc.facultyName} ({doc.facultyId})
                          </span>
                        </div>
                        <h4 className="mt-1 text-sm font-extrabold text-[#17645F]">{doc.title}</h4>
                        <p className="text-[11px] text-[#17645F]/75">
                          <FolderOpen className="inline h-3 w-3 mr-1 text-[#FF6848]" />
                          {doc.folderPath} • {doc.details}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {doc.externalLink && (
                          <a
                            href={doc.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EF] px-3 py-1.5 text-xs font-extrabold text-[#17645F]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Sheet Link
                          </a>
                        )}
                        {doc.fileUrl && (
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> View File
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* TAB 4: CREATE ACADEMIC YEAR & CREATE FACULTY CREDENTIALS         */}
          {/* =============================================================== */}
          {activeTab === 'SETUP' && (
            <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left: Create Academic Year */}
              <div className="lg:col-span-5 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm h-fit">
                <div className="flex items-center gap-3 border-b border-[#17645F]/10 pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17645F] text-white">
                    <CalendarPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#17645F]">
                      Create Academic Year
                    </h3>
                    <p className="text-xs text-[#17645F]/70">
                      Adds AY to Student, Faculty & Admin selectors
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateAcademicYear} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                      Academic Year Label
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., AY 2027-28 or 2027-28"
                      value={newYearInput}
                      onChange={(e) => setNewYearInput(e.target.value)}
                      className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-semibold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                    />
                    {yearError && (
                      <p className="mt-1 text-xs font-bold text-[#FF6848]">{yearError}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#17645F] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#124E4A] transition-colors cursor-pointer"
                  >
                    Add Academic Year
                  </button>
                </form>

                <div className="mt-6 border-t border-[#17645F]/10 pt-4">
                  <p className="text-[11px] font-extrabold uppercase text-[#17645F]/70 mb-2">
                    Active Academic Years ({academicYears.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {academicYears.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => {
                          setSelectedYear(yr);
                          showToast(`Selected ${yr}`);
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-extrabold cursor-pointer ${
                          selectedYear === yr
                            ? 'bg-[#FF6848] text-white'
                            : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#E6F0EF]'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Create Faculty Credentials */}
              <div className="lg:col-span-7 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm">
                <div className="flex items-center gap-3 border-b border-[#17645F]/10 pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6848] text-white">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#17645F]">
                      Create Faculty Login Credentials
                    </h3>
                    <p className="text-xs text-[#17645F]/70">
                      Faculty sign in using the email and password created here
                    </p>
                  </div>
                </div>

                {facultyFormStatus.message && (
                  <div
                    className={`mt-4 rounded-xl p-3 text-xs font-bold border ${
                      facultyFormStatus.type === 'success'
                        ? 'bg-[#E6F0EF] text-[#17645F] border-[#17645F]/25'
                        : 'bg-[#FFF0EC] text-[#FF6848] border-[#FF6848]/30'
                    }`}
                  >
                    {facultyFormStatus.message}
                  </div>
                )}

                <form onSubmit={handleCreateFaculty} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                        Faculty Full Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Prof. Sneha Kulkarni"
                        value={facultyForm.name}
                        onChange={(e) =>
                          setFacultyForm({ ...facultyForm, name: e.target.value })
                        }
                        className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                        Faculty Login Email
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="faculty@acpce.ac.in"
                        value={facultyForm.email}
                        onChange={(e) =>
                          setFacultyForm({ ...facultyForm, email: e.target.value })
                        }
                        className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                        Faculty ID / Code
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="FAC-CSE-12"
                        value={facultyForm.identifier}
                        onChange={(e) =>
                          setFacultyForm({ ...facultyForm, identifier: e.target.value })
                        }
                        className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                        Designation
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Assistant Professor"
                        value={facultyForm.semesterOrDesig}
                        onChange={(e) =>
                          setFacultyForm({ ...facultyForm, semesterOrDesig: e.target.value })
                        }
                        className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                        Initial Password (8+ chars)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        placeholder="••••••••"
                        value={facultyForm.password}
                        onChange={(e) =>
                          setFacultyForm({ ...facultyForm, password: e.target.value })
                        }
                        className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isCreatingFaculty}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6848] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E85535] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isCreatingFaculty ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Creating Faculty Account...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        <span>Create Faculty Account</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </section>
          )}

          {/* =============================================================== */}
          {/* TAB 5: USER & ROLE MANAGEMENT DIRECTORY                         */}
          {/* =============================================================== */}
          {activeTab === 'USERS' && (
            <section className="mt-8 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#17645F]/10 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {['ALL', 'STUDENT', 'FACULTY', 'ADMIN'].map((r) => (
                    <button
                      key={r}
                      onClick={() => setRoleFilter(r)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold cursor-pointer ${
                        roleFilter === r
                          ? 'bg-[#17645F] text-white'
                          : 'bg-[#F3EEE8] text-[#17645F]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                  <span className="text-xs font-bold text-[#17645F]/70 ml-2">
                    ({studentUserCount} Students • {facultyCount} Faculty)
                  </span>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                  <input
                    type="text"
                    placeholder="Search name, email, PRN/ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-4 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15"
                  />
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#17645F]/15 text-[11px] font-extrabold uppercase text-[#17645F]/70">
                      <th className="py-3 px-3">Name</th>
                      <th className="py-3 px-3">Email</th>
                      <th className="py-3 px-3">PRN / Faculty ID</th>
                      <th className="py-3 px-3">Semester / Designation</th>
                      <th className="py-3 px-3">Assigned Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#17645F]/10">
                    {filteredUsers.map((user) => (
                      <tr key={user.email} className="hover:bg-[#F3EEE8]/60">
                        <td className="py-3 px-3 font-extrabold text-[#17645F]">{user.name}</td>
                        <td className="py-3 px-3 text-[#17645F]/80">{user.email}</td>
                        <td className="py-3 px-3 font-bold text-[#17645F]">{user.identifier}</td>
                        <td className="py-3 px-3 text-[#17645F]/75">{user.semesterOrDesig}</td>
                        <td className="py-3 px-3">
                          <select
                            value={user.role}
                            disabled={updatingEmail === user.email}
                            onChange={(e) => handleRoleChange(user.email, e.target.value)}
                            className="rounded-lg bg-[#17645F] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                          >
                            <option value="STUDENT">STUDENT</option>
                            <option value="FACULTY">FACULTY</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FAF7F2] p-6 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setPreviewDoc(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-black text-[#17645F] pr-8">{previewDoc.title}</h3>
            <p className="text-xs text-[#17645F]/75">
              📂 {previewDoc.folderPath} • {previewDoc.fileName}
            </p>

            {previewDoc.fileUrl ? (
              <div className="mt-4 rounded-2xl bg-white border-2 border-[#17645F]/20 overflow-hidden">
                <iframe
                  src={getEmbedPreviewUrl(previewDoc.fileUrl)}
                  title={previewDoc.title}
                  className="w-full h-[420px] border-0"
                />
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-white p-6 border border-dashed border-[#17645F]/25 text-center text-xs text-[#17645F]/75">
                No Google Drive URL attached to this record.
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              {previewDoc.fileUrl && (
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-4 py-2 text-xs font-extrabold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Open in Google Drive
                </a>
              )}
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-xl bg-[#F3EEE8] px-4 py-2 text-xs font-bold text-[#17645F] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default AdminDashboard;