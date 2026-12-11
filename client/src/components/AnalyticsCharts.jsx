export function RevenueBarChart({ data = [], currencySymbol = '₹' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-400">
        No order revenue data recorded in the past 7 days yet.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 100);

  return (
    <div className="space-y-3">
      <div className="flex h-52 items-end gap-2 sm:gap-4 pt-6 pb-2 px-2">
        {data.map((item) => {
          const pct = Math.max(8, Math.round((item.revenue / maxRev) * 100));
          const shortDate = item.date.slice(5); // MM-DD
          return (
            <div key={item.date} className="group flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                {currencySymbol}
                {item.revenue.toFixed(0)}
              </div>
              <div
                className="w-full max-w-[44px] rounded-t-lg bg-gradient-to-t from-orange-600 to-amber-400 transition-all duration-300 group-hover:from-orange-700 group-hover:to-amber-500"
                style={{ height: `${pct}%` }}
                title={`${item.date}: ${currencySymbol}${item.revenue} (${item.orders} orders)`}
              />
              <span className="text-[11px] font-medium text-slate-500">{shortDate}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalRankList({ items = [], labelKey, valueKey, countKey, currencySymbol = '₹', emptyText }) {
  if (!items || items.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">{emptyText || 'No data yet.'}</p>;
  }
  const maxVal = Math.max(...items.map((i) => i[valueKey] || 0), 1);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const pct = Math.max(6, Math.round(((item[valueKey] || 0) / maxVal) * 100));
        return (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800 truncate pr-2">{item[labelKey]}</span>
              <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                {item[countKey]} orders · {currencySymbol}
                {Number(item.revenue || 0).toFixed(0)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-orange-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
