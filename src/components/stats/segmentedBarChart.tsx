import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";

export type SegmentedBarChartEntry = {
  label: string;
  value: number;
  color: string;
  tooltip?: string;
};

const SegmentedBarChart = ({
  entries,
  entryLimit,
  total,
  className,
}: {
  entries: SegmentedBarChartEntry[];
  entryLimit?: number;
  total?: number;
  className?: string;
}) => {
  const [selectedEntry, setSelectedEntry] = useState<string | null>(null);

  const computedTotal =
    total ?? entries.reduce((acc, val) => acc + val.value, 0);

  const displayEntries = useMemo(() => {
    if (entryLimit == null || entries.length <= entryLimit) {
      return entries;
    }

    const visibleEntries = entries.slice(0, entryLimit - 1);
    const remainderTotal = entries
      .slice(entryLimit - 1)
      .reduce((acc, entry) => acc + entry.value, 0);

    return [
      ...visibleEntries,
      {
        label: "...",
        value: remainderTotal,
        color: "hsl(0, 0%, 50%)",
        tooltip: entries
          .slice(entryLimit - 1)
          .map(
            (entry) =>
              `${entry.label} (${((entry.value / computedTotal) * 100).toFixed(2)}%)`,
          )
          .join(", "),
      },
    ];
  }, [entries, entryLimit, computedTotal]);

  return (
    <div className={cn(className)}>
      <div className="flex h-8 overflow-hidden rounded-sm border">
        {displayEntries.map((entry) => (
          <div
            key={entry.label}
            className={cn(
              "bg-primary transition-all",
              selectedEntry != null &&
                selectedEntry !== entry.label &&
                "opacity-50 grayscale",
            )}
            style={{
              backgroundColor: entry.color,
              width: `${(entry.value / computedTotal) * 100}%`,
            }}
            onMouseEnter={() => setSelectedEntry(entry.label)}
            onMouseLeave={() => setSelectedEntry(null)}
          ></div>
        ))}
      </div>

      <div className="mt-2 grid gap-x-4 sm:grid-cols-2">
        {displayEntries.map((entry) => (
          <div
            key={entry.label}
            title={entry.tooltip}
            className={cn(
              "flex justify-between gap-4 transition-all",
              selectedEntry != null &&
                selectedEntry !== entry.label &&
                "opacity-50 grayscale",
            )}
            onMouseEnter={() => setSelectedEntry(entry.label)}
            onMouseLeave={() => setSelectedEntry(null)}
          >
            <span
              className="text-primary shrink-0 text-right font-mono font-bold"
              style={{
                color: entry.color,
              }}
            >
              {entry.label}
            </span>
            {entry.label !== "..." && (
              <span className="font-mono text-sm">
                {((entry.value / computedTotal) * 100).toFixed(2)}%
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SegmentedBarChart;
