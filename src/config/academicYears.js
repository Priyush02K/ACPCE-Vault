export const DEFAULT_ACADEMIC_YEARS = [
  'AY 2026-27',
  'AY 2025-26',
  'AY 2024-25',
  'AY 2023-24',
  'AY 2022-23',
];

export const AY_STORAGE_KEY = 'deptdocs_academic_years';

export function loadAcademicYears() {
  try {
    const saved = localStorage.getItem(AY_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : DEFAULT_ACADEMIC_YEARS;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACADEMIC_YEARS;
  } catch {
    return DEFAULT_ACADEMIC_YEARS;
  }
}