import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { BeatmapData } from "@/lib/beatmapParser";
import { downloadReplay } from "@/lib/replay";
import { downloadResults, getReplayFilename } from "@/lib/results";
import type { PlayResults } from "@/types";
import { Camera, MoveLeft, Play, Repeat, Save } from "lucide-react";
import { useRef } from "react";
import { useGameStore } from "../../stores/gameStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { Button } from "../ui/button";
import Results from "./results";

const ResultsScreen = ({
  beatmapData,
  playResults,
  retry,
}: {
  beatmapData: BeatmapData;
  playResults: PlayResults;
  retry: () => void;
}) => {
  const closeGame = useGameStore.use.closeGame();
  const setReplayData = useGameStore.use.setReplayData();
  const mods = useSettingsStore.use.mods();
  const hiddenRef = useRef<HTMLDivElement>(null);

  return (
    <>
      {/* Top of -1px since it wasn't covering the top for some reason */}
      <div className="bg-background animate-in fade-in scrollbar fixed inset-0 -inset-y-px overflow-auto duration-1000">
        {/* Hidden results at a fixed width for getting screenshots */}
        <div className="max-h-0 overflow-hidden" aria-hidden tabIndex={-1}>
          <div ref={hiddenRef} className="w-7xl">
            <Results
              beatmapData={beatmapData}
              playResults={playResults}
              highScorePosition={playResults.highScorePosition}
            />
          </div>
        </div>

        <Results
          beatmapData={beatmapData}
          playResults={playResults}
          highScorePosition={playResults.highScorePosition}
          responsive
        />

        {/* Footer actions */}
        <div className="bg-background sticky bottom-0 mx-auto max-w-(--breakpoint-xl) border-t p-4">
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div className="flex gap-4">
              <Button
                variant={"ghost"}
                className="gap-2 text-xl"
                onClick={() => closeGame()}
              >
                <MoveLeft /> Back
              </Button>

              {!playResults.viewingReplay && (
                <Button
                  variant={"default"}
                  className="gap-2 text-xl"
                  onClick={() => retry()}
                >
                  <Repeat /> Retry
                </Button>
              )}
            </div>

            <div className="flex gap-4">
              <TooltipProvider>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild className="text-xl">
                    <Button
                      variant={"outline"}
                      onClick={() => {
                        if (!hiddenRef.current) {
                          return;
                        }

                        const filename = `${getReplayFilename(beatmapData.beatmapSetId, beatmapData.metadata.title, beatmapData.version, playResults)}.png`;
                        downloadResults(hiddenRef.current, filename);
                      }}
                    >
                      <Camera />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Download Results</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {playResults.replayData && (
                <div className="outline-border rounded-md outline-1 outline-solid">
                  <TooltipProvider>
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger
                        asChild
                        className="rounded-r-none text-xl"
                      >
                        <Button
                          variant={"ghost"}
                          onClick={() => {
                            setReplayData(playResults.replayData!);
                            retry();
                          }}
                        >
                          <Play />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Watch Replay</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  {!mods.autoplay && (
                    <TooltipProvider>
                      <Tooltip delayDuration={0}>
                        <TooltipTrigger
                          asChild
                          className="rounded-l-none border-l text-xl"
                        >
                          <Button
                            variant={"ghost"}
                            onClick={() =>
                              downloadReplay(
                                playResults.replayData!,
                                beatmapData,
                                playResults,
                              )
                            }
                          >
                            <Save />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Download Replay</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ResultsScreen;
