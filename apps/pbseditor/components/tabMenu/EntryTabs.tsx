import { EditorFileData, EditorHeader, EditorTab } from "@/types/editor/editor.type";
import { PBSEditorEntry, PBSSchema } from "@/types/pbs/pbs.type";
import { resources } from "@/types/resources";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CircleDot, PlusIcon, X } from "lucide-react";
import { useT } from "next-i18next/client";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from "react";

type EntryTabsProps<S extends PBSSchema> = {
  header: EditorHeader;
  activeEntries: EditorTab<S>[];
  activeUid: string | null;
  allEntries: EditorFileData<S>[];

  blankEntry: () => PBSEditorEntry<S>;

  setActiveEntries: Dispatch<SetStateAction<EditorTab<S>[]>>;
  setActiveUid: Dispatch<SetStateAction<string | null>>;

  createNewEntry: (
    data: PBSEditorEntry<S>, 
    file: string, 
    uid?: string, 
    isImported?: boolean
  ) => EditorTab<S>

  isEntryDirty: (entry?: EditorTab<S> | undefined) => boolean;
}

export default function EntryTabs<S extends PBSSchema>({ header, activeEntries, activeUid, blankEntry, allEntries, setActiveEntries, setActiveUid, createNewEntry, isEntryDirty }: EntryTabsProps<S> ) {

  const [showOverflow, setShowOverflow] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { t: tTabs } = useT("tabs");

  const headerKey = header.plural.toLowerCase().replace(/\s+/g, "") as keyof typeof resources;

  const { t: tHeader } = useT(headerKey);

  const MAX_TAB_WIDTH = 150;
  const MAX_VISIBLE_TABS = 11;
  const MIN_TAB_WIDTH = 88;
  const CONTROLS_WIDTH = 84;

  const containerRef = useRef<HTMLDivElement>(null);

  const [maxTabs, setMaxTabs] = useState(1);
  const [tabWidth, setTabWidth] = useState(MAX_TAB_WIDTH);

  const overflowCount = Math.max(0, activeEntries.length  - maxTabs);
  const visibleTabs = activeEntries.slice(0, maxTabs);
  const overflowTabs = activeEntries.slice(maxTabs);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateSize = () => {
      const availableWidth = Math.max(
        0,
        element.clientWidth - CONTROLS_WIDTH
      );

      const fittingTabs = Math.max(
        1,
        Math.floor(availableWidth / MAX_TAB_WIDTH)
      );

      const nextMaxTabs = Math.min(
        MAX_VISIBLE_TABS,
        fittingTabs
      );

      const nextTabWidth = Math.min(
        MAX_TAB_WIDTH,
        Math.max(
          MIN_TAB_WIDTH,
          Math.floor(availableWidth / nextMaxTabs)
        )
      );

      setMaxTabs(nextMaxTabs);
      setTabWidth(nextTabWidth);
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const closeDropdown = (e: MouseEvent): void => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowOverflow(false);
      }
    };

    document.addEventListener("mousedown", closeDropdown);

    return () => {
      document.removeEventListener("mousedown", closeDropdown);
    };
  }, []);

  const moveTabToVisible = useCallback((uid: string): void => {
    setActiveEntries(prev => {
      const index = prev.findIndex(
        entry => entry.uid === uid 
      );

      if (index === -1 || index < maxTabs) {
        return prev;
      }

      const entry = prev[index];

      const without = prev.filter(
        item => item.uid !== uid
      );

      return [
        ...without.slice(0, maxTabs - 1),
        entry,
        ...without.slice(maxTabs - 1)
      ];
    });

    setActiveUid(uid);
  }, [setActiveEntries, setActiveUid, maxTabs]);

  const addPage = useCallback((): void => {

    const openedEntries = new Set(
      activeEntries.map(
        entry => `${entry.file}:${entry.selectedId}`
      )
    );

    let chosenEntry: PBSEditorEntry<S> | undefined;
    let chosenFile: string | undefined;

    for (const file of allEntries) {
      const match = file.data.entries.find(
        entry => !openedEntries.has(`${file.name}:${entry.id}`)
      );

      if (match) {
        chosenEntry = match;
        chosenFile = file.name;
        break;
      }
    }

    if (!chosenEntry) {
      chosenEntry = blankEntry();
      chosenFile = allEntries[0]?.name;
    }

    if (!chosenFile) return;

    const newEntry = createNewEntry(
      chosenEntry, 
      chosenFile
    );

    setActiveEntries(prev => [
      ...prev.slice(0, maxTabs - 1),
      newEntry,
      ...prev.slice(maxTabs - 1)
    ]);

    setActiveUid(newEntry.uid);
  }, [
    activeEntries,
    allEntries,
    blankEntry,
    createNewEntry,
    setActiveEntries,
    setActiveUid,
    maxTabs
  ]);

  const closePage = useCallback((uid: string): void => {

    if (activeEntries.length <= 1) return;

    const removed = activeEntries.find(entry => entry.uid === uid);

    if (!removed) return;

    if (isEntryDirty(removed)) {
      const confirmed = window.confirm(
        "This entry contains unsaved changes. Close anyway?"
      );

      if (!confirmed) return;
    }

    const updated = activeEntries.filter(entry => entry.uid !== uid);

    setActiveEntries(updated);

    if (uid === activeUid) {
      const index = activeEntries.findIndex(
        entry => entry.uid === uid
      );

      const next = updated[Math.min(index, updated.length - 1)];

      if (next) setActiveUid(next.uid);
    }
  }, [
    activeEntries,
    activeUid,
    isEntryDirty,
    setActiveEntries,
    setActiveUid
  ]);

  const handleKeyDownTabs = useCallback((e: KeyboardEvent): void => {
    if (e.repeat||  !e.ctrlKey) return;

    let index = activeEntries.findIndex(
      entry => entry.uid === activeUid
    );

    const next = Math.min(
      activeEntries.length - 1,
      index + 1
    );
    const prev = Math.max(0, index - 1);

    let targetIndex: number | undefined;

    switch (e.key.toLowerCase()) {
      case "t": {
        e.preventDefault();
        addPage();
        return;
      }

      case "w": {
        e.preventDefault();

        if (activeUid) {
          closePage(activeUid)
        }

        return;
      }

      case "tab": {
        e.preventDefault();

        targetIndex = e.shiftKey ? prev : next;
        break;
      }

      case "pagedown": {
        // Next
        e.preventDefault();
        targetIndex = next;
        break;
      }

      case "pageup": {
        // Previous
        e.preventDefault();
        targetIndex = prev;
        break;
      }

      case "1":
      case "2":
      case "3":
      case "4":
      case "5":
      case "6":
      case "7":
      case "8": {
        // Num Index
        e.preventDefault();

        targetIndex = Math.min(
          Number(e.key) -1,
          activeEntries.length - 1
        );
        break;
      }

      case "9":
        e.preventDefault();

        targetIndex = Math.min(
          maxTabs - 1,
          activeEntries.length - 1
        );
        break;
      default:
        return;
    }

    if (targetIndex === undefined || targetIndex < 0) return;

    const target = activeEntries[targetIndex];

    if (!target) return;

    if (targetIndex >= maxTabs) {
      moveTabToVisible(target.uid);
    } else {
      setActiveUid(target.uid);
    }
  }, [
    activeEntries,
    activeUid,
    addPage,
    closePage,
    moveTabToVisible,
    setActiveUid,
    maxTabs
  ]);

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDownTabs);

    return () => {
      document.removeEventListener("keydown", handleKeyDownTabs);
    };
  }, [handleKeyDownTabs]);

  return (
    <div ref={containerRef} className="flex min-w-0 items-center gap-2 sticky top-0 z-20 w-full bg-gray-900 rounded-t-lg">
      {/* Tabs Container */}
      <motion.div
        layout 
        ref={tabsRef}
        className="flex flex-nowrap flex-1 min-w-px h-8 overflow-hidden"
      >
        <AnimatePresence
          initial={false}
        >
          {visibleTabs.map(entry => {
            const isActive = entry.uid === activeUid;
            return (
              <motion.div
                key={entry.uid}
                layout 
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: tabWidth, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{
                  width: { duration: 0.3, ease: "easeInOut" },
                  opacity: { duration: 0.3, ease: "easeInOut" }
                }}
                className={`group flex-none min-w-0 overflow-hidden transition-colors duration-300 ease-in-out rounded-lg rounded-b-none -mb-2 pb-2 hover:text-gray-100 border-t ${
                  isActive
                    ? "bg-gray-950 hover:bg-gray-700 text-white border-gray-400"
                    : "bg-gray-800 hover:bg-gray-700 text-gray-200 border-gray-800"
                  }
                `}
              >
                <motion.button
                  layout="position"
                  onClick={e => {e.stopPropagation(); setActiveUid(entry.uid); }}
                  onDoubleClick={e => { e.stopPropagation(); closePage(entry.uid); }}
                  className="group relative flex items-center w-full min-w-0 px-2 py-1 border-b-gray-600"
                >
                  {/* Title */}
                  <span className={`truncate group-hover:pr-3 ${
                    isActive && "pr-3"
                  }`}>
                    {entry.tabName || tTabs("newEntry", { header: tHeader("header.name") })}
                  </span>
                  {/* Indicator / Close Button */}
                  {/* Close Button */}
                  <span
                    onClick={e => { e.stopPropagation(); closePage(entry.uid); }}
                    className={`group absolute right-1 flex items-center justify-center rounded-lg transition-all duration-300 ease-in-out hover:bg-gray-800 py-1 ${
                      isActive
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100"
                      }
                    `}
                  >
                    <AnimatePresence>
                      {isEntryDirty(entry) && (
                        <motion.div
                          key="dirty-dot"
                          initial={{ scale: 1, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: "easeInOut" }}
                          className="absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-300 ease-in-out group-hover:opacity-0 group-hover:scale-0"
                        >
                          <CircleDot 
                            size={10}
                            className="text-gray-300 fill-white"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <X
                      className={`group-hover:rotate-180 hover:rotate-360 transition-all duration-300 ease-in-out ${
                        isEntryDirty(entry)
                          ? "opacity-0 group-hover:opacity-100"
                          : "opacity-100"
                        }
                      `}
                      height={20}
                    />
                  </span>
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <button
          onClick={addPage}
          className="group flex-none rounded-lg px-2 ml-1 hover:bg-gray-700 bg-gray-900 transition-all duration-300 ease-in-out"
        >
          <PlusIcon 
            className="group-hover:rotate-180 transition-all duration-300 ease-in-out"
          />
        </button>
      </motion.div>
      {overflowCount >= 1 && (
        <div
          ref={dropdownRef}
          className="sticky z-99"
        >
          <button
            onClick={() => setShowOverflow(prev => !prev)}
            className="group py-1 rounded-lg bg-gray-800 hover:bg-gray-700"
          >
            <ChevronDown
              className={`transition-all duration-300 ease-in-out ${
                showOverflow
                  ? "rotate-0 group-hover:rotate-180"
                  : "rotate-180 group-hover:rotate-360"
                }
              `}
            />
          </button>
          <AnimatePresence>
            {showOverflow && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15, ease: "easeInOut" }}
                className="absolute right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-50 overflow-y-auto max-h-81 overflow-x-hidden"
              >
                {overflowTabs.map(entry => (
                  <button
                    key={entry.uid}
                    onClick={() => { moveTabToVisible(entry.uid); setShowOverflow(false); }}
                    className="block px-3 py-1 w-full text-left hover:bg-gray-700 rounded-lg transition-colors duration-300 ease-in-out"
                  >
                    {entry.tabName || tTabs("newEntry", {
                      header: tHeader("header.name")
                    })}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}