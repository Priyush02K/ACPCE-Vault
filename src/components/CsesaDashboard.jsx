import React, { useState } from 'react';
import {
  Users,
  Calendar,
  ArrowLeft,
  Plus,
  FileText,
  Sparkles,
  CheckCircle2,
  Trash2,
  Megaphone,
  Search,
  X,
  FolderOpen,
  Link2,
  UploadCloud,
  ExternalLink,
  ShieldCheck,
  Camera,
  Wallet,
  ClipboardList,
  Download,
} from 'lucide-react';

const CSESA_CATEGORY_GROUPS = {
  '1. Community Formation & Administration': {
    shortLabel: 'Admin & Formation',
    icon: ShieldCheck,
    items: [
      'CSESA Community Formation Report',
      'CSESA Constitution / Rules & Regulations',
      'CSESA Vision and Mission',
      'CSESA Organizational Structure',
      'Core Committee Members List',
      'Faculty Coordinator Details',
      'Student Council Formation',
      'Appointment Letters',
      'Roles and Responsibilities',
      'Previous Year Committee Details',
      'Handover and Takeover Documents',
      'Annual Action Plan',
    ],
  },
  '2. Event Documentation': {
    shortLabel: 'Event Docs',
    icon: ClipboardList,
    items: [
      'Event Proposal',
      'Event Permission Letter',
      'Event Approval Letter',
      'Event Report',
      'Event Schedule / Agenda',
      'Event Planning Document',
      'Event Budget',
      'Event Feedback Form',
      'Event Participation Details',
      'Event Outcome Report',
      'Certificate Samples',
      'Event Completion Report',
    ],
  },
  '3. Marketing & Publicity': {
    shortLabel: 'Marketing',
    icon: Megaphone,
    items: [
      'Event Flyers',
      'Posters',
      'Social Media Creatives',
      'Instagram Post Links',
      'Instagram Story Designs',
      'WhatsApp Invitation Messages',
      'Event Brochures',
      'Banners',
      'Promotional Videos',
      'Event Invitation Letters',
    ],
  },
  '4. Attendance & Participation Records': {
    shortLabel: 'Attendance',
    icon: Users,
    items: [
      'Student Attendance Sheets',
      'Volunteer Attendance',
      'Participant Registration List',
      'Workshop Attendance',
    ],
  },
  '5. Photography & Media Collection': {
    shortLabel: 'Media & Photos',
    icon: Camera,
    items: [
      'Google Photos Album Links',
      'Google Drive Photo Links',
      'Event Videos',
      'Event Highlights',
      'Guest Photographs',
      'Workshop Photographs',
      'Behind-the-Scenes Photos',
      'CSESA Team Photos',
      'Annual Event Memories',
    ],
  },
  '6. Financial Documentation': {
    shortLabel: 'Finance',
    icon: Wallet,
    items: [
      'Event Budget Proposal',
      'Expense Statements',
      'Bills and Receipts',
      'Sponsorship Details',
      'Sponsorship Letters',
      'Fund Utilization Report',
      'Payment Records',
      'Financial Year Summary',
    ],
  },
};

const GROUP_NAMES = Object.keys(CSESA_CATEGORY_GROUPS);

const DEFAULT_ACADEMIC_YEARS = [
  'AY 2026-27',
  'AY 2025-26',
  'AY 2024-25',
  'AY 2023-24',
  'AY 2022-23',
];

const MAX_UPLOAD_MB = 5;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const STORAGE_KEY = 'deptdocs_csesa_documents';

function loadInitialDocs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

const CsesaDashboard = ({
  currentUser,
  selectedYear,
  setSelectedYear,
  academicYears = DEFAULT_ACADEMIC_YEARS,
  onBackHome,
}) => {
  const [documents, setDocuments] = useState(() => loadInitialDocs());
  const [activeGroupTab, setActiveGroupTab] = useState('ALL');
  const [subCategoryFilter, setSubCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const [formData, setFormData] = useState({
    academicYear:
      selectedYear && selectedYear !== 'ALL'
        ? selectedYear
        : academicYears[0] || 'AY 2026-27',
    group: GROUP_NAMES[0],
    subCategory: CSESA_CATEGORY_GROUPS[GROUP_NAMES[0]].items[0],
    title: '',
    eventName: '',
    date: '',
    coordinator: currentUser?.name || '',
    externalLink: '',
    notes: '',
    fileName: '',
    fileUrl: '',
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const persistDocs = (updated) => {
    setDocuments(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const handleGroupChange = (newGroup) => {
    const firstItem = CSESA_CATEGORY_GROUPS[newGroup]?.items[0] || '';
    setFormData((prev) => ({
      ...prev,
      group: newGroup,
      subCategory: firstItem,
    }));
  };

  const handleFileChange = (file) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast(`File exceeds ${MAX_UPLOAD_MB} MB limit. Use a Google Drive link instead.`);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      fileName: file.name,
      fileUrl: URL.createObjectURL(file),
    }));
  };

  const handleAddDocument = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const newDoc = {
      id: `CSESA-${Math.floor(1000 + Math.random() * 9000)}`,
      academicYear: formData.academicYear,
      group: formData.group,
      subCategory: formData.subCategory,
      title: formData.title.trim(),
      eventName: formData.eventName.trim(),
      date: formData.date,
      coordinator: formData.coordinator.trim() || currentUser?.name || 'CSESA Lead',
      externalLink: formData.externalLink.trim(),
      notes: formData.notes.trim(),
      fileName: formData.fileName,
      fileUrl: formData.fileUrl,
      folderPath: `${formData.academicYear} / CSESA / ${formData.group} / ${formData.subCategory}`,
      uploadedBy: currentUser?.email || '',
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    persistDocs([newDoc, ...documents]);
    setFormData((prev) => ({
      ...prev,
      title: '',
      eventName: '',
      date: '',
      externalLink: '',
      notes: '',
      fileName: '',
      fileUrl: '',
    }));
    showToast(`Saved "${newDoc.title}" under ${newDoc.subCategory}.`);
  };

  const handleDeleteDoc = (id) => {
    persistDocs(documents.filter((item) => item.id !== id));
    showToast('Record removed from CSESA archive.');
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredDocs = documents.filter((doc) => {
    const matchesYear =
      selectedYear === 'ALL' || doc.academicYear === selectedYear;
    const matchesGroup =
      activeGroupTab === 'ALL' || doc.group === activeGroupTab;
    const matchesSub =
      subCategoryFilter === 'ALL' || doc.subCategory === subCategoryFilter;
    const matchesSearch =
      q.length === 0 ||
      [
        doc.title,
        doc.eventName,
        doc.group,
        doc.subCategory,
        doc.coordinator,
        doc.notes,
        doc.id,
        doc.fileName,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));

    return matchesYear && matchesGroup && matchesSub && matchesSearch;
  });

  const activeGroupSubItems =
    activeGroupTab !== 'ALL'
      ? CSESA_CATEGORY_GROUPS[activeGroupTab]?.items || []
      : [];

  return (
    <main className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6 lg:px-8 w-full relative">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl bg-[#17645F] px-4 py-3 text-xs font-extrabold text-[#F3EEE8] shadow-xl border border-white/15">
          <CheckCircle2 className="h-4 w-4 text-[#FF6848] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP CSESA BANNER */}
      <section className="rounded-3xl bg-gradient-to-r from-[#17645F] to-[#0F4743] p-6 sm:p-8 text-[#F3EEE8] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6848] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5" />
                CSESA Community Dashboard
              </span>
              {currentUser?.email && (
                <span className="rounded-full bg-[#FAF7F2]/15 px-3 py-1 text-xs font-bold text-[#F3EEE8]">
                  {currentUser.email}
                </span>
              )}
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/10 px-3 py-1 text-xs font-bold text-[#F3EEE8] hover:bg-[#FAF7F2]/20 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Public Home
              </button>
            </div>

            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
              Welcome, {currentUser?.name || 'CSESA Coordinator'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#F3EEE8]/80">
              CSE Student Association • 6 Documentation Modules across Administration, Events, Marketing, Attendance, Media & Finance
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-white">{documents.length}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">Total Records</p>
            </div>
            <div className="rounded-2xl bg-[#E6F0EF] px-4 py-3 text-[#17645F]">
              <p className="text-2xl font-black">{GROUP_NAMES.length}</p>
              <p className="text-[11px] font-bold">Core Modules</p>
            </div>
            <div className="rounded-2xl bg-[#FFF0EC] px-4 py-3 text-[#FF6848] col-span-2 sm:col-span-1">
              <p className="text-2xl font-black">{selectedYear}</p>
              <p className="text-[11px] font-bold">Active Year</p>
            </div>
          </div>
        </div>

        {/* 6 CATEGORY GROUP SUMMARY TABS */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={() => {
              setActiveGroupTab('ALL');
              setSubCategoryFilter('ALL');
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
              activeGroupTab === 'ALL'
                ? 'bg-[#FF6848] text-white shadow-md'
                : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
            }`}
          >
            All Modules ({documents.length})
          </button>

          {GROUP_NAMES.map((groupName) => {
            const meta = CSESA_CATEGORY_GROUPS[groupName];
            const IconComp = meta.icon;
            const count = documents.filter((d) => d.group === groupName).length;
            const isActive = activeGroupTab === groupName;

            return (
              <button
                key={groupName}
                type="button"
                onClick={() => {
                  setActiveGroupTab(groupName);
                  setSubCategoryFilter('ALL');
                  handleGroupChange(groupName);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FF6848] text-white shadow-md'
                    : 'bg-white/10 text-[#F3EEE8] hover:bg-white/20'
                }`}
              >
                <IconComp className="h-3.5 w-3.5" />
                <span>{meta.shortLabel}</span>
                <span className="rounded-full bg-black/20 px-1.5 text-[10px]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* MAIN WORKSPACE: UPLOAD FORM (LEFT) + ARCHIVE (RIGHT) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT: ADD DOCUMENT / LINK */}
        <div className="lg:col-span-4">
          <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)] sticky top-24">
            <div className="flex items-center gap-3 border-b border-[#17645F]/10 pb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6848] text-white">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#17645F]">
                  Upload CSESA Record
                </h3>
                <p className="text-xs text-[#17645F]/70">
                  Attach a file (max {MAX_UPLOAD_MB} MB) or external link
                </p>
              </div>
            </div>

            <form onSubmit={handleAddDocument} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Academic Year
                  </label>
                  <select
                    value={formData.academicYear}
                    onChange={(e) =>
                      setFormData({ ...formData, academicYear: e.target.value })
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
                    Date
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Main Section (1–6)
                </label>
                <select
                  value={formData.group}
                  onChange={(e) => handleGroupChange(e.target.value)}
                  className="w-full rounded-xl bg-[#17645F] px-3 py-2.5 text-xs font-bold text-[#F3EEE8] focus:outline-none focus:ring-2 focus:ring-[#FF6848]"
                >
                  {GROUP_NAMES.map((grp) => (
                    <option
                      key={grp}
                      value={grp}
                      className="bg-[#FAF7F2] text-[#17645F] font-semibold"
                    >
                      {grp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Document Subcategory
                </label>
                <select
                  value={formData.subCategory}
                  onChange={(e) =>
                    setFormData({ ...formData, subCategory: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-bold text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                >
                  {(CSESA_CATEGORY_GROUPS[formData.group]?.items || []).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#E6F0EF] px-3 py-2 text-[11px] font-bold text-[#17645F] border border-[#17645F]/15">
                <FolderOpen className="h-4 w-4 text-[#FF6848] shrink-0" />
                <span className="truncate">
                  {formData.academicYear} / {CSESA_CATEGORY_GROUPS[formData.group]?.shortLabel} /{' '}
                  <strong>{formData.subCategory}</strong>
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Document Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., CSESA Constitution 2026-27 / TechFest Flyer"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full rounded-xl bg-[#F3EEE8] px-3.5 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Event Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., CodeStorm 2026"
                    value={formData.eventName}
                    onChange={(e) =>
                      setFormData({ ...formData, eventName: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                    Coordinator
                  </label>
                  <input
                    type="text"
                    placeholder="Lead name"
                    value={formData.coordinator}
                    onChange={(e) =>
                      setFormData({ ...formData, coordinator: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3EEE8] px-3 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  External Link (Google Photos / Drive / Instagram / Video)
                </label>
                <div className="relative">
                  <Link2 className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                  <input
                    type="url"
                    placeholder="https://photos.google.com/... or https://instagram.com/..."
                    value={formData.externalLink}
                    onChange={(e) =>
                      setFormData({ ...formData, externalLink: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-3 py-2.5 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Attach File (PDF / DOCX / XLSX / Image / Video)
                </label>
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#17645F]/25 bg-[#F3EEE8]/70 p-4 text-center hover:border-[#FF6848] transition-colors cursor-pointer">
                  <FileText className="h-6 w-6 text-[#FF6848]" />
                  <span className="mt-1.5 text-xs font-bold text-[#17645F]">
                    {formData.fileName || 'Click to choose document or creative'}
                  </span>
                  <span className="text-[10px] text-[#17645F]/60 mt-0.5">
                    Max {MAX_UPLOAD_MB} MB • Use link above for large videos/albums
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.mp4"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#17645F]/80 mb-1">
                  Notes / WhatsApp Copy / Summary (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Short description, WhatsApp message text, or expense summary..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl bg-[#F3EEE8] p-3 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6848] py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-md hover:bg-[#E85535] transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Save CSESA Document</span>
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: ARCHIVE LIST & FILTERING */}
        <div className="lg:col-span-8">
          <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
              <div>
                <h3 className="text-lg font-extrabold text-[#17645F]">
                  {activeGroupTab === 'ALL' ? 'All CSESA Documentation' : activeGroupTab}
                </h3>
                <p className="text-xs text-[#17645F]/70">
                  {filteredDocs.length} record(s) found for {selectedYear}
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

            <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              {activeGroupTab !== 'ALL' ? (
                <select
                  value={subCategoryFilter}
                  onChange={(e) => setSubCategoryFilter(e.target.value)}
                  className="rounded-xl bg-[#F3EEE8] px-3 py-2 text-xs font-bold text-[#17645F] border border-[#17645F]/15 cursor-pointer"
                >
                  <option value="ALL">All Subcategories ({activeGroupSubItems.length})</option>
                  {activeGroupSubItems.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-xs font-bold text-[#17645F]/65">
                  Select a module tab above to filter by subcategory
                </div>
              )}

              <div className="relative w-full md:w-64 shrink-0">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#17645F]/50" />
                <input
                  type="text"
                  placeholder="Search title, event, category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl bg-[#F3EEE8] pl-8 pr-8 py-2 text-xs font-medium text-[#17645F] border border-[#17645F]/15 focus:outline-none focus:border-[#FF6848]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-[#17645F]/50 hover:text-[#FF6848] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {filteredDocs.length === 0 ? (
                <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-dashed border-[#17645F]/20">
                  <FolderOpen className="mx-auto h-8 w-8 text-[#17645F]/40" />
                  <p className="mt-2 text-sm font-bold text-[#17645F]">
                    No documents uploaded for this module yet.
                  </p>
                  <p className="text-xs text-[#17645F]/65 mt-0.5">
                    Use the upload form on the left to add files or external links.
                  </p>
                </div>
              ) : (
                filteredDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl bg-[#F3EEE8] p-5 border border-[#17645F]/10 hover:border-[#17645F]/30 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#17645F] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                          {doc.academicYear}
                        </span>
                        <span className="rounded-md bg-[#FFF0EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#FF6848] border border-[#FF6848]/20">
                          {doc.subCategory}
                        </span>
                        <span className="text-[11px] font-bold text-[#17645F]/60">
                          {doc.id} {doc.date ? `• ${doc.date}` : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FFF0EC] px-2.5 py-1 text-xs font-bold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>

                    <h4 className="mt-2 text-base font-extrabold text-[#17645F]">
                      {doc.title}
                    </h4>
                    <p className="mt-1 text-xs font-semibold text-[#17645F]/80">
                      {doc.eventName ? `Event: ${doc.eventName} • ` : ''}
                      Coordinator: <strong>{doc.coordinator}</strong>
                    </p>

                    {doc.notes && (
                      <p className="mt-2 rounded-xl bg-[#FAF7F2] p-3 text-xs text-[#17645F]/80 border border-[#17645F]/10">
                        {doc.notes}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#17645F]/10 pt-3 text-xs">
                      <span className="text-[11px] font-bold text-[#17645F]/65 truncate">
                        {doc.fileName || doc.folderPath}
                      </span>

                      <div className="flex flex-wrap gap-2">
                        {doc.externalLink && (
                          <a
                            href={doc.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#E6F0EF] px-3 py-1.5 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> Open Link
                          </a>
                        )}
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            download={doc.fileName}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                          >
                            <Download className="h-3.5 w-3.5" /> File
                          </a>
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
    </main>
  );
};

export default CsesaDashboard;