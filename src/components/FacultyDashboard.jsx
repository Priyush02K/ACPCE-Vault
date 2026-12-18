import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Filter,
  Calendar,
  Search,
  MessageSquare,
  ArrowLeft,
  X,
  Eye,
  UserCheck,
  FileCheck2,
  Loader2,
  ExternalLink,
  UploadCloud,
  FileText,
  Plus,
  FolderOpen,
  Trash2,
  Link2,
  CheckSquare,
  Square,
  Mail,
  Bell,
} from 'lucide-react';
import {
  fileToBase64,
  fetchAllStudentDocuments,
  verifyStudentDocument,
  sendStudentReminderEmail,
} from './services/studentSheetApi';
import {
  uploadFacultyDocument,
  fetchFacultyDocuments,
  deleteFacultyDocument,
} from './services/facultySheetApi';

const STATUS_TABS = ['ALL', 'Pending', 'Approved', 'Revision Needed'];

const FACULTY_DOC_CATEGORIES = [
  { sr: 1, category: 'Faculty Profile', required: 'Updated CV, qualifications, experience' },
  { sr: 2, category: 'Workload Record', required: 'Lecture, practical and tutorial workload' },
  { sr: 3, category: 'Time Table', required: 'Subject-wise teaching timetable' },
  { sr: 4, category: 'Academic Calendar', required: 'College and department academic calendar' },
  { sr: 5, category: 'Teaching Plan', required: 'Unit-wise teaching plan' },
  { sr: 6, category: 'Course File', required: 'Complete subject/course documentation' },
  { sr: 7, category: 'Attendance', required: 'Student lecture and practical attendance' },
  { sr: 8, category: 'Lecture Diary', required: 'Daily lecture completion record' },
  { sr: 9, category: 'Lesson Plan', required: 'Topic-wise teaching plan' },
  { sr: 10, category: 'Faculty Development', required: 'FDP, workshops, seminars and training certificates' },
  { sr: 11, category: 'Publication', required: 'Journal, conference papers & book chapters' },
  { sr: 12, category: 'Professional Development Activities', required: 'Memberships (IEEE/ACM/ISTE) & professional contributions' },
  { sr: 13, category: 'Faculty as Resource Persons or Participants in STTPs/FDPs', required: 'Invitation letters, certificates & session details' },
  { sr: 14, category: 'Faculty Certification of MOOCs through SWAYAM', required: 'SWAYAM / NPTEL course completion & score certificates' },
  { sr: 15, category: 'Faculty Support in Student Innovative Projects', required: 'Mentorship letters, hackathon/project competition records' },
  { sr: 16, category: 'Faculty Internship/Training/Collaboration with Industry', required: 'MoUs, industrial training & consultancy proof' },
  { sr: 17, category: 'Academic Research', required: 'Funded projects, research grants & PhD/PG guidance' },
  { sr: 18, category: 'Patents Granted/Published', required: 'Patent application, publication & grant certificates' },
  { sr: 19, category: 'NAAC/NBA Sheet with Link', required: 'Criterion-wise NAAC/NBA Google Sheet & evidence link' },
  { sr: 20, category: 'Seminars Attended', required: 'Seminar participation certificate, event details and date' },
  { sr: 21, category: 'Conferences Attended', required: 'Conference participation certificate, paper/session details and event proof' },
  { sr: 22, category: 'Research Publications', required: 'Published research paper, journal details, DOI and indexing proof' },
  { sr: 23, category: 'Book / Book Chapter Publications', required: 'Book or book chapter copy, ISBN, publisher and publication details' },
  { sr: 24, category: 'Patent Details', required: 'Patent application, publication or grant certificate and patent number' },
  { sr: 25, category: 'Research Projects', required: 'Project proposal, sanction letter, funding details and completion report' },
  { sr: 26, category: 'Industry Certifications', required: 'Industry certification, issuing organization and validity details' },
  { sr: 27, category: 'Professional Membership', required: 'Membership certificate, professional body and membership validity' },
  { sr: 28, category: 'Lectures Delivered', required: 'Invitation, lecture title, event details and participation certificate' },
  { sr: 29, category: 'Resource Person Activities', required: 'Invitation letter, program schedule, session details and certificate' },
];

const QUICK_FACULTY_PILLS = [
  'ALL',
  'Course File',
  'Teaching Plan',
  'Publication',
  'Faculty Development',
  'NAAC/NBA Sheet with Link',
];

const DEFAULT_ACADEMIC_YEARS = [
  'AY 2027-28',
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

const getEmbedPreviewUrl = (url) => {
  if (!url) return '';
  if (url.includes('drive.google.com') && url.includes('/view')) {
    return url.replace('/view', '/preview');
  }
  return url;
};

const FacultyDashboard = ({
  currentUser,
  selectedYear,
  setSelectedYear,
  academicYears = DEFAULT_ACADEMIC_YEARS,
  onBackHome,
}) => {
  const [activeTab, setActiveTab] = useState('VERIFICATION');
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [studentRecords, setStudentRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  // Bulk Verification Queue State
  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  const [previewDoc, setPreviewDoc] = useState(null);
  const [remarkTarget, setRemarkTarget] = useState(null);
  const [remarkText, setRemarkText] = useState('');
  const [remarkActionStatus, setRemarkActionStatus] = useState('Approved');

  // Student Reminder Email State
  const [remindingId, setRemindingId] = useState('');
  const [reminderTarget, setReminderTarget] = useState(null);
  const [reminderMessage, setReminderMessage] = useState('');

  const [facultyDocs, setFacultyDocs] = useState([]);
  const [isLoadingFacDocs, setIsLoadingFacDocs] = useState(true);
  const [isUploadingFac, setIsUploadingFac] = useState(false);
  const [facFileObj, setFacFileObj] = useState(null);
  const [facCategoryFilter, setFacCategoryFilter] = useState('ALL');
  const [facSearchQuery, setFacSearchQuery] = useState('');

  const [facForm, setFacForm] = useState({
    academicYear:
      selectedYear && selectedYear !== 'ALL'
        ? selectedYear
        : academicYears[0] || 'AY 2025-26',
    semester: 'Odd Sem (Sem 3/5/7)',
    category: FACULTY_DOC_CATEGORIES[0].category,
    title: '',
    details: FACULTY_DOC_CATEGORIES[0].required,
    externalLink: '',
    fileName: '',
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  useEffect(() => {
    if (selectedYear && selectedYear !== 'ALL') {
      setFacForm((prev) => ({ ...prev, academicYear: selectedYear }));
    } else if (
      academicYears.length > 0 &&
      !academicYears.includes(facForm.academicYear)
    ) {
      setFacForm((prev) => ({ ...prev, academicYear: academicYears[0] }));
    }
  }, [selectedYear, academicYears, facForm.academicYear]);

  useEffect(() => {
    let active = true;

    const loadAllData = async () => {
      setIsLoading(true);
      const stuRes = await fetchAllStudentDocuments();
      if (active && stuRes.status === 'success' && Array.isArray(stuRes.records)) {
        setStudentRecords(stuRes.records);
      }
      if (active) setIsLoading(false);

      setIsLoadingFacDocs(true);
      const facRes = await fetchFacultyDocuments(
        currentUser?.email || '',
        currentUser?.identifier || ''
      );
      if (active && facRes.status === 'success' && Array.isArray(facRes.records)) {
        setFacultyDocs(facRes.records);
      }
      if (active) setIsLoadingFacDocs(false);
    };

    loadAllData();
    return () => {
      active = false;
    };
  }, [currentUser]);

  const handleFacCategoryChange = (newCat) => {
    const found = FACULTY_DOC_CATEGORIES.find((item) => item.category === newCat);
    setFacForm({
      ...facForm,
      category: newCat,
      details: found ? found.required : '',
    });
  };

  const openVerificationModal = (doc, targetStatus) => {
    setRemarkTarget(doc);
    setRemarkActionStatus(targetStatus);
    setRemarkText(
      targetStatus === 'Approved'
        ? `Verified by ${currentUser?.name || 'Faculty Coordinator'}. Mapped to Department NAAC/NBA records.`
        : 'Please re-upload a clearer PDF showing the official seal/QR verification ID.'
    );
  };

  const handleConfirmVerification = async (e) => {
    e.preventDefault();
    if (!remarkTarget) return;

    setUpdatingId(remarkTarget.id);
    const cleanRemark = remarkText.trim();
    const studentEmail = remarkTarget.studentEmail || remarkTarget.email || '';

    const res = await verifyStudentDocument(
      remarkTarget.id,
      remarkActionStatus,
      cleanRemark,
      {
        studentEmail,
        studentName: remarkTarget.studentName || 'Student',
        docTitle: remarkTarget.title || 'Submission',
        facultyName: currentUser?.name || 'Faculty Coordinator',
        sendEmail: Boolean(studentEmail),
      }
    );

    if (res.status === 'success') {
      setStudentRecords((prev) =>
        prev.map((item) =>
          item.id === remarkTarget.id
            ? { ...item, status: remarkActionStatus, remarks: cleanRemark }
            : item
        )
      );
      setSelectedIds((prev) => prev.filter((id) => id !== remarkTarget.id));
      const target = res.sentTo || studentEmail;
      showToast(
        res.emailStatus === 'Sent' && target
          ? `Marked "${remarkTarget.title}" as ${remarkActionStatus} & emailed ${target}.`
          : `Marked "${remarkTarget.title}" as ${remarkActionStatus} in Google Sheet.`
      );
    } else {
      showToast(res.message || 'Failed to update status.');
    }

    setUpdatingId('');
    setRemarkTarget(null);
    setRemarkText('');
  };

  // Bulk Queue Helpers
  const toggleSelectDoc = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = (list) => {
    const ids = list.map((d) => d.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...ids])]);
    }
  };

  const handleBulkVerify = async (targetStatus) => {
    if (selectedIds.length === 0) return;

    const bulkRemark =
      targetStatus === 'Approved'
        ? `Bulk verified & approved by ${currentUser?.name || 'Faculty Coordinator'}. Mapped to Department NAAC/NBA records.`
        : `Revision requested by ${currentUser?.name || 'Faculty Coordinator'}. Please re-upload a clearer verified PDF.`;

    setIsBulkProcessing(true);
    let updatedCount = 0;

    for (const id of selectedIds) {
      const targetDoc = studentRecords.find((r) => r.id === id);
      const studentEmail = targetDoc?.studentEmail || targetDoc?.email || '';

      const res = await verifyStudentDocument(id, targetStatus, bulkRemark, {
        studentEmail,
        studentName: targetDoc?.studentName || 'Student',
        docTitle: targetDoc?.title || 'Submission',
        facultyName: currentUser?.name || 'Faculty Coordinator',
        sendEmail: Boolean(studentEmail),
      });

      if (res.status === 'success') {
        updatedCount += 1;
        setStudentRecords((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, status: targetStatus, remarks: bulkRemark }
              : item
          )
        );
      }
    }

    setIsBulkProcessing(false);
    setSelectedIds([]);
    showToast(
      `Bulk queue updated: ${updatedCount} document(s) marked as ${targetStatus} & email alerts sent.`
    );
  };

  // Reminder Email Helpers
  const openReminderModal = (doc) => {
    setReminderTarget(doc);
    setReminderMessage(
      `Reminder: Please review and update your submission "${doc.title}" (${doc.category}, ${doc.academicYear}) on the CSE Department Documentation Portal.`
    );
  };

  const handleSendReminder = async (e) => {
    e.preventDefault();
    if (!reminderTarget) return;

    const studentEmail = reminderTarget.studentEmail || reminderTarget.email || '';
    if (!studentEmail) {
      showToast('No login email found for this student record.');
      return;
    }

    setRemindingId(reminderTarget.id);
    const res = await sendStudentReminderEmail({
      studentEmail,
      studentName: reminderTarget.studentName || 'Student',
      docTitle: reminderTarget.title || 'Submission',
      category: reminderTarget.category || '',
      academicYear: reminderTarget.academicYear || '',
      message: reminderMessage.trim(),
      facultyName: currentUser?.name || 'Faculty Coordinator',
    });

    setRemindingId('');
    setReminderTarget(null);
    setReminderMessage('');

    if (res.status === 'success') {
      showToast(res.message || `Reminder email sent to ${studentEmail}.`);
    } else {
      showToast(res.message || 'Could not send reminder email.');
    }
  };

  const handleFacultyUpload = async (e) => {
    e.preventDefault();
    if (!facForm.title.trim()) return;

    setIsUploadingFac(true);
    try {
      let fileBase64 = '';
      let mimeType = 'application/pdf';

      if (facFileObj) {
        fileBase64 = await fileToBase64(facFileObj);
        mimeType = facFileObj.type || 'application/pdf';
      }

      const res = await uploadFacultyDocument({
        facultyName: currentUser?.name || 'CSE Faculty',
        facultyId: currentUser?.identifier || 'FAC-CSE-09',
        facultyEmail: currentUser?.email || '',
        academicYear: facForm.academicYear,
        semester: facForm.semester,
        category: facForm.category,
        title: facForm.title.trim(),
        details: facForm.details,
        externalLink: facForm.externalLink.trim(),
        fileName:
          facForm.fileName ||
          `${facForm.category.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`,
        fileBase64,
        mimeType,
      });

      if (res.status === 'success' && res.record) {
        setFacultyDocs((prev) => [res.record, ...prev]);
        setFacForm((prev) => ({
          ...prev,
          title: '',
          externalLink: '',
          fileName: '',
        }));
        setFacFileObj(null);
        setFacCategoryFilter('ALL');
        showToast(`Saved to Drive (${res.record.folderPath}) & logged to FacultyDashboard Sheet!`);
      } else {
        showToast(res.message || 'Upload failed. Check facultySheetApi.js URL.');
      }
    } catch {
      showToast('Error preparing faculty file for upload.');
    } finally {
      setIsUploadingFac(false);
    }
  };

  const handleDeleteFacultyDoc = async (id) => {
    const prev = [...facultyDocs];
    setFacultyDocs((curr) => curr.filter((item) => item.id !== id));
    const res = await deleteFacultyDocument(id);
    if (res.status === 'success') {
      showToast('Faculty record removed from Google Sheet.');
    } else {
      setFacultyDocs(prev);
      showToast(res.message || 'Could not delete record.');
    }
  };

  const uniqueCategories = [
    'ALL',
    ...new Set(studentRecords.map((r) => r.category).filter(Boolean)),
  ];

  const q = searchQuery.trim().toLowerCase();
  const filteredRecords = studentRecords.filter((item) => {
    const matchesYear =
      selectedYear === 'ALL' ||
      normalizeAY(item.academicYear) === normalizeAY(selectedYear);
    const matchesStatus =
      q.length > 0 || statusFilter === 'ALL' || item.status === statusFilter;
    const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
    const matchesSearch =
      q.length === 0 ||
      [
        item.title,
        item.studentName,
        item.studentPrn,
        item.studentEmail,
        item.email,
        item.category,
        item.organization,
        item.achievementType,
        item.semester,
        item.id,
        item.fileName,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));

    return matchesYear && matchesStatus && matchesCat && matchesSearch;
  });

  const fq = facSearchQuery.trim().toLowerCase();
  const filteredFacultyDocs = facultyDocs.filter((item) => {
    const matchesYear =
      selectedYear === 'ALL' ||
      normalizeAY(item.academicYear) === normalizeAY(selectedYear);
    const matchesCat = facCategoryFilter === 'ALL' || item.category === facCategoryFilter;
    const matchesSearch =
      fq.length === 0 ||
      [item.title, item.category, item.details, item.semester, item.fileName, item.id]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(fq));

    return matchesYear && matchesCat && matchesSearch;
  });

  const totalCount = studentRecords.length;
  const pendingCount = studentRecords.filter((s) => s.status === 'Pending').length;
  const approvedCount = studentRecords.filter((s) => s.status === 'Approved').length;
  const revisionCount = studentRecords.filter((s) => s.status === 'Revision Needed').length;

  const visibleIds = filteredRecords.map((r) => r.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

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
          <Clock className="h-3.5 w-3.5 text-[#FF6848]" /> Pending Review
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
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-[#17645F] px-4 py-3 text-xs font-extrabold text-[#F3EEE8] shadow-xl border border-white/15">
          <CheckCircle2 className="h-4 w-4 text-[#FF6848] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <section className="rounded-3xl bg-gradient-to-r from-[#17645F] to-[#0F4743] p-6 sm:p-8 text-[#F3EEE8] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FF6848] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                Faculty Verification & NAAC Desk
              </span>
              <span className="rounded-full bg-[#FAF7F2]/15 px-3 py-1 text-xs font-bold text-[#F3EEE8]">
                ID: {currentUser?.identifier || 'FAC-CSE-09'}
              </span>
              <button
                onClick={onBackHome}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/10 px-3 py-1 text-xs font-bold text-[#F3EEE8] hover:bg-[#FAF7F2]/20 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Public Home
              </button>
            </div>

            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
              Welcome, {currentUser?.name || 'Prof. CSE Faculty'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#F3EEE8]/80">
              {currentUser?.semesterOrDesig || 'Assistant Professor'} • Department of CSE (IoT, Cyber Security & Blockchain Technology)
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-white">{totalCount}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">Student Docs</p>
            </div>
            <div className="rounded-2xl bg-[#FFF0EC] px-4 py-3 text-[#FF6848]">
              <p className="text-2xl font-black">{pendingCount}</p>
              <p className="text-[11px] font-bold">Awaiting Review</p>
            </div>
            <div className="rounded-2xl bg-[#E6F0EF] px-4 py-3 text-[#17645F]">
              <p className="text-2xl font-black">{approvedCount}</p>
              <p className="text-[11px] font-bold">Verified</p>
            </div>
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-amber-300">{facultyDocs.length}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">My Portfolio</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
          <button
            onClick={() => setActiveTab('VERIFICATION')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'VERIFICATION'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>Student Verification Queue ({pendingCount} Pending)</span>
          </button>

          <button
            onClick={() => setActiveTab('MY_DOCS')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'MY_DOCS'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            <FileCheck2 className="h-4 w-4" />
            <span>My Faculty Portfolio (29 Categories • {facultyDocs.length})</span>
          </button>
        </div>
      </section>

      {activeTab === 'VERIFICATION' && (
        <section className="mt-8 rounded-3xl bg-[#FAF7F2] p-6 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)] border border-[#17645F]/15">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#17645F]">
                Student Submissions Verification Desk
              </h3>
              <p className="text-xs text-[#17645F]/70">
                Inspect Drive proofs, bulk approve valid certificates for NAAC/NBA, send email alerts & reminders
              </p>
            </div>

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

          <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#17645F]/10 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_TABS.map((tab) => {
                const count =
                  tab === 'ALL'
                    ? totalCount
                    : tab === 'Pending'
                    ? pendingCount
                    : tab === 'Approved'
                    ? approvedCount
                    : revisionCount;
                const isActive = q.length === 0 && statusFilter === tab;
                return (
                  <button
                    key={tab}
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter(tab);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#FF6848] text-white shadow-xs'
                        : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#17645F]/10'
                    }`}
                  >
                    <span>{tab === 'Revision Needed' ? 'Needs Fix' : tab}</span>
                    <span
                      className={`rounded-full px-1.5 text-[10px] ${
                        isActive ? 'bg-white/25 text-white' : 'bg-[#17645F]/10 text-[#17645F]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <div className="relative inline-flex items-center">
                <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6848]" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-1.5 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 cursor-pointer"
                >
                  {uniqueCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
              <input
                type="text"
                placeholder="Search student name, email, PRN, title..."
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

          {/* Bulk Approval Queue Action Bar */}
          {filteredRecords.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E6F0EF] px-4 py-3 border border-[#17645F]/15">
              <button
                type="button"
                onClick={() => handleToggleSelectAll(filteredRecords)}
                className="inline-flex items-center gap-2 text-xs font-extrabold text-[#17645F] cursor-pointer"
              >
                {allVisibleSelected ? (
                  <CheckSquare className="h-4 w-4 text-[#FF6848]" />
                ) : (
                  <Square className="h-4 w-4 text-[#17645F]" />
                )}
                <span>
                  {allVisibleSelected ? 'Deselect All' : 'Select All'} ({filteredRecords.length} shown)
                </span>
              </button>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-[#17645F]">
                    {selectedIds.length} selected:
                  </span>
                  <button
                    type="button"
                    disabled={isBulkProcessing}
                    onClick={() => handleBulkVerify('Approved')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#124E4A] disabled:opacity-60 cursor-pointer"
                  >
                    {isBulkProcessing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Bulk Approve & Email</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBulkProcessing}
                    onClick={() => handleBulkVerify('Revision Needed')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-amber-600 disabled:opacity-60 cursor-pointer"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Bulk Request Fix & Email</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 space-y-4">
            {isLoading ? (
              <div className="rounded-2xl bg-[#F3EEE8] p-12 text-center border border-[#17645F]/10">
                <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#17645F]" />
                <p className="mt-2 text-xs font-bold text-[#17645F]">
                  Fetching student submissions from Google Sheet...
                </p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-dashed border-[#17645F]/20">
                <FileCheck2 className="mx-auto h-8 w-8 text-[#17645F]/40" />
                <p className="mt-2 text-sm font-bold text-[#17645F]">
                  No student submissions match the current filter.
                </p>
                <button
                  onClick={() => {
                    setStatusFilter('ALL');
                    setCategoryFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-3 rounded-xl bg-[#17645F] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  View All Submissions
                </button>
              </div>
            ) : (
              filteredRecords.map((doc) => {
                const isSelected = selectedIds.includes(doc.id);
                const studentEmail = doc.studentEmail || doc.email || '';

                return (
                  <div
                    key={doc.id}
                    className={`rounded-2xl bg-[#F3EEE8] p-5 border transition-all ${
                      isSelected
                        ? 'border-[#FF6848] ring-2 ring-[#FF6848]/20'
                        : 'border-[#17645F]/10 hover:border-[#17645F]/30'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectDoc(doc.id)}
                          className="mt-0.5 shrink-0 cursor-pointer"
                          aria-label={`Select ${doc.title}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="h-5 w-5 text-[#FF6848]" />
                          ) : (
                            <Square className="h-5 w-5 text-[#17645F]/45 hover:text-[#17645F]" />
                          )}
                        </button>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-[#F3EEE8]">
                              {doc.academicYear}
                            </span>
                            <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848] border border-[#FF6848]/20">
                              {doc.category}
                            </span>
                            <span className="rounded-md bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#17645F] border border-[#17645F]/15">
                              {doc.studentName || 'Student'} ({doc.studentPrn || 'PRN'})
                            </span>
                            {studentEmail && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F0EF] px-2 py-0.5 text-[10px] font-bold text-[#17645F]">
                                <Mail className="h-3 w-3 text-[#FF6848]" /> {studentEmail}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-[#17645F]/60">
                              {doc.semester} • {doc.id}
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
                      </div>

                      <div className="shrink-0">{getStatusBadge(doc.status)}</div>
                    </div>

                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#FAF7F2] p-3 text-xs border border-[#17645F]/10">
                      <MessageSquare className="h-4 w-4 text-[#FF6848] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-[#17645F]">Verification Note: </span>
                        <span className="text-[#17645F]/80">{doc.remarks}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#17645F]/10 pt-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-bold text-[#17645F]">
                        <FileText className="h-4 w-4 text-[#FF6848]" />
                        <span>{doc.fileName}</span>
                        {doc.folderPath && (
                          <span className="rounded bg-[#17645F]/10 px-2 py-0.5 text-[10px]">
                            {doc.folderPath}
                          </span>
                        )}
                        <span className="text-[#17645F]/50">• {doc.uploadedOn}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> Inspect Proof
                        </button>

                        <button
                          onClick={() => openReminderModal(doc)}
                          disabled={remindingId === doc.id || !studentEmail}
                          title={
                            studentEmail
                              ? `Send reminder to ${studentEmail}`
                              : 'No login email saved for this student'
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EF] px-3 py-1.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 hover:bg-[#FF6848] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5" /> Remind
                        </button>

                        <button
                          onClick={() => openVerificationModal(doc, 'Approved')}
                          disabled={updatingId === doc.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>

                        <button
                          onClick={() => openVerificationModal(doc, 'Revision Needed')}
                          disabled={updatingId === doc.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-amber-600 transition-colors cursor-pointer"
                        >
                          <AlertCircle className="h-3.5 w-3.5" /> Request Fix
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {activeTab === 'MY_DOCS' && (
        <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)] sticky top-24">
              <div className="flex items-center gap-3 border-b border-[#17645F]/10 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6848] text-white">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#17645F]">
                    Add to My Faculty Portfolio
                  </h3>
                  <p className="text-xs text-[#17645F]/70">
                    Saves to Drive (AY → Faculty Category) & Sheet
                  </p>
                </div>
              </div>

              <form onSubmit={handleFacultyUpload} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                      Academic Year
                    </label>
                    <select
                      value={facForm.academicYear}
                      onChange={(e) => setFacForm({ ...facForm, academicYear: e.target.value })}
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
                      Semester / Term
                    </label>
                    <select
                      value={facForm.semester}
                      onChange={(e) => setFacForm({ ...facForm, semester: e.target.value })}
                      className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                    >
                      <option>Odd Sem (Sem 3/5/7)</option>
                      <option>Even Sem (Sem 4/6/8)</option>
                      <option>Annual / Full AY</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Documentation Category (1–29)
                  </label>
                  <select
                    value={facForm.category}
                    onChange={(e) => handleFacCategoryChange(e.target.value)}
                    className="w-full rounded-xl bg-[#17645F] px-3 py-2.5 text-xs font-bold text-[#F3EEE8] focus:outline-none focus:ring-2 focus:ring-[#FF6848]"
                  >
                    {FACULTY_DOC_CATEGORIES.map((item) => (
                      <option
                        key={item.sr}
                        value={item.category}
                        className="bg-[#FAF7F2] text-[#17645F] font-semibold"
                      >
                        {item.sr}. {item.category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-[#E6F0EF] px-3 py-2 text-[11px] font-bold text-[#17645F] border border-[#17645F]/15">
                  <FolderOpen className="h-4 w-4 text-[#FF6848] shrink-0" />
                  <span className="truncate">
                    Folder: <strong>{facForm.academicYear}</strong> / Faculty -{' '}
                    <strong>{facForm.category}</strong>
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Document / Subject / Event Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Sem 6 Cryptography Course File / IEEE Paper"
                    value={facForm.title}
                    onChange={(e) => setFacForm({ ...facForm, title: e.target.value })}
                    className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Required Records / Criterion Details
                  </label>
                  <input
                    type="text"
                    required
                    value={facForm.details}
                    onChange={(e) => setFacForm({ ...facForm, details: e.target.value })}
                    className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    NAAC / NBA Sheet or Verification Link (Optional)
                  </label>
                  <div className="relative">
                    <Link2 className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                    <input
                      type="url"
                      placeholder="https://docs.google.com/spreadsheets/..."
                      value={facForm.externalLink}
                      onChange={(e) => setFacForm({ ...facForm, externalLink: e.target.value })}
                      className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Attach Document (PDF / DOCX / XLSX / Image)
                  </label>
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#17645F]/25 bg-[#F3EEE8]/70 p-4 text-center hover:border-[#FF6848] transition-colors cursor-pointer">
                    <FileText className="h-6 w-6 text-[#FF6848]" />
                    <span className="mt-1.5 text-xs font-bold text-[#17645F]">
                      {facForm.fileName || 'Click to choose PDF, Course File or Certificate'}
                    </span>
                    <span className="text-[10px] text-[#17645F]/60 mt-0.5">
                      Saves inside {facForm.academicYear} → Faculty - {facForm.category}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setFacFileObj(file);
                          setFacForm({ ...facForm, fileName: file.name });
                        }
                      }}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isUploadingFac}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6848] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md hover:bg-[#E85535] disabled:opacity-60 cursor-pointer"
                >
                  {isUploadingFac ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving to Drive & Sheet...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      <span>Save to Faculty Portfolio</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
                <div>
                  <h3 className="text-lg font-extrabold text-[#17645F]">
                    My Faculty Portfolio & NAAC/NBA Archive
                  </h3>
                  <p className="text-xs text-[#17645F]/70">
                    Year-wise repository across all 29 academic, research & accreditation categories
                  </p>
                </div>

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

              <div className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_FACULTY_PILLS.map((pill) => (
                      <button
                        key={pill}
                        onClick={() => setFacCategoryFilter(pill)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                          facCategoryFilter === pill
                            ? 'bg-[#17645F] text-[#F3EEE8] shadow-xs'
                            : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#E6F0EF]'
                        }`}
                      >
                        {pill === 'NAAC/NBA Sheet with Link' ? 'NAAC/NBA Link' : pill}
                      </button>
                    ))}

                    <div className="relative inline-flex items-center">
                      <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6848]" />
                      <select
                        value={facCategoryFilter}
                        onChange={(e) => setFacCategoryFilter(e.target.value)}
                        className="rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-1.5 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 cursor-pointer max-w-[220px]"
                      >
                        <option value="ALL">All 29 Categories...</option>
                        {FACULTY_DOC_CATEGORIES.map((item) => (
                          <option key={item.sr} value={item.category}>
                            {item.sr}. {item.category}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="relative w-full md:w-60 shrink-0">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                    <input
                      type="text"
                      placeholder="Search my portfolio..."
                      value={facSearchQuery}
                      onChange={(e) => setFacSearchQuery(e.target.value)}
                      className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-8 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                    />
                    {facSearchQuery && (
                      <button
                        onClick={() => setFacSearchQuery('')}
                        className="absolute right-2.5 top-2.5 text-[#17645F]/50 hover:text-[#FF6848] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] font-bold text-[#17645F]/70 bg-[#F3EEE8]/70 px-3.5 py-2 rounded-xl border border-[#17645F]/10">
                  <span>
                    Year: <strong className="text-[#17645F]">{selectedYear}</strong> • Category:{' '}
                    <strong className="text-[#17645F]">{facCategoryFilter}</strong>
                  </span>
                  <span>
                    Showing <strong className="text-[#FF6848]">{filteredFacultyDocs.length}</strong> of{' '}
                    {facultyDocs.length} records
                  </span>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {isLoadingFacDocs ? (
                  <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-[#17645F]/10">
                    <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#17645F]" />
                    <p className="mt-2 text-xs font-bold text-[#17645F]">
                      Loading your records from FacultyDashboard Sheet...
                    </p>
                  </div>
                ) : filteredFacultyDocs.length === 0 ? (
                  <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-dashed border-[#17645F]/20">
                    <FileCheck2 className="mx-auto h-8 w-8 text-[#17645F]/40" />
                    <p className="mt-2 text-sm font-bold text-[#17645F]">
                      No faculty documents found for this year or category.
                    </p>
                    <p className="text-xs text-[#17645F]/65 mt-0.5">
                      Use the form on the left to upload records into your year-wise Drive folders.
                    </p>
                  </div>
                ) : (
                  filteredFacultyDocs.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#F3EEE8] p-5 border border-[#17645F]/10 hover:border-[#17645F]/30 transition-all"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                            {item.academicYear}
                          </span>
                          <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848] border border-[#FF6848]/20">
                            {item.category}
                          </span>
                          <span className="text-[11px] font-bold text-[#17645F]/60">
                            {item.semester} • {item.id}
                          </span>
                        </div>
                      </div>

                      <h4 className="mt-2 text-base font-extrabold text-[#17645F]">{item.title}</h4>
                      <p className="mt-1 text-xs font-semibold text-[#17645F]/80">
                        Required Record: <span className="font-bold">{item.details}</span>
                      </p>

                      {item.externalLink && (
                        <div className="mt-2.5">
                          <a
                            href={item.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6F0EF] px-3 py-1.5 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Open Linked NAAC / NBA / External Sheet
                          </a>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#17645F]/10 pt-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2 font-bold text-[#17645F]">
                          <FileText className="h-4 w-4 text-[#FF6848]" />
                          <span>{item.fileName}</span>
                          {item.folderPath && (
                            <span className="rounded bg-[#17645F]/10 px-2 py-0.5 text-[10px]">
                              {item.folderPath}
                            </span>
                          )}
                          <span className="text-[#17645F]/50">• {item.uploadedOn}</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.fileUrl && (
                            <>
                              <button
                                onClick={() => setPreviewDoc(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" /> Preview
                              </button>
                              <a
                                href={item.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                              >
                                <Download className="h-3.5 w-3.5" /> Open Drive File
                              </a>
                            </>
                          )}

                          <button
                            onClick={() => handleDeleteFacultyDoc(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FFF0EC] px-3 py-1.5 text-xs font-bold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-[#FAF7F2] p-6 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setPreviewDoc(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                {previewDoc.studentName
                  ? `${previewDoc.studentName} (${previewDoc.studentPrn})`
                  : `${previewDoc.academicYear} • ${previewDoc.category}`}
              </span>
              {previewDoc.status && getStatusBadge(previewDoc.status)}
            </div>

            <h3 className="mt-2 text-lg font-black text-[#17645F]">{previewDoc.title}</h3>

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
                No Google Drive URL attached to this record ({previewDoc.fileName}).
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {previewDoc.fileUrl && (
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-4 py-2 text-xs font-extrabold text-[#17645F]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open in Drive
                </a>
              )}
              {previewDoc.studentPrn && (
                <button
                  onClick={() => {
                    const target = previewDoc;
                    setPreviewDoc(null);
                    openVerificationModal(target, 'Approved');
                  }}
                  className="rounded-xl bg-[#17645F] px-4 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  Approve Record
                </button>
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

      {remarkTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F2] p-6 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setRemarkTarget(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <span
              className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${
                remarkActionStatus === 'Approved'
                  ? 'bg-[#E6F0EF] text-[#17645F]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {remarkActionStatus === 'Approved' ? 'Verify & Approve' : 'Request Revision'}
            </span>

            <h3 className="mt-2 text-base font-black text-[#17645F]">
              {remarkTarget.title}
            </h3>
            <p className="text-xs text-[#17645F]/75">
              Student: {remarkTarget.studentName} ({remarkTarget.studentPrn})
            </p>
            {(remarkTarget.studentEmail || remarkTarget.email) && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#17645F]">
                <Mail className="h-3.5 w-3.5 text-[#FF6848]" />
                Email alert will go to: {remarkTarget.studentEmail || remarkTarget.email}
              </p>
            )}

            <form onSubmit={handleConfirmVerification} className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Faculty Remarks (Saved to Sheet & Emailed to Student)
                </label>
                <textarea
                  rows={3}
                  required
                  value={remarkText}
                  onChange={(e) => setRemarkText(e.target.value)}
                  className="w-full rounded-xl bg-[#F3EEE8] p-3 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRemarkTarget(null)}
                  className="rounded-xl bg-[#F3EEE8] px-4 py-2 text-xs font-bold text-[#17645F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingId === remarkTarget.id}
                  className={`rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-md cursor-pointer ${
                    remarkActionStatus === 'Approved'
                      ? 'bg-[#17645F] hover:bg-[#124E4A]'
                      : 'bg-amber-500 hover:bg-amber-600'
                  }`}
                >
                  {updatingId === remarkTarget.id
                    ? 'Saving & Emailing...'
                    : `Confirm ${remarkActionStatus}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reminderTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF7F2] p-6 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              onClick={() => setReminderTarget(null)}
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#17645F]/10 text-[#17645F] hover:bg-[#FF6848] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="rounded-full bg-[#E6F0EF] px-3 py-1 text-[10px] font-extrabold uppercase text-[#17645F]">
              Student Reminder Email
            </span>

            <h3 className="mt-2 text-base font-black text-[#17645F]">
              Send Reminder to {reminderTarget.studentName}
            </h3>
            <p className="text-xs font-semibold text-[#17645F]/75 inline-flex items-center gap-1.5 mt-0.5">
              <Mail className="h-3.5 w-3.5 text-[#FF6848]" />
              To: {reminderTarget.studentEmail || reminderTarget.email}
            </p>

            <form onSubmit={handleSendReminder} className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Reminder Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  className="w-full rounded-xl bg-[#F3EEE8] p-3 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReminderTarget(null)}
                  className="rounded-xl bg-[#F3EEE8] px-4 py-2 text-xs font-bold text-[#17645F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={remindingId === reminderTarget.id}
                  className="rounded-xl bg-[#FF6848] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#E85535] disabled:opacity-60 cursor-pointer"
                >
                  {remindingId === reminderTarget.id ? 'Sending...' : 'Send Email Reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default FacultyDashboard;