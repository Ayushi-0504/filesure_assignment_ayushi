interface SampleQuery {
  label: string;
  query: string;
  hint: string;
}

const SAMPLE_QUERIES: SampleQuery[] = [
  { label: 'Manthan Logistics', query: 'Manthan Logistics', hint: '7 near-twins' },
  {
    label: 'Harbourly Electricals Pvt Ltd',
    query: 'Harbourly Electricals Pvt Ltd',
    hint: 'Current + renamed',
  },
  { label: 'Vasundhara', query: 'Vasundhara', hint: 'Typo tolerance' },
  { label: 'U16488TG1997PTC100685', query: 'U16488TG1997PTC100685', hint: 'CIN lookup' },
  { label: 'Orchidale India', query: 'Orchidale Electricals India', hint: '(India) variant' },
];

interface SampleChipsProps {
  onSelect: (query: string) => void;
  compact?: boolean;
}

export function SampleChips({ onSelect, compact = false }: SampleChipsProps) {
  return (
    <div className={compact ? 'flex flex-wrap items-center gap-2' : 'mt-3 flex flex-wrap items-center gap-2'}>
      <span className="text-xs font-medium text-slate-500">Try:</span>
      {SAMPLE_QUERIES.map((sample) => (
        <button
          key={sample.query}
          type="button"
          onClick={() => onSelect(sample.query)}
          className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-all hover:border-blue-300 hover:bg-blue-50/70 hover:text-[#1D4ED8] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          title={sample.hint}
        >
          <span>{sample.label}</span>
          {!compact && (
            <span className="hidden text-[10px] font-normal text-slate-400 group-hover:text-blue-600/80 md:inline">
              · {sample.hint}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
