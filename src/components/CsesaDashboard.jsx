import React, { useState, useEffect, useMemo } from 'react';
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
  Loader2,
  Eye,
  Printer,
  FileSpreadsheet,
  Layers,
} from 'lucide-react';
import {
  fileToBase64,
  uploadCsesaDocument,
  fetchCsesaDocuments,
  deleteCsesaDocument,
} from './services/csesaSheetApi';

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

// One-click shortcuts when working inside a specific Event Pack
const EVENT_QUICK_SLOTS = [
  {
    label: 'Event Report',
    group: '2. Event Documentation',
    subCategory: 'Event Report',
  },
  {
    label: 'Event Flyer',
    group: '3. Marketing & Publicity',
    subCategory: 'Event Flyers',
  },
  {
    label: 'Attendance Sheet',
    group: '4. Attendance & Participation Records',
    subCategory: 'Student Attendance Sheets',
  },
  {
    label: 'Google Drive Photos',
    group: '5. Photography & Media Collection',
    subCategory: 'Google Drive Photo Links',
  },
  {
    label: 'Google Photos Album',
    group: '5. Photography & Media Collection',
    subCategory: 'Google Photos Album Links',
  },
  {
    label: 'Bills & Receipts',
    group: '6. Financial Documentation',
    subCategory: 'Bills and Receipts',
  },
  {
    label: 'Event Proposal',
    group: '2. Event Documentation',
    subCategory: 'Event Proposal',
  },
  {
    label: 'Certificate Samples',
    group: '2. Event Documentation',
    subCategory: 'Certificate Samples',
  },
];

const GROUP_NAMES = Object.keys(CSESA_CATEGORY_GROUPS);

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

const getEmbedPreviewUrl = (url) => {
  if (!url) return '';
  if (url.includes('drive.google.com') && url.includes('/view')) {
    return url.replace('/view', '/preview');
  }
  return url;
};

const isImageUrl = (name = '', url = '') =>
  /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name) ||
  /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(url);

const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

const MAX_UPLOAD_MB = 5;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

const CsesaDashboard = ({
  currentUser,
  selectedYear,
  setSelectedYear,
  academicYears = DEFAULT_ACADEMIC_YEARS,
  onBackHome,
}) => {
  const [documents, setDocuments] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [selectedFileObj, setSelectedFileObj] = useState(null);

  const [activeGroupTab, setActiveGroupTab] = useState('ALL');
  const [subCategoryFilter, setSubCategoryFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);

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
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 4000);
  };

  // Sync form academicYear when global selectedYear changes
  useEffect(() => {
    if (selectedYear && selectedYear !== 'ALL') {
      setFormData((prev) => ({ ...prev, academicYear: selectedYear }));
    } else if (
      academicYears.length > 0 &&
      !academicYears.includes(formData.academicYear)
    ) {
      setFormData((prev) => ({ ...prev, academicYear: academicYears[0] }));
    }
  }, [selectedYear, academicYears, formData.academicYear]);

  // Fetch all CSESA documents from Google Sheets on mount
  useEffect(() => {
    let active = true;

    const loadCsesaDocs = async () => {
      setIsLoadingDocs(true);
      const res = await fetchCsesaDocuments();
      if (!active) return;

      if (res.status === 'success' && Array.isArray(res.records)) {
        setDocuments(res.records);
      } else if (res.message) {
        showToast(res.message);
      }
      setIsLoadingDocs(false);
    };

    loadCsesaDocs();
    return () => {
      active = false;
    };
  }, []);

  const handleGroupChange = (newGroup) => {
    const firstItem = CSESA_CATEGORY_GROUPS[newGroup]?.items[0] || '';
    setFormData((prev) => ({
      ...prev,
      group: newGroup,
      subCategory: firstItem,
    }));
  };

  const handleSelectChecklistSubCategory = (groupName, subCategory) => {
    setActiveGroupTab(groupName);
    setSubCategoryFilter(subCategory);
    setFormData((prev) => ({
      ...prev,
      academicYear: selectedYear !== 'ALL' ? selectedYear : prev.academicYear,
      group: groupName,
      subCategory,
    }));
  };

  // Pre-fill the upload form for a specific Event + Document Slot
  const handleQuickAddForEvent = (eventNameValue, slot) => {
    setFormData((prev) => ({
      ...prev,
      academicYear: selectedYear !== 'ALL' ? selectedYear : prev.academicYear,
      eventName: eventNameValue,
      group: slot.group,
      subCategory: slot.subCategory,
      title: `${eventNameValue} — ${slot.subCategory}`,
    }));
    showToast(`Ready to upload "${slot.subCategory}" for ${eventNameValue}.`);
    const formEl = document.getElementById('csesa-upload-form');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleFileChange = (file) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setSelectedFileObj(null);
      setFormData((prev) => ({ ...prev, fileName: '' }));
      showToast(`File exceeds ${MAX_UPLOAD_MB} MB limit. Use a Google Drive link instead.`);
      return;
    }
    setSelectedFileObj(file);
    setFormData((prev) => ({
      ...prev,
      fileName: file.name,
    }));
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    setIsUploading(true);
    try {
      let fileBase64 = '';
      let mimeType = 'application/octet-stream';

      if (selectedFileObj) {
        fileBase64 = await fileToBase64(selectedFileObj);
        mimeType = selectedFileObj.type || 'application/octet-stream';
      }

      const res = await uploadCsesaDocument({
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
        fileBase64,
        mimeType,
        uploadedBy: currentUser?.email || '',
      });

      if (res.status === 'success' && res.record) {
        setDocuments((prev) => [res.record, ...prev]);
        setFormData((prev) => ({
          ...prev,
          title: '',
          date: '',
          externalLink: '',
          notes: '',
          fileName: '',
          // Keep eventName if user is actively uploading multiple docs for the same event
          eventName: eventFilter !== 'ALL' ? eventFilter : '',
        }));
        setSelectedFileObj(null);
        showToast(
          `Saved to Drive (${res.record.folderPath}) & CsesaDashboard Sheet!`
        );
      } else {
        showToast(res.message || 'Upload failed. Check csesaSheetApi.js URL.');
      }
    } catch {
      showToast('Error preparing file for upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDoc = async (id) => {
    const previous = [...documents];
    setDeletingId(id);
    setDocuments((curr) => curr.filter((item) => item.id !== id));

    const res = await deleteCsesaDocument(id);
    setDeletingId('');

    if (res.status === 'success') {
      showToast('Record removed from CsesaDashboard Google Sheet.');
    } else {
      setDocuments(previous);
      showToast(res.message || 'Could not delete record.');
    }
  };

  // Scope documents by selected Academic Year
  const yearScopedDocs = useMemo(
    () =>
      documents.filter(
        (doc) =>
          selectedYear === 'ALL' ||
          normalizeAY(doc.academicYear) === normalizeAY(selectedYear)
      ),
    [documents, selectedYear]
  );

  // Unique Event Names inside the selected Academic Year
  const uniqueEvents = useMemo(() => {
    const set = new Set();
    yearScopedDocs.forEach((doc) => {
      const name = String(doc.eventName || '').trim();
      if (name) set.add(name);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [yearScopedDocs]);

  // Reset eventFilter if the selected event doesn't exist in the newly selected AY
  useEffect(() => {
    if (eventFilter !== 'ALL' && !uniqueEvents.includes(eventFilter)) {
      setEventFilter('ALL');
    }
  }, [uniqueEvents, eventFilter]);

  const selectedEventDocs = useMemo(() => {
    if (eventFilter === 'ALL') return [];
    return yearScopedDocs.filter(
      (doc) => String(doc.eventName || '').trim() === eventFilter
    );
  }, [yearScopedDocs, eventFilter]);

  const sectionChecklist = GROUP_NAMES.map((groupName) => {
    const meta = CSESA_CATEGORY_GROUPS[groupName];
    const groupDocs = yearScopedDocs.filter((doc) => doc.group === groupName);
    const coveredSubCategories = new Set(
      groupDocs.map((doc) => doc.subCategory).filter(Boolean)
    );
    const totalSubCategories = meta.items.length;
    const coveredCount = coveredSubCategories.size;
    const pct =
      totalSubCategories > 0
        ? Math.round((coveredCount / totalSubCategories) * 100)
        : 0;

    return {
      groupName,
      shortLabel: meta.shortLabel,
      IconComp: meta.icon,
      items: meta.items,
      docCount: groupDocs.length,
      coveredCount,
      totalSubCategories,
      coveredSubCategories,
      pct,
      isComplete: groupDocs.length > 0,
    };
  });

  const completedSectionsCount = sectionChecklist.filter((s) => s.isComplete).length;

  const q = searchQuery.trim().toLowerCase();
  const filteredDocs = yearScopedDocs.filter((doc) => {
    const matchesGroup =
      activeGroupTab === 'ALL' || doc.group === activeGroupTab;
    const matchesSub =
      subCategoryFilter === 'ALL' || doc.subCategory === subCategoryFilter;
    const matchesEvent =
      eventFilter === 'ALL' ||
      String(doc.eventName || '').trim() === eventFilter;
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

    return matchesGroup && matchesSub && matchesEvent && matchesSearch;
  });

  const activeGroupSubItems =
    activeGroupTab !== 'ALL'
      ? CSESA_CATEGORY_GROUPS[activeGroupTab]?.items || []
      : [];

  // Export current Academic Year (and active Event filter, if set) to CSV
  const handleExportCsv = () => {
    const rowsToExport = filteredDocs;
    if (rowsToExport.length === 0) {
      showToast('No records to export for the current Academic Year / filter.');
      return;
    }

    const headers = [
      'Record ID',
      'Academic Year',
      'Main Section',
      'Subcategory',
      'Title',
      'Event Name',
      'Event Date',
      'Coordinator',
      'File Name',
      'Drive File URL',
      'External Link',
      'Folder Path',
      'Notes',
      'Uploaded By',
      'Created At',
    ];

    const csvLines = [
      headers.map(escapeCsv).join(','),
      ...rowsToExport.map((doc) =>
        [
          doc.id,
          doc.academicYear,
          doc.group,
          doc.subCategory,
          doc.title,
          doc.eventName,
          doc.date,
          doc.coordinator,
          doc.fileName,
          doc.fileUrl,
          doc.externalLink,
          doc.folderPath,
          doc.notes,
          doc.uploadedBy,
          doc.createdAt,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const yearSlug = String(selectedYear || 'ALL').replace(/\s+/g, '_');
    const eventSlug =
      eventFilter !== 'ALL' ? `_${eventFilter.replace(/\s+/g, '_')}` : '';
    link.href = url;
    link.download = `CSESA_${yearSlug}${eventSlug}_Report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${rowsToExport.length} record(s) to CSV for ${selectedYear}.`);
  };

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
              CSE Student Association • Live Google Sheets & Drive Vault (AY-wise organized)
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-[#FAF7F2]/10 px-4 py-3 border border-[#FAF7F2]/15">
              <p className="text-2xl font-black text-white">{yearScopedDocs.length}</p>
              <p className="text-[11px] font-bold text-[#F3EEE8]/75">AY Records</p>
            </div>
            <div className="rounded-2xl bg-[#E6F0EF] px-4 py-3 text-[#17645F]">
              <p className="text-2xl font-black">{uniqueEvents.length}</p>
              <p className="text-[11px] font-bold">Events Logged</p>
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
            All Modules ({yearScopedDocs.length})
          </button>

          {GROUP_NAMES.map((groupName) => {
            const meta = CSESA_CATEGORY_GROUPS[groupName];
            const IconComp = meta.icon;
            const count = yearScopedDocs.filter((d) => d.group === groupName).length;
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

      {/* EVENT-SPECIFIC PACK WORKSPACE (Select one event to add its Report, Flyer, Attendance, Drive Links, etc.) */}
      <section className="mt-6 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17645F] text-white shrink-0">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#17645F]">
                Event Pack Quick-Add ({selectedYear})
              </h3>
              <p className="text-xs text-[#17645F]/70">
                Select one event to view its documents and quickly attach its Report, Flyer, Attendance, Google Drive Photos, or Bills.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={eventFilter}
              onChange={(e) => {
                const val = e.target.value;
                setEventFilter(val);
                if (val !== 'ALL') {
                  setFormData((prev) => ({ ...prev, eventName: val }));
                }
              }}
              className="rounded-xl bg-[#17645F] px-3.5 py-2 text-xs font-bold text-[#F3EEE8] cursor-pointer"
            >
              <option value="ALL">All Events ({uniqueEvents.length})</option>
              {uniqueEvents.map((evName) => (
                <option key={evName} value={evName}>
                  {evName}
                </option>
              ))}
            </select>
            {eventFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setEventFilter('ALL')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FFF0EC] px-3 py-2 text-xs font-extrabold text-[#FF6848] hover:bg-[#FF6848] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Clear Event
              </button>
            )}
          </div>
        </div>

        {/* Event Pills for One-Click Selection */}
        {uniqueEvents.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {uniqueEvents.map((evName) => {
              const isSelected = eventFilter === evName;
              const count = yearScopedDocs.filter(
                (d) => String(d.eventName || '').trim() === evName
              ).length;
              return (
                <button
                  key={evName}
                  type="button"
                  onClick={() => {
                    setEventFilter(evName);
                    setFormData((prev) => ({ ...prev, eventName: evName }));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FF6848] text-white shadow-sm'
                      : 'bg-[#F3EEE8] text-[#17645F] hover:bg-[#E6F0EF]'
                  }`}
                >
                  <span>{evName}</span>
                  <span
                    className={`rounded-full px-1.5 text-[10px] ${
                      isSelected ? 'bg-white/25 text-white' : 'bg-[#17645F]/10 text-[#17645F]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-Add Document Slots for the Selected Event */}
        {eventFilter !== 'ALL' && (
          <div className="mt-4 rounded-2xl bg-[#F3EEE8] p-4 border border-[#17645F]/10">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6848] mb-2.5">
              Quick-Add Documents for &ldquo;{eventFilter}&rdquo;
            </p>
            <div className="flex flex-wrap gap-2">
              {EVENT_QUICK_SLOTS.map((slot) => {
                const alreadyUploaded = selectedEventDocs.some(
                  (d) => d.subCategory === slot.subCategory
                );
                return (
                  <button
                    key={slot.subCategory}
                    type="button"
                    onClick={() => handleQuickAddForEvent(eventFilter, slot)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                      alreadyUploaded
                        ? 'bg-[#E6F0EF] text-[#17645F] border border-[#17645F]/20'
                        : 'bg-[#FAF7F2] text-[#17645F] border border-[#17645F]/15 hover:border-[#FF6848] hover:text-[#FF6848]'
                    }`}
                  >
                    {alreadyUploaded ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#17645F]" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-[#FF6848]" />
                    )}
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* COMPLETION CHECKLIST FOR SELECTED ACADEMIC YEAR */}
      <section className="mt-6 rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#17645F]/10 pb-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6848]">
              Audit Readiness • {selectedYear}
            </span>
            <h3 className="text-lg font-extrabold text-[#17645F]">
              6-Section Completion Checklist
            </h3>
            <p className="text-xs text-[#17645F]/70">
              Click any subcategory pill to filter the archive and pre-fill the upload form.
            </p>
          </div>
          <div className="rounded-2xl bg-[#E6F0EF] px-4 py-2.5 text-right border border-[#17645F]/15 shrink-0">
            <p className="text-lg font-black text-[#17645F]">
              {completedSectionsCount} / {GROUP_NAMES.length}
            </p>
            <p className="text-[10px] font-extrabold uppercase text-[#17645F]/75">
              Sections Active
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sectionChecklist.map((sec) => {
            const IconComp = sec.IconComp;
            return (
              <div
                key={sec.groupName}
                className="rounded-2xl bg-[#F3EEE8] p-4 border border-[#17645F]/10 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          sec.isComplete
                            ? 'bg-[#17645F] text-white'
                            : 'bg-[#FFF0EC] text-[#FF6848]'
                        }`}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold text-[#17645F]">
                          {sec.groupName}
                        </h4>
                        <p className="text-[11px] font-semibold text-[#17645F]/65">
                          {sec.docCount} record(s) • {sec.coveredCount}/{sec.totalSubCategories} sub-items
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                        sec.isComplete
                          ? 'bg-[#E6F0EF] text-[#17645F] border border-[#17645F]/20'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {sec.isComplete ? `${sec.pct}%` : 'Missing'}
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#17645F]/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#17645F] to-[#FF6848] transition-all duration-300"
                      style={{ width: `${sec.pct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {sec.items.map((sub) => {
                      const hasDoc = sec.coveredSubCategories.has(sub);
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => handleSelectChecklistSubCategory(sec.groupName, sub)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                            hasDoc
                              ? 'bg-[#E6F0EF] text-[#17645F] border border-[#17645F]/20'
                              : 'bg-[#FAF7F2] text-[#17645F]/70 border border-[#17645F]/10 hover:border-[#FF6848] hover:text-[#FF6848]'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 shrink-0 ${
                              hasDoc ? 'text-[#17645F]' : 'text-[#17645F]/25'
                            }`}
                          />
                          <span className="truncate max-w-[165px]">{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MAIN WORKSPACE: UPLOAD FORM (LEFT) + ARCHIVE (RIGHT) */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT: ADD DOCUMENT / LINK */}
        <div className="lg:col-span-4" id="csesa-upload-form">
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
                  Saves to Drive (AY → CSESA → Subcategory) & Sheet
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
                  {formData.academicYear} / CSESA - {CSESA_CATEGORY_GROUPS[formData.group]?.shortLabel} /{' '}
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
                disabled={isUploading}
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
                    <span>Save CSESA Document</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: ARCHIVE LIST, EXPORT & FILTERING */}
        <div className="lg:col-span-8">
          <div className="rounded-3xl bg-[#FAF7F2] p-6 border border-[#17645F]/15 shadow-[0_20px_40px_-15px_rgba(23,100,95,0.08)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#17645F]/10 pb-5">
              <div>
                <h3 className="text-lg font-extrabold text-[#17645F]">
                  {activeGroupTab === 'ALL' ? 'All CSESA Documentation' : activeGroupTab}
                </h3>
                <p className="text-xs text-[#17645F]/70">
                  {filteredDocs.length} record(s) found for {selectedYear}
                  {eventFilter !== 'ALL' ? ` • Event: ${eventFilter}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-3 py-2 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Export AY CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3EEE8] px-3 py-2 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" /> Print / PDF
                </button>
                <div className="flex items-center gap-1.5">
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
              {isLoadingDocs ? (
                <div className="rounded-2xl bg-[#F3EEE8] p-12 text-center border border-[#17645F]/10">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#17645F]" />
                  <p className="mt-2 text-xs font-bold text-[#17645F]">
                    Loading CSESA records from Google Sheet...
                  </p>
                </div>
              ) : filteredDocs.length === 0 ? (
                <div className="rounded-2xl bg-[#F3EEE8] p-10 text-center border border-dashed border-[#17645F]/20">
                  <FolderOpen className="mx-auto h-8 w-8 text-[#17645F]/40" />
                  <p className="mt-2 text-sm font-bold text-[#17645F]">
                    No documents uploaded for this filter yet.
                  </p>
                  <p className="text-xs text-[#17645F]/65 mt-0.5">
                    Use the upload form on the left to save files or external links to Drive & Sheet.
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
                        disabled={deletingId === doc.id}
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FFF0EC] px-2.5 py-1 text-xs font-bold text-[#FF6848] hover:bg-[#FF6848] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{deletingId === doc.id ? 'Removing...' : 'Remove'}</span>
                      </button>
                    </div>

                    <h4 className="mt-2 text-base font-extrabold text-[#17645F]">
                      {doc.title}
                    </h4>
                    <p className="mt-1 text-xs font-semibold text-[#17645F]/80">
                      {doc.eventName ? (
                        <>
                          Event:{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setEventFilter(doc.eventName);
                              setFormData((prev) => ({
                                ...prev,
                                eventName: doc.eventName,
                              }));
                            }}
                            className="underline decoration-[#FF6848]/60 hover:text-[#FF6848] font-bold cursor-pointer"
                          >
                            {doc.eventName}
                          </button>{' '}
                          •{' '}
                        </>
                      ) : null}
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
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#FAF7F2] px-3 py-1.5 text-xs font-extrabold text-[#17645F] border border-[#17645F]/15 hover:bg-[#17645F] hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>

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
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#17645F] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                          >
                            <Download className="h-3.5 w-3.5" /> Drive File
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

      {/* INLINE DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FAF7F2] p-6 sm:p-7 shadow-2xl border-2 border-[#17645F]/20 relative">
            <button
              type="button"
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
                {previewDoc.subCategory}
              </span>
              {previewDoc.eventName && (
                <span className="rounded-md bg-[#E6F0EF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17645F]">
                  Event: {previewDoc.eventName}
                </span>
              )}
            </div>

            <h3 className="mt-2 text-lg font-black text-[#17645F]">
              {previewDoc.title}
            </h3>
            <p className="text-xs font-semibold text-[#17645F]/75">
              {previewDoc.group} • Coordinator: {previewDoc.coordinator}
              {previewDoc.date ? ` • ${previewDoc.date}` : ''}
            </p>

            {previewDoc.fileUrl ? (
              <div className="mt-4 rounded-2xl bg-white border-2 border-[#17645F]/20 overflow-hidden">
                {isImageUrl(previewDoc.fileName, previewDoc.fileUrl) ? (
                  <img
                    src={previewDoc.fileUrl}
                    alt={previewDoc.title}
                    className="max-h-[440px] w-full object-contain bg-[#F3EEE8]"
                  />
                ) : (
                  <iframe
                    src={getEmbedPreviewUrl(previewDoc.fileUrl)}
                    title={previewDoc.title}
                    className="w-full h-[440px] border-0"
                  />
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-white p-6 border-2 border-dashed border-[#17645F]/25 text-center space-y-2">
                <FileText className="mx-auto h-8 w-8 text-[#FF6848]" />
                <p className="text-sm font-extrabold text-[#17645F]">
                  {previewDoc.externalLink
                    ? 'External link attached to this record'
                    : 'No file attached to this record'}
                </p>
                {previewDoc.notes && (
                  <p className="text-xs text-[#17645F]/80 max-w-lg mx-auto">
                    {previewDoc.notes}
                  </p>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {previewDoc.externalLink && (
                <a
                  href={previewDoc.externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E6F0EF] px-4 py-2.5 text-xs font-extrabold text-[#17645F] hover:bg-[#17645F] hover:text-white transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open External Link
                </a>
              )}
              {previewDoc.fileUrl && (
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#17645F] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#124E4A] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" /> Open in Google Drive
                </a>
              )}
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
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

export default CsesaDashboard;