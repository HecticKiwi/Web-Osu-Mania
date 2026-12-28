import { cn, getClassNamesForGrade } from "@/lib/utils";
import type { KeyModeStats } from "@/stores/statsStore";
import type { Grade } from "@/types";

const GradeCounts = ({
  letterCounts,
  className,
}: {
  letterCounts: KeyModeStats["letterCounts"];
  className?: string;
}) => {
  const letter = (grade: Grade) => {
    return (
      <div
        className={cn(
          "mx-auto w-fit rounded-full border-x px-2 py-1 text-base font-semibold",
          getClassNamesForGrade(grade),
        )}
      >
        {grade}
      </div>
    );
  };

  return (
    <div className={cn("flex gap-4", className)}>
      <div className="flex items-center gap-2">
        {letter("SS")}
        <span className="text-sm">{letterCounts.ss.toLocaleString()}</span>
      </div>
      <div className="flex items-center gap-2">
        {letter("S")}
        <span className="text-sm">{letterCounts.s.toLocaleString()}</span>
      </div>
      <div className="flex items-center gap-2">
        {letter("A")}
        <span className="text-sm">{letterCounts.a.toLocaleString()}</span>
      </div>
    </div>
  );
};

export default GradeCounts;
