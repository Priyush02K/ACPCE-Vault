import React, { useState, useEffect } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Download,
  Filter,
  Calendar,
  Plus,
  Search,
  MessageSquare,
  ArrowLeft,
  X,
  Eye,
  Printer,
  RefreshCw,
  Award,
  CheckCircle,
  FolderOpen,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import {
  fileToBase64,
  uploadStudentDocument,
  fetchStudentDocuments,
  deleteStudentDocument,
} from './services/studentSheetApi';

// Grouped categories for clean, scannable dropdowns in both Upload & Filter bars
const CATEGORY_GROUPS = {
  'Placements & Career': [
    'Training & Placement',
    'Placement Offers',
    'Internships',
    'Resume / CV',
    'LinkedIn Profile',
    'GitHub Profile',
  ],
  'Competitions & Events': [
    'Hackathons',
    'Codethons',
    'Ideathons',
    'Coding Competitions',
    'Technical Events',
    'Workshops & Seminars',
  ],
  'Academics, Results & Fees': [
    'Certifications',
    'Online Courses',
    'Sem Result',
    'Reval Result',
    'Fee',
    'Higher Studies',
    'GATE / GRE / TOEFL / IELTS',
    'Academic Achievements',
  ],
  'Publications & Research': [
    'Publications & Research',
    'Research Papers',
    'Journal Publications',
    'Conference Papers',
    'Patents & Copyrights',
  ],
  'Projects': [
    'Academic Projects',
    'Mini Projects',
    'Major Projects',
    'Final Year Projects',
    'Live Projects',
  ],
  'Activities & Recognition': [
    'Entrepreneurship & Startups',
    'Sports Achievements',
    'Cultural Activities',
    'NSS / NCC Activities',
    'Social Activities',
    'Awards & Recognitions',
    'Scholarships',
    'Technical Achievements',
    'Leadership Activities',
    'Student Club Activities',
    'Event Organization',
    'Other Achievements',
  ],
};

// Top 6 high-frequency pills for instant one-click filtering
const QUICK_FILTER_PILLS = [
  'ALL',
  'Internships',
  'Hackathons',
  'Certifications',
  'Sem Result',
  'Fee',
];

const STATUS_TABS = ['ALL', 'Approved', 'Pending', 'Revision Needed'];

const DEFAULT_ACADEMIC_YEARS = [
  'AY 2026-27',
  'AY 2025-26',
  'AY 2024-25',
  'AY 2023-24',
  'AY 2022-23',
];

const normalizeAY = (val) =>
  String(val || '')
    .replace(/[–—]/g, '-')
    .replace(/^ay\s*/i, '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();

const StudentDashboard = ({
  currentUser,
  selectedYear,
  setSelectedYear,
  academicYears = DEFAULT_ACADEMIC_YEARS,
  onBackHome,
}) => {
  const loginEmail = String(currentUser?.email || '').trim().toLowerCase();
  const studentPrn = String(currentUser?.identifier || '').trim();
  const studentName = String(currentUser?.name || 'CSE Student').trim();

  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [activeStatusFilter, setActiveStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Modal states for Document Preview, Portfolio Summary, and Re-upload
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);
  const [reuploadTarget, setReuploadTarget] = useState(null);
  const [reuploadFileName, setReuploadFileName] = useState('');
  const [reuploadFileObj, setReuploadFileObj] = useState(null);

  // Live Sheet & Drive Sync States
  const [submissions, setSubmissions] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFileObj, setSelectedFileObj] = useState(null);

  // Form State for New Upload
  const [uploadForm, setUploadForm] = useState({
    title: '',
    academicYear:
      selectedYear && selectedYear !== 'ALL'
        ? selectedYear
        : academicYears[0] || 'AY 2025-26',
    category: 'Hackathons',
    semester: currentUser?.semesterOrDesig || 'Semester 6 (TE)',
    organization: '',
    achievementType: 'Winner / Top Finalist',
    fileName: '',
    fileUrl: '',
    fileType: '',
  });

  // Trigger clean toast notification instead of native alert()
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Sync uploadForm.academicYear when selectedYear or shared academicYears updates
  useEffect(() => {
    if (selectedYear && selectedYear !== 'ALL') {
      setUploadForm((prev) => ({ ...prev, academicYear: selectedYear }));
    } else if (
      academicYears.length > 0 &&
      !academicYears.includes(uploadForm.academicYear)
    ) {
      setUploadForm((prev) => ({ ...prev, academicYear: academicYears[0] }));
    }
  }, [selectedYear, academicYears, uploadForm.academicYear]);

  // Fetch student's saved documents from Google Sheet on mount
  useEffect(() => {
    let active = true;
    const loadDocuments = async () => {
      if (!loginEmail && !studentPrn) {
        if (active) {
          setSubmissions([]);
          setIsLoadingDocs(false);
        }
        return;
      }

      setIsLoadingDocs(true);
      const res = await fetchStudentDocuments(loginEmail, studentPrn);
      if (!active) return;

      if (res.status === 'success' && Array.isArray(res.records)) {
        const normalized = res.records.map((rec) => ({
          ...rec,
          studentEmail: String(rec.studentEmail || loginEmail).trim().toLowerCase(),
        }));
        setSubmissions(normalized);
      } else if (res.message) {
        showToast(res.message);
      }
      setIsLoadingDocs(false);
    };

    loadDocuments();
    return () => {
      active = false;
    };
  }, [loginEmail, studentPrn]);

  // Handle Live Submission to Google Drive (AY Main Folder -> Category Subfolder) & Sheet
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadForm.title || !uploadForm.organization) return;

    if (!loginEmail) {
      showToast('Session email missing. Please log out and sign in again before uploading.');
      return;
    }

    setIsUploading(true);
    try {
      let fileBase64 = '';
      let mimeType = 'application/pdf';

      if (selectedFileObj) {
        fileBase64 = await fileToBase64(selectedFileObj);
        mimeType = selectedFileObj.type || 'application/pdf';
      }

      const res = await uploadStudentDocument({
        studentName,
        studentPrn: studentPrn || '2023IOT042',
        studentEmail: loginEmail,
        academicYear: uploadForm.academicYear,
        semester: uploadForm.semester,
        category: uploadForm.category,
        title: uploadForm.title,
        organization: uploadForm.organization,
        achievementType: uploadForm.achievementType,
        fileName:
          uploadForm.fileName ||
          `${uploadForm.category.replace(/\s+/g, '_')}_Proof.pdf`,
        fileBase64,
        mimeType,
      });

      if (res.status === 'success' && res.record) {
        const newRecord = {
          ...res.record,
          studentEmail: String(res.record.studentEmail || loginEmail)
            .trim()
            .toLowerCase(),
        };
        setSubmissions([newRecord, ...submissions]);
        setUploadForm({
          ...uploadForm,
          title: '',
          organization: '',
          fileName: '',
          fileUrl: '',
          fileType: '',
        });
        setSelectedFileObj(null);
        showToast(
          `Saved to Drive (${newRecord.folderPath}) & linked to ${loginEmail}!`
        );
      } else {
        showToast(res.message || 'Upload failed. Check studentSheetApi.js URL.');
      }
    } catch (err) {
      showToast('Error preparing file for upload.');
    } finally {
      setIsUploading(false);
    }
  };

  // Download file from Google Drive URL or local session blob
  const handleDownloadDocument = (doc) => {
    if (doc.fileUrl && doc.fileUrl.startsWith('http')) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
      showToast(`Opening ${doc.fileName} from Google Drive...`);
      return;
    }

    if (doc.fileUrl) {
      const link = document.createElement('a');
      link.href = doc.fileUrl;
      link.download = doc.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Downloading ${doc.fileName}...`);
      return;
    }

    showToast('No file URL attached to this record.');
  };

  // Delete Own Pending Upload from both UI and Google Sheet
  const handleDeletePending = async (id) => {
    const previous = [...submissions];
    setSubmissions(submissions.filter((item) => item.id !== id));
    const res = await deleteStudentDocument(id);
    if (res.status === 'success') {
      showToast('Pending upload removed from Google Sheet.');
    } else {
      setSubmissions(previous);
      showToast(res.message || 'Could not delete record.');
    }
  };

  // Re-upload Proof for "Revision Needed" records (uploads revised file to Drive & Sheet)
  const handleReuploadSubmit = async (e) => {
    e.preventDefault();
    if (!reuploadTarget) return;

    if (!loginEmail) {
      showToast('Session email missing. Please log out and sign in again.');
      return;
    }

    setIsUploading(true);
    try {
      let fileBase64 = '';
      let mimeType = 'application/pdf';
      if (reuploadFileObj) {
        fileBase64 = await fileToBase64(reuploadFileObj);
        mimeType = reuploadFileObj.type || 'application/pdf';
      }

      const updatedFile = reuploadFileName.trim() || `Revised_${reuploadTarget.fileName}`;
      const res = await uploadStudentDocument({
        studentName,
        studentPrn: studentPrn || '2023IOT042',
        studentEmail: loginEmail,
        academicYear: reuploadTarget.academicYear,
        semester: reuploadTarget.semester,
        category: reuploadTarget.category,
        title: `${reuploadTarget.title} (Revised)`,
        organization: reuploadTarget.organization,
        achievementType: reuploadTarget.achievementType,
        fileName: updatedFile,
        fileBase64,
        mimeType,
      });

      if (res.status === 'success' && res.record) {
        await deleteStudentDocument(reuploadTarget.id);
        const revisedRecord = {
          ...res.record,
          studentEmail: String(res.record.studentEmail || loginEmail)
            .trim()
            .toLowerCase(),
        };
        setSubmissions([
          revisedRecord,
          ...submissions.filter((item) => item.id !== reuploadTarget.id),
        ]);
        showToast(`Re-uploaded revised proof to ${revisedRecord.folderPath}!`);
      } else {
        showToast(res.message || 'Failed to re-upload file.');
      }
    } catch (err) {
      showToast('Error reading revised file.');
    } finally {
      setIsUploading(false);
      setReuploadTarget(null);
      setReuploadFileName('');
      setReuploadFileObj(null);
    }
  };

  // Helper to convert Google Drive /view link into /preview for inline iframe
  const getEmbedPreviewUrl = (url) => {
    if (!url) return '';
    if (url.includes('drive.google.com') && url.includes('/view')) {
      return url.replace('/view', '/preview');
    }
    return url;
  };

  // Filtered Submissions (Normalized Year + Status + Category + Search)
  const q = searchQuery.trim().toLowerCase();
  const filteredSubmissions = submissions.filter((item) => {
    const matchesYear =
      selectedYear === 'ALL' ||
      normalizeAY(item.academicYear) === normalizeAY(selectedYear);
    const matchesStatus =
      activeStatusFilter === 'ALL' || item.status === activeStatusFilter;
    const matchesCat =
      activeCategoryFilter === 'ALL' || item.category === activeCategoryFilter;
    const matchesSearch =
      q.length === 0 ||
      [
        item.title,
        item.organization,
        item.category,
        item.achievementType,
        item.semester,
        item.id,
        item.fileName,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    return matchesYear && matchesStatus && matchesCat && matchesSearch;
  });

  // Approved records for Portfolio Summary Export
  const approvedSubmissions = submissions.filter((s) => s.status === 'Approved');

  // Stats calculation
  const totalCount = submissions.length;
  const approvedCount = submissions.filter((s) => s.status === 'Approved').length;
  const pendingCount = submissions.filter((s) => s.status === 'Pending').length;
  const revisionCount = submissions.filter((s) => s.status === 'Revision Needed').length;

  const getStatusBadge = (status) => {
    if (status === 'Approved') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F0EF] px-3 py-1 text-xs font-extrabold text-[#17645F] border border-[#17645F]/20">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#17645F]" /> Approved
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF0EC] px-3 py-1 text-xs font-extrabold text-[#FF6848] border border-[#FF6848]/30">
          <Clock className="h-3.5 w-3.5 text-[#FF6848]" /> Pending Verification
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 border border-amber-300">
        <AlertCircle className="h-3.5 w-3.5 text-amber-700" /> Revision Needed
      </span>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6 lg:px-8 w-full relative">
      {/* Subtle Toast Banner */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-[#17645F] px-4 py-3 text-xs font-extrabold text-[#F3EEE8] shadow-xl border border-white/15">
          <CheckCircle2 className="h-4 w-4 text-[#FF6848] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP STUDENT PROFILE & METRICS BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#17645F] to-[#0F4743] p-6 sm:p-8 text-[#F3EEE8] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FF6848] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                Student Self-Service Portfolio
              </span>
              <span className="rounded-full bg-[#FAF7F2]/15 px-3 py-1 text-xs font-bold text-[#F3EEE8]">
                PRN: {studentPrn || '2023IOT042'}
              </span>
              {loginEmail && (
                <span className="rounded-full bg-[#FAF7F2]/15 px-3 py-1 text-xs font-bold text-[#F3EEE8]">
                  {loginEmail}
                </span>
              )}
              <button
                onClick={onBackHome}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/10 px-3 py-1 text-xs font-bold text-[#F3EEE8] hover:bg-[#FAF7F2]/20 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> View Public Home
              </button>
              <button
                onClick={() => setShowPortfolioModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF7F2] px-3.5 py-1 text-xs font-extrabold text-[#17645F] hover:bg-[#FFF0EC] hover:text-[#FF6848] transition-colors shadow-sm cursor-pointer"
              >
                <Award className="h-3.5 w-3.5 text-[#FF6848]" /> Portfolio Summary
              </button>
            </div>

            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
              Welcome, {studentName}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#F3EEE8]/80">
              Department of CSE (IoT, Cyber Security & Blockchain Technology) • Upload & track your year-wise achievements
            </p>
          </div>

          {/* 4 Summary Metric Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-white">{totalCount}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">My Uploads</p>
            </div>
            <div className="rounded-2xl bg-[#E6F0EF] px-4 py-3 text-[#17645F]">
              <p className="text-2xl font-black">{approvedCount}</p>
              <p className="text-[11px] font-bold">Approved</p>
            </div>
            <div className="rounded-2xl bg-[#FFF0EC] px-4 py-3 text-[#FF6848]">
              <p className="text-2xl font-black">{pendingCount}</p>
              <p className="text-[11px] font-bold">Pending</p>
            </div>
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-amber-300">{revisionCount}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">Needs Fix</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MAIN WORKSPACE GRID: UPLOAD FORM (LEFT) + OWN RECORDS TABLE (RIGHT) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: UPLOAD NEW ACHIEVEMENT / CERTIFICATE */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl bg-[#FAF7F2] p-6 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)] border border-[#17645F]/15 sticky top-24">
            <div className="flex items-center gap-3 border-b border-[#17645F]/10 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6848] text-white">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#17645F]">
                  Upload New Evidence
                </h3>
                <p className="text-xs text-[#17645F]/70">
                  Alerts sent to: <strong>{loginEmail || 'Not signed in'}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleUploadSubmit} className="mt-5 space-y-4">
              {/* Academic Year & Semester */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={uploadForm.academicYear}
                    onChange={(e) =>
                      setUploadForm({ ...uploadForm, academicYear: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  >
                    {academicYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Semester
                  </label>
                  <select
                    value={uploadForm.semester}
                    onChange={(e) =>
                      setUploadForm({ ...uploadForm, semester: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  >
                    <option>Semester 3 (SE)</option>
                    <option>Semester 4 (SE)</option>
                    <option>Semester 5 (TE)</option>
                    <option>Semester 6 (TE)</option>
                    <option>Semester 7 (BE)</option>
                    <option>Semester 8 (BE)</option>
                  </select>
                </div>
              </div>

              {/* Grouped Category Dropdown */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Documentation Category
                </label>
                <select
                  value={uploadForm.category}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, category: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#17645F] px-3.5 py-2.5 text-xs font-bold text-[#F3EEE8] border border-[#17645F] focus:outline-none focus:ring-2 focus:ring-[#FF6848]"
                >
                  {Object.entries(CATEGORY_GROUPS).map(([groupName, items]) => (
                    <optgroup
                      key={groupName}
                      label={groupName}
                      className="bg-[#FAF7F2] text-[#17645F] font-extrabold"
                    >
                      {items.map((cat) => (
                        <option key={cat} value={cat} className="bg-[#FAF7F2] text-[#17645F] font-medium">
                          {cat}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Live Google Drive Folder Hierarchy Indicator */}
              <div className="flex items-center gap-2 rounded-xl bg-[#E6F0EF] px-3 py-2 text-[11px] font-bold text-[#17645F] border border-[#17645F]/15">
                <FolderOpen className="h-4 w-4 text-[#FF6848] shrink-0" />
                <span className="truncate">
                  Drive Folder: <strong>{uploadForm.academicYear}</strong> /{' '}
                  <strong>{uploadForm.category}</strong>
                </span>
              </div>

              {/* Event / Title */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Activity / Event / Document Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Smart India Hackathon 2025 / Sem 6 Marksheet"
                  value={uploadForm.title}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, title: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              {/* Organizing Body / Company */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Company / Organizer / Authority
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., AICTE, Mumbai University, Infosys"
                  value={uploadForm.organization}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, organization: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              {/* Achievement Level */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Achievement / Score / Outcome
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 1st Runner Up / 8.95 CGPA / Fee Receipt"
                  value={uploadForm.achievementType}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, achievementType: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              {/* File Picker */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Attach Proof (PDF / DOCX / Certificate)
                </label>
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#17645F]/25 bg-[#F3EEE8]/70 p-4 text-center hover:border-[#FF6848] transition-colors cursor-pointer">
                  <FileText className="h-6 w-6 text-[#FF6848]" />
                  <span className="mt-1.5 text-xs font-bold text-[#17645F]">
                    {uploadForm.fileName || 'Click to choose PDF, Certificate or Receipt'}
                  </span>
                  <span className="text-[10px] text-[#17645F]/60 mt-0.5">
                    Max size 1MB • Saves inside {uploadForm.academicYear} → {uploadForm.category}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFileObj(file);
                        setUploadForm({
                          ...uploadForm,
                          fileName: file.name,
                          fileUrl: URL.createObjectURL(file),
                          fileType: file.type,
                        });
                      }
                    }}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={isUploading || !loginEmail}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6848] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md hover:bg-[#E85535] disabled:opacity-60 transition-all cursor-pointer"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving to Drive & Sheet...</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Submit for Faculty Verification</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: STUDENT'S SUBMITTED DOCUMENTS & VERIFICATION TRACKER */}
        <div className="lg:col-span-8">
          <div className="rounded-3xl bg-[#FAF7F2] p-6 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)] border border-[#17645F]/15">
            {/* Header & Academic Year Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
              <div>
                <h3 className="text-lg font-extrabold text-[#17645F]">
                  My Uploaded Documents & Verification Status
                </h3>
                <p className="text-xs text-[#17645F]/70">
                  Permissions: View, preview & download own records • Alerts go to {loginEmail || 'your login email'}
                </p>
              </div>

              {/* Academic Year Filter Dropdown */}
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#FF6848]" />
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="rounded-xl bg-[#17645F] px-3 py-2 text-xs font-bold text-[#F3EEE8] cursor-pointer"
                >
                  <option value="ALL">All Academic Years</option>
                  {academicYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 1. STATUS QUICK-TABS */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-[#17645F]/10 pb-4">
              {STATUS_TABS.map((statusTab) => {
                const count =
                  statusTab === 'ALL'
                    ? totalCount
                    : statusTab === 'Approved'
                    ? approvedCount
                    : statusTab === 'Pending'
                    ? pendingCount
                    : revisionCount;

                const isActive = activeStatusFilter === statusTab;
                return (
                  <button
                    key={statusTab}
                    onClick={() => setActiveStatusFilter(statusTab)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#FF6848] text-white shadow-xs'
                        : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#17645F]/10'
                    }`}
                  >
                    <span>{statusTab === 'Revision Needed' ? 'Needs Fix' : statusTab}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-[#17645F]/10 text-[#17645F]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* REDESIGNED COMPACT FILTER BAR: Quick Pills + Grouped Category Dropdown + Search */}
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Quick Filter Pills + Full Category Dropdown */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_FILTER_PILLS.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategoryFilter(cat)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                        activeCategoryFilter === cat
                          ? 'bg-[#17645F] text-[#F3EEE8] shadow-xs'
                          : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#E6F0EF]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}

                  {/* Grouped Dropdown for all 40+ Categories */}
                  <div className="relative inline-flex items-center">
                    <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6848]" />
                    <select
                      value={activeCategoryFilter}
                      onChange={(e) => setActiveCategoryFilter(e.target.value)}
                      aria-label="Filter by all categories"
                      className={`rounded-xl pl-8 pr-3 py-1.5 text-xs font-extrabold border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6848] ${
                        !QUICK_FILTER_PILLS.includes(activeCategoryFilter)
                          ? 'bg-[#17645F] text-[#F3EEE8] border-[#17645F]'
                          : 'bg-[#F3EEE8] text-[#17645F] border-[#17645F]/15 hover:border-[#17645F]/40'
                      }`}
                    >
                      <option value="ALL">All Categories (40+)...</option>
                      {Object.entries(CATEGORY_GROUPS).map(([groupName, items]) => (
                        <optgroup key={groupName} label={groupName}>
                          {items.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  {activeCategoryFilter !== 'ALL' && (
                    <button
                      onClick={() => setActiveCategoryFilter('ALL')}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#FFF0EC] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="h-3 w-3" /> Reset
                    </button>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-64 shrink-0">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                  <input
                    type="text"
                    placeholder="Search my records..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-8 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2.5 text-[#17645F]/50 hover:text-[#FF6848] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Active Filter Indicator Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#17645F]/70 bg-[#F3EEE8]/70 px-3.5 py-2 rounded-xl border border-[#17645F]/10">
                <span>
                  Status: <strong className="text-[#17645F]">{activeStatusFilter}</strong> • Category:{' '}
                  <strong className="text-[#17645F]">{activeCategoryFilter}</strong>
                </span>
                <span>
                  Showing <strong className="text-[#FF6848]">{filteredSubmissions.length}</strong> of{' '}
                  {submissions.length} records
                </span>
              </div>
            </div>

            {/* Submissions List */}
            <div className="mt-5 space-y-4">
              {isLoadingDocs ? (
                <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-[#17645F]/10">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#17645F]" />
                  <p className="mt-2 text-xs font-bold text-[#17645F]">
                    Loading your records from StudentDashboard Sheet...
                  </p>
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-dashed border-[#17645F]/20">
                  <FileText className="mx-auto h-8 w-8 text-[#17645F]/40" />
                  <p className="mt-2 text-sm font-bold text-[#17645F]">
                    No documents found for the selected filter.
                  </p>
                  <p className="text-xs text-[#17645F]/65 mt-0.5">
                    Use the upload form on the left to save files into your AY → Category Drive folder.
                  </p>
                  {(activeCategoryFilter !== 'ALL' || activeStatusFilter !== 'ALL' || searchQuery) && (
                    <button
                      onClick={() => {
                        setActiveCategoryFilter('ALL');
                        setActiveStatusFilter('ALL');
                        setSearchQuery('');
                      }}
                      className="mt-3 rounded-xl bg-[#17645F] px-4 py-2 text-xs font-bold text-white hover:bg-[#124E4A] cursor-pointer"
                    >
                      Show All My Records
                    </button>
                  )}
                </div>
              ) : (
                filteredSubmissions.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl bg-[#F3EEE8] p-5 border border-[#17645F]/10 hover:border-[#17645F]/30 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F3EEE8]">
                            {doc.academicYear}
                          </span>
                          <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848] border border-[#FF6848]/20">
                            {doc.category}
                          </span>
                          <span className="text-[11px] font-bold text-[#17645F]/60">
                            {doc.semester} • ID: {doc.id}
                          </span>
                        </div>

                        <h4 className="mt-2 text-base font-extrabold text-[#17645F]">
                          {doc.title}
                        </h4>

                        <p className="mt-1 text-xs font-semibold text-[#17645F]/80">
                          Organization: <span className="font-bold">{doc.organization}</span> •{' '}
                          Outcome: <span className="text-[#FF6848] font-bold">{doc.achievementType}</span>
                        </p>
                      </div>

                      <div className="shrink-0">{getStatusBadge(doc.status)}</div>
                    </div>

                    {/* Faculty Verification Remarks Box */}
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-xs border border-[#17645F]/10">
                      <MessageSquare className="h-4 w-4 text-[#FF6848] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-[#17645F]">
                          Faculty Remarks:{' '}
                        </span>
                        <span className="text-[#17645F]/80">{doc.remarks}</span>
                      </div>
                    </div>

                    {/* File Attachment & Action Buttons */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#17645F]/10 pt-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-bold text-[#17645F]">
                        <FileText className="h-4 w-4 text-[#FF6848]" />
                        <span>{doc.fileName}</span>
                        {doc.folderPath && (
                          <span className="rounded bg-[#17645F]/10 px-2 py-0.5 text-[10px] text-[#17645F]">
                            {doc.folderPath}
                          </span>
                        )}
                        <span className="text-[#17645F]/50">• Uploaded {doc.uploadedOn}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </button>

                        <button
                          onClick={() => handleDownloadDocument(doc)}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            doc.status === 'Approved'
                              ? 'bg-[#17645F] text-white hover:bg-[#124E4A] shadow-xs'
                              : 'bg-[#E6F0EF] text-[#17645F] hover:bg-[#17645F] hover:text-white'
                          }`}
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{doc.status === 'Approved' ? 'Download Verified' : 'View / Download'}</span>
                        </button>

                        {doc.status === 'Revision Needed' && (
                          <button
                            onClick={() => {
                              setReuploadTarget(doc);
                              setReuploadFileName('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-600 transition-colors shadow-xs cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Re-upload Proof
                          </button>
                        )}

                        {doc.status !== 'Approved' && (
                          <button
                            onClick={() => handleDeletePending(doc.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FFF0EC] px-3 py-1.5 text-xs font-bold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete Pending
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: DOCUMENT PREVIEW */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FAF7F2] p-6 sm:p-7 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setPreviewDoc(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F3EEE8]">
                {previewDoc.academicYear}
              </span>
              <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848]">
                {previewDoc.category}
              </span>
              {getStatusBadge(previewDoc.status)}
            </div>

            <h3 className="mt-2 text-lg font-black text-[#17645F]">{previewDoc.title}</h3>

            {previewDoc.fileUrl ? (
              <div className="mt-5 rounded-2xl bg-white border-2 border-[#17645F]/20 overflow-hidden">
                {previewDoc.fileType?.startsWith('image/') ? (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.title}
                    className="max-h-[420px] w-full object-contain bg-[#F3EEE8]"
                  />
                ) : (
                  <iframe
                    src={getEmbedPreviewUrl(previewDoc.fileUrl)}
                    title={previewDoc.title}
                    className="w-full h-[420px] border-0"
                  />
                )}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl bg-white p-6 border-2 border-dashed border-[#17645F]/25 text-center space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F0EF] px-3 py-1 text-[11px] font-extrabold text-[#17645F]">
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Document File: {previewDoc.fileName}</span>
                </div>

                <div className="py-4 border-y border-[#17645F]/10 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-[#17645F]/60">
                    A. C. Patil College of Engineering • CSE (IoT, CS & BCT)
                  </p>
                  <h4 className="text-base font-black text-[#17645F]">{previewDoc.title}</h4>
                  <p className="text-xs font-semibold text-[#17645F]/80">
                    Issued by: <strong>{previewDoc.organization}</strong> • Outcome:{' '}
                    <strong className="text-[#FF6848]">{previewDoc.achievementType}</strong>
                  </p>
                  <p className="text-[11px] text-[#17645F]/60">
                    Student: {studentName} (PRN: {studentPrn || '2023IOT042'}) • {previewDoc.semester}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold text-[#17645F]/75 pt-1">
                  <span>Record ID: {previewDoc.id}</span>
                  <span>Status: {previewDoc.status}</span>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              {previewDoc.fileUrl?.startsWith('http') && (
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-4 py-2.5 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open in Google Drive
                </a>
              )}
              <button
                onClick={() => handleDownloadDocument(previewDoc)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#124E4A] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download File
              </button>
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-xl bg-[#F3EEE8] px-4 py-2.5 text-xs font-bold text-[#17645F] hover:bg-[#17645F]/10 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RE-UPLOAD PROOF FOR REVISION NEEDED */}
      {reuploadTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F2] p-6 shadow-2xl border-2 border-amber-400/50 relative">
            <button
              onClick={() => setReuploadTarget(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                  Address Faculty Feedback
                </span>
                <h3 className="text-base font-black text-[#17645F]">Re-upload Revised Proof</h3>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs border border-amber-200 text-amber-900">
              <strong>Faculty Remark:</strong> {reuploadTarget.remarks}
            </div>

            <form onSubmit={handleReuploadSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Select Updated Certificate / PDF
                </label>
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#17645F]/25 bg-[#F3EEE8] p-4 text-center hover:border-[#FF6848] transition-colors cursor-pointer">
                  <UploadCloud className="h-6 w-6 text-[#FF6848]" />
                  <span className="mt-1.5 text-xs font-bold text-[#17645F]">
                    {reuploadFileName || 'Click to choose clearer PDF or image'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setReuploadFileName(file.name);
                        setReuploadFileObj(file);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReuploadTarget(null)}
                  className="rounded-xl bg-[#F3EEE8] px-4 py-2 text-xs font-bold text-[#17645F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="rounded-xl bg-[#FF6848] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#E85535] disabled:opacity-60 shadow-md cursor-pointer"
                >
                  {isUploading ? 'Uploading...' : 'Submit Revised File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ONE-CLICK VERIFIED PORTFOLIO / CV SUMMARY EXPORT */}
      {showPortfolioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FAF7F2] p-6 sm:p-8 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setShowPortfolioModal(false)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="border-b border-[#17645F]/15 pb-4">
              <span className="rounded-full bg-[#E6F0EF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#17645F]">
                Verified Placement & Resume Sheet
              </span>
              <h3 className="mt-2 text-xl font-black text-[#17645F]">
                {studentName} — Verified Portfolio
              </h3>
              <p className="text-xs text-[#17645F]/75">
                PRN: {studentPrn || '2023IOT042'} • Department of CSE (IoT, Cyber Security & Blockchain Technology), ACPCE
              </p>
            </div>

            <div className="mt-5 space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF6848]">
                Faculty-Approved Achievements ({approvedSubmissions.length})
              </p>

              {approvedSubmissions.length === 0 ? (
                <p className="text-xs text-[#17645F]/70 bg-[#F3EEE8] p-4 rounded-xl">
                  No approved records yet. Once faculty verifies your uploads, they will automatically populate here for placement resumes.
                </p>
              ) : (
                approvedSubmissions.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#F3EEE8] p-4 border border-[#17645F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-[#FF6848]">
                        {item.category} • {item.academicYear}
                      </span>
                      <h4 className="text-sm font-extrabold text-[#17645F]">{item.title}</h4>
                      <p className="text-xs text-[#17645F]/80">
                        {item.organization} — <strong>{item.achievementType}</strong>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800 shrink-0 self-start sm:self-center">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#17645F]/10 pt-4">
              <button
                onClick={() => {
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#124E4A] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Print / Save as PDF
              </button>
              <button
                onClick={() => setShowPortfolioModal(false)}
                className="rounded-xl bg-[#F3EEE8] px-4 py-2.5 text-xs font-bold text-[#17645F] hover:bg-[#17645F]/10 cursor-pointer"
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

export default StudentDashboard;