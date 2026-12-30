import GradeCounts from "@/components/stats/gradeCounts";
import SegmentedBarChart from "@/components/stats/segmentedBarChart";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Genre } from "@/lib/searchParams/genreParam";
import { GENRE_COLOR_MAP } from "@/lib/searchParams/genreParam";
import { getCombinedKeyModeStats } from "@/lib/stats";
import {
  JUDGEMENTS,
  JUDGEMENT_COLORS,
  modDisplayData,
} from "@/osuMania/constants";
import type { ModCounts } from "@/stores/statsStore";
import { useStatsStore } from "@/stores/statsStore";
import { createFileRoute } from "@tanstack/react-router";
import { CircleQuestionMark } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/stats")({
  component: StatsPage,
  head: () => ({
    meta: [
      { title: "Stats - Web osu!mania" },
      {
        name: "description",
        content: "View your Web osu!mania play statistics.",
      },
    ],
  }),
});

function StatsPage() {
  const [selectedKey, setSelectedKey] = useState<number | "all">("all");
  const [showNoModUsage, setShowNoModUsage] = useState(false);
  const stats = useStatsStore.use.stats();

  const totalPlayCount = stats.keyModes.reduce(
    (acc, val) => acc + val.playCount,
    0,
  );

  if (totalPlayCount === 0) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="mb-8 text-3xl font-semibold">Stats</h1>
        <p className="text-muted-foreground mt-4">
          You must play at least one beatmap to see your stats.
        </p>
      </div>
    );
  }

  const keyModeStats =
    selectedKey === "all"
      ? getCombinedKeyModeStats()
      : stats.keyModes[selectedKey];

  const averageAccuracy = keyModeStats.totalAccuracy / keyModeStats.playCount;
  const averageUnstableRate =
    keyModeStats.totalUnstableRate / keyModeStats.playCount;

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-semibold">Stats</h1>

      <div className="overflow-x-auto">
        <Tabs
          value={selectedKey.toString()}
          onValueChange={(e) =>
            e === "all" ? setSelectedKey(e) : setSelectedKey(Number(e))
          }
        >
          <TabsList>
            <TabsTrigger key={"all"} value={"all"}>
              All
            </TabsTrigger>
            {stats.keyModes
              .map((kMStats, key) => {
                if (kMStats.playCount === 0) {
                  return null;
                }

                return (
                  <TabsTrigger key={key} value={key.toString()}>
                    {(key + 1).toString()}K
                  </TabsTrigger>
                );
              })
              .filter(Boolean)}
          </TabsList>
        </Tabs>
      </div>

      <GradeCounts letterCounts={keyModeStats.letterCounts} className="mt-8" />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-12">
        <div className="grid grid-cols-2 gap-12 gap-y-6 sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Accuracy</p>
            <p className="text-2xl">{(averageAccuracy * 100).toFixed(2)}%</p>
          </div>
          <div>
            <p className="text-muted-foreground">Unstable Rate</p>
            <p className="text-2xl">{averageUnstableRate.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Max Combo</p>
            <p className="text-2xl">{keyModeStats.maxCombo.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Notes Hit</p>
            <p className="text-2xl">
              {(
                keyModeStats.tapCount + keyModeStats.holdCount
              ).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-card/75 min-w-45 rounded-md p-2 px-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Play Count</span>
            <span>{keyModeStats.playCount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Play Time</span>
            <span>
              {(keyModeStats.playTime / 3_600_000).toFixed(2).toLocaleString()}{" "}
              hrs
            </span>
          </div>
        </div>
      </div>

      <div className="bg-card mt-6 grid gap-8 rounded-md border p-4 md:grid-cols-2">
        <div>
          <h2 className="text-muted-foreground text-lg">Judgements</h2>

          <SegmentedBarChart
            className="mt-2"
            entries={JUDGEMENTS.map((judgement) => {
              const count = keyModeStats.judgementCounts[judgement];
              return {
                label: judgement === 320 ? "300g" : judgement.toString(),
                value: count,
                color: JUDGEMENT_COLORS[judgement],
              };
            })}
          />
        </div>

        <div>
          <h2 className="text-muted-foreground text-lg">Note Type</h2>
          <SegmentedBarChart
            className={"mt-2"}
            entries={[
              {
                label: "Tap",
                value: keyModeStats.tapCount,
                color: "var(--color-primary)",
              },
              {
                label: "Hold",
                value: keyModeStats.holdCount,
                color: "hsl(var(--primary) / 0.5)",
              },
            ]}
          />
        </div>

        <div>
          <h2 className="text-muted-foreground items center flex justify-between">
            <div className="flex items-center text-lg">
              <span>Mod Usage</span>
              <Tooltip delayDuration={150}>
                <TooltipTrigger>
                  <CircleQuestionMark className="text-muted-foreground/50 ml-1 size-5" />
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    Percentages are relative to play count (total may exceed
                    100% as mods can stack). Segment sizes are relative to total
                    mod usage.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="flex items-center space-x-2">
              <Label htmlFor="include-nm">Include NM</Label>
              <Switch
                id="include-nm"
                checked={showNoModUsage}
                onCheckedChange={setShowNoModUsage}
              />
            </div>
          </h2>
          <SegmentedBarChart
            className="mt-2"
            entries={Object.entries(keyModeStats.modCounts)
              .filter(([mod, count]) => {
                if (mod === "noMod" && !showNoModUsage) {
                  return false;
                }

                return count > 0;
              })
              .sort((a, b) => b[1] - a[1])
              .map((entry) => {
                const displayData = modDisplayData[entry[0] as keyof ModCounts];
                return {
                  label: displayData.label,
                  value: entry[1],
                  color: displayData.color,
                };
              })}
            entryLimit={6}
            total={
              showNoModUsage
                ? keyModeStats.playCount
                : keyModeStats.playCount - keyModeStats.modCounts.noMod
            }
          />
        </div>

        <div>
          <h2 className="text-muted-foreground text-lg">Genres</h2>

          <SegmentedBarChart
            className="mt-2"
            entries={Object.entries(keyModeStats.genreCounts)
              .filter(([genre, count]) => {
                return count > 0;
              })
              .sort((a, b) => b[1] - a[1])
              .map((entry) => ({
                label: entry[0],
                value: entry[1],
                color: GENRE_COLOR_MAP[entry[0] as Genre],
              }))}
            entryLimit={6}
          />
        </div>
      </div>
    </div>
  );
}
