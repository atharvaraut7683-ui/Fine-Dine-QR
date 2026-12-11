import { Flame } from 'lucide-react';

export function DietaryBadge({ type = 'veg', showLabel = false }) {
  const config = {
    veg: { border: 'border-emerald-600', dot: 'bg-emerald-600', label: 'Veg' },
    vegan: { border: 'border-emerald-700', dot: 'bg-emerald-700', label: 'Vegan' },
    'non-veg': { border: 'border-rose-600', dot: 'bg-rose-600', label: 'Non-Veg' },
    egg: { border: 'border-amber-500', dot: 'bg-amber-500', label: 'Egg' },
  };
  const c = config[type] || config.veg;

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${c.border} bg-white`}
        title={c.label}
      >
        <span className={`h-2 w-2 rounded-full ${c.dot}`} />
      </span>
      {showLabel && <span className="text-xs font-medium text-slate-600">{c.label}</span>}
    </span>
  );
}

export function SpicyBadge({ level = 'mild' }) {
  if (!level || level === 'none') return null;
  const map = {
    mild: { text: 'Mild', cls: 'bg-amber-50 text-amber-700 border-amber-200', count: 1 },
    medium: { text: 'Medium', cls: 'bg-orange-50 text-orange-700 border-orange-200', count: 2 },
    hot: { text: 'Hot', cls: 'bg-rose-50 text-rose-700 border-rose-200', count: 3 },
    'extra-hot': { text: 'Extra Hot', cls: 'bg-red-100 text-red-800 border-red-300', count: 3 },
  };
  const item = map[level] || map.mild;

  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${item.cls}`}>
      {Array.from({ length: item.count }).map((_, i) => (
        <Flame key={i} className="h-3 w-3" />
      ))}
      <span className="ml-0.5">{item.text}</span>
    </span>
  );
}
