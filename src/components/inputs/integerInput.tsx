import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { roundToPrecision } from "@/lib/math";
import { cn, getNestedProperty, setNestedProperty } from "@/lib/utils";
import type { Settings } from "@/stores/settingsStore";
import { defaultSettings, useSettingsStore } from "@/stores/settingsStore";
import { RotateCcw } from "lucide-react";
import type { ChangeEvent, ComponentProps, ReactNode } from "react";
import { Input } from "../ui/input";

const IntegerInput = ({
  label,
  settingPath,
  selector,
  hideReset,
  description,
  min,
  max,
  step = 1,
  className,
  ...props
}: {
  label: string;
  settingPath?: keyof Settings | (string & {});
  selector?: (settings: Settings) => number;
  hideReset?: boolean;
  description?: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
} & ComponentProps<typeof Input>) => {
  // Use selector if provided, otherwise use settingPath
  const rawValue = selector
    ? // eslint-disable-next-line
      useSettingsStore(selector)
    : // eslint-disable-next-line
      useSettingsStore((state) => getNestedProperty(state, settingPath!));
  const value = selector ? rawValue : Number(rawValue ?? 0);

  const setSettings = useSettingsStore.use.setSettings();

  // Only calculate default value and show reset if settingPath is provided
  const showReset = settingPath && !hideReset;
  const defaultValue = showReset
    ? getNestedProperty(defaultSettings, settingPath)
    : undefined;
  const currentValueForReset = showReset
    ? getNestedProperty(useSettingsStore.getState(), settingPath)
    : undefined;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!settingPath) return;
    let newValue = Number(e.target.value);
    if (!isNaN(newValue)) {
      if (min !== undefined && newValue < min) {
        newValue = min;
      } else if (max !== undefined && newValue > max) {
        newValue = max;
      }
      setSettings((draft) => {
        setNestedProperty(draft, settingPath, roundToPrecision(newValue, 2));
      });
    }
  };

  const handleReset = () => {
    if (settingPath && defaultValue !== undefined) {
      setSettings((draft) => {
        setNestedProperty(draft, settingPath, defaultValue);
      });
    }
  };

  return (
    <>
      <div className={cn("grid grid-cols-2 items-center", className)}>
        <div className="text-muted-foreground pr-2 text-sm font-semibold">
          {label}
          {showReset &&
            defaultValue !== undefined &&
            currentValueForReset !== undefined &&
            defaultValue !== currentValueForReset && (
              <>
                {" "}
                <Tooltip delayDuration={0}>
                  <TooltipTrigger onClick={handleReset}>
                    <RotateCcw className="text-primary inline size-4" />
                  </TooltipTrigger>
                  <TooltipContent>Revert to Default</TooltipContent>
                </Tooltip>
              </>
            )}
        </div>

        <div className="flex gap-4">
          <Input
            {...props}
            type="tel"
            pattern="[0-9]*"
            value={value}
            onChange={handleChange}
            min={min}
            max={max}
            step={step}
            className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
      </div>
      {description && (
        <p className="text-muted-foreground/75 mt-1 text-sm">{description}</p>
      )}
    </>
  );
};

export default IntegerInput;
