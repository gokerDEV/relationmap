"use client";

import { markdown } from "@codemirror/lang-markdown";
import CodeMirror from "@uiw/react-codemirror";
import { useEffect, useState } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "./ui/resizable";
import { useIsDarkTheme } from "../hooks/use-is-dark-theme";
import { DEFAULT_RELATION_MAP_EXAMPLE } from "../lib/relationmap-defaults";
import { RelationMapHeader } from "./relation-map-header";
import { RelationMapPreview } from "./relation-map-preview";

const RELATION_MAP_SOURCE_STORAGE_KEY = "relationmap.source";
const RELATION_MAP_CUSTOM_SOURCE_STORAGE_KEY = "relationmap.custom.source";
const RELATION_MAP_ACTIVE_SAMPLE_STORAGE_KEY = "relationmap.activeSample";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export type RelationMapSample = {
  id: string;
  label: string;
};

const RELATION_MAP_SAMPLES: RelationMapSample[] = [
  {
    id: "academic-political-network",
    label: "Academic / Political Path",
  },
  {
    id: "family-business-region",
    label: "Family / Business / Region",
  },
  {
    id: "union-board-network",
    label: "Union / Board / Media",
  },
  {
    id: "turkiye-1940",
    label: "Turkiye / Left / 1940",
  },
  {
    id: "odysseus",
    label: "Odysseus / Greek Mythology",
  }
];

function sampleUrl(sampleId: string, assetBasePath = BASE_PATH) {
  const base = assetBasePath.replace(/\/+$/, "");
  return `${base}/samples/${sampleId}.ftmd`;
}

export interface RelationMapEditorProps {
  /** Base URL prefix for `/samples/*.ftmd` assets. */
  assetBasePath?: string;
  /** Show standalone brand wordmark in toolbar (disable when hosted inside a studio shell). */
  showBrand?: boolean;
  /** Show GitHub link in toolbar (disable when host shell already renders it). */
  showGitHubLink?: boolean;
}

export function RelationMapEditor({
  assetBasePath = BASE_PATH,
  showBrand = true,
  showGitHubLink = true,
}: RelationMapEditorProps = {}) {
  const isDark = useIsDarkTheme();
  const [source, setSource] = useState(DEFAULT_RELATION_MAP_EXAMPLE);
  const [activeSample, setActiveSample] = useState("custom");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const storedSample =
      localStorage.getItem(RELATION_MAP_ACTIVE_SAMPLE_STORAGE_KEY) || "custom";
    const storedSource =
      localStorage.getItem(RELATION_MAP_SOURCE_STORAGE_KEY) ||
      localStorage.getItem(RELATION_MAP_CUSTOM_SOURCE_STORAGE_KEY) ||
      DEFAULT_RELATION_MAP_EXAMPLE;

    setActiveSample(storedSample);
    setSource(storedSource);

    if (storedSample !== "custom") {
      fetch(sampleUrl(storedSample, assetBasePath))
        .then((res) => (res.ok ? res.text() : Promise.reject(res.statusText)))
        .then((text) => {
          setSource(text);
          localStorage.setItem(RELATION_MAP_SOURCE_STORAGE_KEY, text);
        })
        .catch(console.error);
    }
  }, [assetBasePath]);

  const handleSourceChange = (val: string) => {
    setSource(val);
    setActiveSample("custom");
    localStorage.setItem(RELATION_MAP_SOURCE_STORAGE_KEY, val);
    localStorage.setItem(RELATION_MAP_CUSTOM_SOURCE_STORAGE_KEY, val);
    localStorage.setItem(RELATION_MAP_ACTIVE_SAMPLE_STORAGE_KEY, "custom");
  };

  const loadSample = async (sampleId: string) => {
    if (sampleId === "custom") {
      const customSource =
        localStorage.getItem(RELATION_MAP_CUSTOM_SOURCE_STORAGE_KEY) ||
        DEFAULT_RELATION_MAP_EXAMPLE;
      setSource(customSource);
      setActiveSample("custom");
      localStorage.setItem(RELATION_MAP_SOURCE_STORAGE_KEY, customSource);
      localStorage.setItem(RELATION_MAP_ACTIVE_SAMPLE_STORAGE_KEY, "custom");
      return;
    }

    try {
      const res = await fetch(sampleUrl(sampleId, assetBasePath));
      if (!res.ok) throw new Error(`Failed to load sample ${sampleId}`);
      const text = await res.text();
      setSource(text);
      setActiveSample(sampleId);
      localStorage.setItem(RELATION_MAP_SOURCE_STORAGE_KEY, text);
      localStorage.setItem(RELATION_MAP_ACTIVE_SAMPLE_STORAGE_KEY, sampleId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleReset = () => {
    if (activeSample !== "custom") {
      void loadSample(activeSample);
      return;
    }

    setSource(DEFAULT_RELATION_MAP_EXAMPLE);
    localStorage.setItem(RELATION_MAP_SOURCE_STORAGE_KEY, DEFAULT_RELATION_MAP_EXAMPLE);
    localStorage.setItem(
      RELATION_MAP_CUSTOM_SOURCE_STORAGE_KEY,
      DEFAULT_RELATION_MAP_EXAMPLE,
    );
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col h-full overflow-hidden w-full">
      <RelationMapHeader
        activeSample={activeSample}
        samples={RELATION_MAP_SAMPLES}
        onSelectSample={loadSample}
        onReset={handleReset}
        showBrand={showBrand}
        showGitHubLink={showGitHubLink}
      />

      <div className="flex-1 overflow-hidden w-full">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel
            defaultSize={42}
            minSize={25}
            className="flex flex-col border-r bg-background"
          >
            <div className="flex-1 overflow-auto h-full relative">
              <CodeMirror
                value={source}
                height="100%"
                theme={isDark ? "dark" : "light"}
                extensions={[markdown()]}
                onChange={handleSourceChange}
                className="absolute inset-0 text-sm"
              />
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel
            defaultSize={58}
            minSize={35}
            className="flex flex-col bg-background relative"
          >
            <RelationMapPreview source={source} activeSample={activeSample} />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
