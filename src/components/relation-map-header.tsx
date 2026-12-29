"use client";

import { RotateCcw } from "lucide-react";
import { RelationMapHowToSheet } from "./relation-map-how-to-sheet";
import { Button, buttonVariants } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

interface RelationMapHeaderProps {
  activeSample: string;
  samples: Array<{ id: string; label: string }>;
  onSelectSample: (sampleId: string) => void;
  onReset: () => void;
  showBrand?: boolean;
  showGitHubLink?: boolean;
}

export function RelationMapHeader({
  activeSample,
  samples,
  onSelectSample,
  onReset,
  showBrand = true,
  showGitHubLink = true,
}: RelationMapHeaderProps) {
  const activeLabel =
    activeSample === "custom"
      ? "Custom"
      : (samples.find((sample) => sample.id === activeSample)?.label ??
        activeSample);

  return (
    <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2">
      <div className="flex flex-wrap items-center gap-2.5">
        {showBrand && (
          <span className="mr-1.5 font-semibold text-foreground">
            relationmap
          </span>
        )}
        <Select
          value={activeSample}
          onValueChange={(val) => onSelectSample(val ?? "")}
        >
          <SelectTrigger className="h-8 w-[220px] text-xs" aria-label="Load a sample">
            <SelectValue placeholder="Load a sample...">
              {activeLabel}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="custom">Custom</SelectItem>
            {samples.map((sample) => (
              <SelectItem key={sample.id} value={sample.id}>
                {sample.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="mr-1.5 size-3.5" />
          Reset sample
        </Button>
      </div>
      <div className="flex items-center gap-2">
        <RelationMapHowToSheet />
        {showGitHubLink && (
          <a
            href="https://github.com/gokerDEV/relationmap"
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            GitHub
          </a>
        )}
      </div>
    </header>
  );
}
