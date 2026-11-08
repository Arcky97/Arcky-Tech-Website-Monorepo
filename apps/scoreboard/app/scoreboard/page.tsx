"use client";
import { ColorButton } from "ui"; 
import FadeImage from "@/components/FadeImage";
import Dropdown from "@/components/Dropdown";
import StateRadio from "@/components/RadioButtons";
import { SpeciesEntry } from "@/lib/getAllSpecies";
import { Episode, PokemonState, SideEvent } from "@/lib/episodes";
import { parseBattleFormat, parseTimecode } from "@/lib/timecode";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface SpeciesType {
  species: string;
  state: PokemonState | "";
}

type Row = {
  left: SpeciesType;
  right: SpeciesType;
}

const POKEBALL_OPTIONS = [
  { label: "1v1", value: 1 },
  { label: "2v2", value: 2 },
  { label: "3v3", value: 3 },
  { label: "4v4", value: 4 },
  { label: "5v5", value: 5 },
  { label: "6v6", value: 6 },
];

const SLIDE_TRANSITION = { duration: 0.6, ease: "easeInOut" as const };
const FADE_TRANSITION = { duration: 0.8, ease: "easeInOut" as const };

type Phase = "intro" | "gameplay" | "outro";

type UpcomingChange = {
  offset: number;
  timecode: string;
  label: string;
};

export default function Scoreboard() {
  const [options, setOptions] = useState<SpeciesEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [phase, setPhase] = useState<Phase>("intro");
  const [selectedPokeballs, setSelectedPokeballs] = useState<number>(1);
  const [resetKey, setResetKey] = useState(0);
  const [backgroundKey, setBackgroundKey] = useState(0);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [selectedEpisodeId, setSelectedEpisodeId] = useState("");
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [clock, setClock] = useState({ startedAt: 0, now: 0 });
  const [upcomingChanges, setUpcomingChanges] = useState<UpcomingChange[]>([]);

  const [rows, setRows] = useState<Row[]>([
    {
      left: { species: "", state: "" },
      right: { species: "", state: "" }
    }
  ]);

  useEffect(() => {
    async function fetchOptions() {
      try {
        const res = await fetch("/api/scoreboard");
        if (!res.ok) throw new Error("Failed to fetch scoreboard options");
        setOptions(await res.json());
      } catch (error) {
        setError("An error occured while fetching options for scoreboard.");
        console.error("Error fetching options for scoreboard:", error);
      }
    }
    fetchOptions();
  }, []);

  // Episodes are optional: without the file the page simply stays in manual mode.
  useEffect(() => {
    fetch("/episodes.json", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setEpisodes(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching episodes:", err));
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (!activeEpisode || phase !== "gameplay") return;
    const startedAt = Date.now();
    const interval = setInterval(() => setClock({ startedAt, now: Date.now() }), 250);
    return () => {
      clearInterval(interval);
      setClock({ startedAt: 0, now: 0 });
    };
  }, [activeEpisode, phase]);

  const formatCountdown = (ms: number) => {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    if (minutes === 0) return `${seconds} second${seconds === 1 ? "" : "s"}`;
    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  };

  const elapsedMs = clock.startedAt ? clock.now - clock.startedAt : 0;
  const nextOffset = upcomingChanges.find((change) => change.offset > elapsedMs)?.offset;
  const nextChanges = nextOffset === undefined
    ? []
    : upcomingChanges.filter((change) => change.offset === nextOffset);

  const emptyRows = (count: number): Row[] =>
    Array.from({ length: count }, () => ({
      left: { species: "", state: "" },
      right: { species: "", state: "" }
    }));

  // Accepts a species name ("Bulbasaur") or file name ("001-Bulbasaur" / "001-Bulbasaur.png").
  const resolveSpeciesFile = (input: string): string | null => {
    const needle = input.trim().toLowerCase().replace(/\.(png|svg)$/, "");
    const match = options.find(({ name, file }) =>
      name.toLowerCase() === needle ||
      file.toLowerCase().replace(/\.(png|svg)$/, "") === needle
    );
    return match?.file ?? null;
  };

  const applyEvent = (side: "left" | "right", file: string, state: PokemonState) => {
    setRows((prev) => {
      let target = prev.findIndex((row) => row[side].species === file);
      if (target === -1) target = prev.findIndex((row) => !row[side].species);
      if (target === -1) {
        console.warn(`No free row on the ${side} side for ${file}`);
        return prev;
      }

      return prev.map((row, idx): Row => {
        if (idx === target) return { ...row, [side]: { species: file, state } };
        if (state === "active" && row[side].state === "active") {
          return { ...row, [side]: { ...row[side], state: "idle" } };
        }
        return row;
      });
    });
  };

  const startEpisode = (episode: Episode) => {
    const startMs = parseTimecode(episode.start);
    const rowCount = parseBattleFormat(episode.format);

    if (startMs === null || rowCount === null) {
      setLaunchError(`Episode "${episode.id}" has an invalid start timecode or format.`);
      return;
    }

    const schedule = (events: SideEvent[], side: "left" | "right") => {
      events.forEach((event) => {
        const at = parseTimecode(event.timestamp);
        const file = resolveSpeciesFile(event.pokemon);
        if (at === null || !file) {
          console.warn(`Skipping invalid event for "${event.pokemon}" at "${event.timestamp}"`);
          return;
        }
        const offset = Math.max(0, at - startMs);
        upcoming.push({
          offset,
          timecode: event.timestamp,
          label: `${side === "left" ? "Player" : "Opponent"}: ${event.pokemon}${event.state ? ` (${event.state})` : ""}`
        });
        timersRef.current.push(
          setTimeout(() => applyEvent(side, file, event.state ?? "active"), offset)
        );
      });
    };

    const upcoming: UpcomingChange[] = [];

    clearTimers();
    setLaunchError(null);
    setActiveEpisode(episode);
    setRows(emptyRows(rowCount));
    setBackgroundKey((k) => k + 1);
    setPhase("gameplay");

    // The player is shown on the left and the opponent on the right.
    schedule(episode.player ?? [], "left");
    schedule(episode.opponent ?? [], "right");

    const endMs = episode.end ? parseTimecode(episode.end) : null;
    if (endMs !== null) {
      const offset = Math.max(0, endMs - startMs);
      upcoming.push({ offset, timecode: episode.end as string, label: "Outro" });
      timersRef.current.push(setTimeout(handleOutro, offset));
    }

    setUpcomingChanges(upcoming.sort((a, b) => a.offset - b.offset));
  };

  const handleStartGameplay = () => {
    const episode = episodes.find((ep) => ep.id === selectedEpisodeId);
    if (episode) {
      startEpisode(episode);
      return;
    }

    setActiveEpisode(null);
    setRows(emptyRows(selectedPokeballs));
    setBackgroundKey((k) => k + 1);
    setPhase("gameplay");
  };

  const handleOutro = () => {
    clearTimers();
    setPhase("outro");
  };

  const handleReset = () => {
    clearTimers();
    setActiveEpisode(null);
    setPhase("intro");
    setResetKey((k) => k + 1);
  };

  useEffect(() => {
    const handleFullScreenChange = () => {
      const isFull =
        window.innerHeight === screen.height &&
        window.innerWidth === screen.width;
      setIsFullScreen(isFull);
    };

    document.addEventListener("fullscreenchange", handleFullScreenChange);
    window.addEventListener("resize", handleFullScreenChange);

    handleFullScreenChange();

    return () => {
      document.removeEventListener("fullscreenchange", handleFullScreenChange);
      window.removeEventListener("resize", handleFullScreenChange);
    };
  }, []);

  useEffect(() => {
    const navbar = document.getElementById("navbar");
    if (!navbar) return;

    if (isFullScreen) {
      navbar.style.top = "-48px";
      window.scrollTo({ top: 48, behavior: "smooth" })
      document.body.style.overflow = "hidden";
    } else {
      navbar.style.top = "0";
      document.body.style.overflow = "";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [isFullScreen]);

  if (options.length < 1) {
    return <p className="mt-8 text-center text-white">Loading...</p>
  }

  if (error) {
    return <p className="mt-8 text-center text-red-500">{error}</p>
  }

  const handleRowChange = (
    rowIndex: number,
    side: "left" | "right",
    field: "species" | "state",
    value: string
  ) => {
    setRows(prev => {
      const activeIndex = prev.findIndex(
        (row, idx) => idx !== rowIndex && row[side].state === "active"
      );

      const updateRows = [...prev];
      let timeout = 0;

      if (activeIndex !== -1) {
        updateRows[activeIndex] = {
          ...updateRows[activeIndex],
          [side]: {
            ...updateRows[activeIndex][side],
            state: "idle"
          }
        };
        timeout = 1000;
      }

      setTimeout(() => {
        setRows(current => {
          return current.map((row, idx) => {
            if (idx !== rowIndex) return row;

            if (field === "species") {
              return {
                ...row,
                [side]: {
                  species: value,
                  state: value ? "active" : ""
                }
              };
            }
            return {
              ...row,
              [side]: { ...row[side], [field]: value}
            }
          });
        });
      }, timeout);
      return updateRows;
    });
  };

  const addRow = () => {
    if (rows.length < 6) {
      setRows(prev =>[
        ...prev,
        {
          left: { species: "", state: "" },
          right: { species: "", state: "" }
        }
      ]);
    }
  };

  const removeRow = () => {
    if (rows.length > 1) {
      setRows(prev => prev.slice(0, -1));
    }
  };

  const setDynamicSize = (state: string): number => {
    let size = 120;
    switch (state) {
      case "active":
        size = 168;
        break;
      case "idle":
        size = 128;
        break;
      case "defeated":
        size = 112;
        break;
    }
    return size;
  };

  const speciesOptions = options.map(({ name, file }) => ({
    value: file,
    label: name
  }));

  const getImageSrc = (species: string, state: string) => {
    if (!species || species === "empty") {
      return "/images/scoreboard/000.png";
    } else {
      return `/images/scoreboard/${state || "active"}/${species}`;
    };
  };

  const getPaddingByIndex = (side: string, index: number) => {
    if (index === 0 || index === 5) {
      return side === "left" ? "pl-11" : "pr-11";
    } else if (index === 1 || index === 4) {
      return side === "left" ? "pl-8" : "pr-8";
    } else {
      return side === "left" ? "pl-5" : "pr-5";
    }
  };

  return (
    <>
      {/* Background wrapper */}
      <div className="relative min-h-screen w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size background panned via CSS, not a responsive content image */}
        <img
          key={backgroundKey}
          src="/images/random-wheel/background.png"
          alt=""
          width={2560}
          height={1440}
          className="absolute top-1/2 left-1/2 -z-10 w-[2560px] h-360 max-w-none RandomWheelBackgroundPan pointer-events-none select-none"
        />
        {/* Intro Phase */}
        {phase === "intro" && (
          <motion.div
            className="flex flex-col items-center justify-center min-h-[calc(100dvh-189px)] gap-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={FADE_TRANSITION}
          >
            <h1 className="head1">Scoreboard</h1>
            <p className="text-center text-body max-w-xl">
              {activeEpisode || selectedEpisodeId
                ? "Episode mode: format and events come from episodes.json"
                : "Select the number of pokeballs for this battle"}
            </p>

            {episodes.length > 0 && (
              <select
                value={selectedEpisodeId}
                onChange={(e) => setSelectedEpisodeId(e.target.value)}
                className="px-4 py-2 rounded-lg bg-gray-700 text-white"
              >
                <option value="">Manual</option>
                {episodes.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.title ?? ep.id} ({ep.format})
                  </option>
                ))}
              </select>
            )}

            {!selectedEpisodeId && (
              <div className="flex gap-4 flex-wrap justify-center">
                {POKEBALL_OPTIONS.map(({ label, value }) => (
                  <button
                    key={value}
                    onClick={() => setSelectedPokeballs(value)}
                    className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
                      selectedPokeballs === value
                        ? "bg-blue-600 text-white scale-105"
                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {launchError && <p className="text-red-500">{launchError}</p>}
            <ColorButton
              color="green-600"
              text="Start Battle"
              action={handleStartGameplay}
            />
          </motion.div>
        )}

        {/* Gameplay + Outro Phase */}
        {phase !== "intro" && (
          <div key={resetKey} className="w-full">
            {/* Fixed Control Buttons - centered */}
            <div
              className={`fixed ${isFullScreen ? "top-5" : "top-26"} transition-all duration-600 ease-in-out left-1/2 -translate-x-1/2 mx-auto z-50 flex flex-col items-center gap-2`}
            >
              <div className="space-x-4">
              {!activeEpisode && (
                <>
                  <ColorButton
                    color="blue-700"
                    text="Add Row"
                    action={addRow}
                    disabled={rows.length === 6}
                  />
                  <ColorButton
                    color="red-700"
                    text="Remove Row"
                    action={removeRow}
                    disabled={rows.length === 1}
                  />
                </>
              )}
              <ColorButton
                color="amber-700"
                text="End Battle"
                action={handleOutro}
              />
              </div>
              {activeEpisode && phase === "gameplay" && (
                <p className="text-white text-center whitespace-nowrap bg-black/60 rounded px-3 py-1">
                  {nextChanges.length > 0
                    ? `Next change in ${formatCountdown(nextOffset! - elapsedMs)} at ${nextChanges[0].timecode} · ${nextChanges.map((c) => c.label).join(", ")}`
                    : "No more changes"}
                </p>
              )}
            </div>

            {/* Scoreboard grid with pokeballs sliding in */}
            <div className="w-full grid grid-cols-2 gap-8 pt-15">
              {/* Left Column */}
              <motion.div
                className="flex flex-col gap-1"
                initial={{ x: "-100%", opacity: 0 }}
                animate={phase === "outro" ? { x: "-100%", opacity: 0 } : { x: 0, opacity: 1 }}
                transition={SLIDE_TRANSITION}
                onAnimationComplete={() => {
                  if (phase === "outro") handleReset();
                }}
              >
                {rows.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex justify-between items-center"
                  >
                    <div className={`${getPaddingByIndex("left", rowIndex)} pt-5`}>
                      {/* Left Image */}
                      <FadeImage
                        src={getImageSrc(row.left.species, row.left.state)}
                        alt={`Left Species ${rowIndex}`}
                        size={setDynamicSize(row.left.state)}
                      />
                    </div>
                    <div className={`flex mr-15 rounded-full p-4 gap-4 ${activeEpisode ? "invisible" : ""}`}>
                      {/* Left Controls */}
                      <Dropdown
                        index={rowIndex}
                        options={speciesOptions}
                        onChange={(value) =>
                          handleRowChange(rowIndex, "left", "species", value)
                        }
                      />
                      <StateRadio
                        rowIndex={rowIndex}
                        side="left"
                        selectedState={row.left.state}
                        species={row.left.species}
                        onChange={(newState) =>
                          handleRowChange(rowIndex, "left", "state", newState)
                        }
                      />
                    </div>
                  </div>
                ))}
              </motion.div>
              {/* Right Column */}
              <motion.div
                className="flex flex-col gap-1"
                initial={{ x: "100%", opacity: 0 }}
                animate={phase === "outro" ? { x: "100%", opacity: 0 } : { x: 0, opacity: 1 }}
                transition={SLIDE_TRANSITION}
              >
                {rows.map((row, rowIndex) => (
                  <div
                    key={rowIndex}
                    className="flex justify-between items-center"
                  >
                    <div className={`flex ml-15 rounded-full p-4 gap-4 ${activeEpisode ? "invisible" : ""}`}>
                      {/* Right Controls */}
                      <Dropdown
                        index={rowIndex}
                        options={speciesOptions}
                        onChange={(value) =>
                          handleRowChange(rowIndex, "right", "species", value)
                        }
                      />
                      <StateRadio
                        rowIndex={rowIndex}
                        side="right"
                        selectedState={row.right.state}
                        species={row.right.species}
                        onChange={(newState) =>
                          handleRowChange(rowIndex, "right", "state", newState)
                        }
                      />
                    </div>
                    <div className={`${getPaddingByIndex("right", rowIndex)} pt-5`}>
                      {/* Right Image */}
                      <FadeImage
                        src={getImageSrc(row.right.species, row.right.state)}
                        alt={`Right Species ${rowIndex}`}
                        size={setDynamicSize(row.right.state)}
                      />
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}