export const DOCS_SECTIONS = [
  { id: 'entities', number: '01', label: 'Entities' },
  { id: 'vocabulary', number: '02', label: 'Vocabulary' },
  { id: 'how', number: '03', label: 'How it works' },
  { id: 'rules', number: '04', label: 'Rules' },
  { id: 'metrics', number: '05', label: 'Metric guide' },
  { id: 'examples', number: '06', label: 'Examples' },
  { id: 'calibration', number: '07', label: 'Calibration' },
  { id: 'api', number: '08', label: 'API' },
  { id: 'limits', number: '09', label: 'Limits' },
  { id: 'sources', number: '10', label: 'Sources' },
] as const;

export function docsNumber(id: string): string {
  return DOCS_SECTIONS.find((section) => section.id === id)?.number ?? '—';
}
