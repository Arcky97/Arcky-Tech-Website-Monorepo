import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, CircleDot, PlusIcon, X } from "lucide-react";
import { useT } from "next-i18next/client";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";

type EntryTabsProps = {
  header: string;
  activeEntries: Record<string, string>[];
  activeUid: string;
  allEntries: any[];
  blankEntry: () => any;
  setActiveEntries: Dispatch<SetStateAction<any[]>>;
  setActiveUid: (uid: string) => void;
  createNewEntry: (entry: any, file: any) => void;
  isEntryDirty: (entry: any) => boolean;
}

export default function EntryTabs({ header, activeEntries, activeUid, blankEntry, allEntries, setActiveEntries, setActiveUid, createNewEntry, isEntryDirty }: EntryTabsProps ) {
/*
  const [showOverflow, setShowOverflow] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const activeEntriesRef = useRef(activeEntries);
  const activeUidRef = useRef(activeUid);
  const { t: tTabs } = useT("tabs");

  const maxTabs = 11;
  const overflowCount = Math.max(0, activeEntries.length  - maxTabs);
  const visibleTabs = activeEntries.slice(0, maxTabs);
  const overflowTabs = activeEntries.slice(maxTabs);

  useEffect(() => {
    const close = (e: MouseEvent): void => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target as Node)) {
        setShowOverflow(false);
      }
    };

    document.addEventListener("mousedown", close);

    const handleKeyDownTabs = (e: KeyboardEvent): void => {
      if (e.repeat) return;
      if (!e.ctrlKey) return;

      let index = activeEntriesRef.current.findIndex(
        entry => entry.uuid === activeUidRef.current
      );

      const next = Math.min(
        activeEntriesRef.current.length - 1,
        index + 1
      );

      const prev = Math.max(0, index - 1);

      let newUid: string | undefined;

      switch (e.key.toLowerCase()) {
        case "t": {
          e.preventDefault();
          addPage();
          break;
        }

        case "w": {
          e.preventDefault();
          closePage(activeUidRef.current);
          break;
        }

        case "tab": {
          e.preventDefault();

          if (e.shiftKey) {
            // Previous
            newUid = getUidByIndex(prev);
            index = prev;
          } else {
            // Next
            newUid = getUidByIndex(next);
            index = next;
          }
          break;
        }

        case "pagedown": {
          // Next
          e.preventDefault();
          newUid = getUidByIndex(next);
          index = next;
          break;
        }

        case "pageup": {
          // Previous
          e.preventDefault();
          newUid = getUidByIndex(prev);
          index = prev;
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

          index = Math.max(
            0,
            Math.min(
              Number(e.key) -1,
              activeEntriesRef.current.length - 1
            )
          );

          newUid = getUidByIndex(index);
          break;
        }

        case "9": {
          e.preventDefault();

          newUid = getUidByIndex(
            Math.min(
              maxTabs - 1,
              activeEntriesRef.current.length - 1
            )
          );

          break;
        }
      }

      if (newUid) {
        if (next === index && index === maxTabs) {
          moveTabToVisible(newUid);
        } else {
          setActiveUid(newUid);
        }
      }
    };

    document.addEventListener("keydown", handleKeyDownTabs);

    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", handleKeyDownTabs);
    };
  }, [allEntries]);

  useEffect(() => {
    activeEntriesRef.current = activeEntries;
    activeUidRef.current = activeUid;
  }, [activeEntries, activeUid]);


  const getUidByIndex = (index: number): string | undefined => {
    const entries = activeEntriesRef.current.map(entry => entry.uid);
    return entries[index];
  }

  const moveTabToVisible = (uid: string): void => {
    const index = activeEntries.findIndex(entry => entry.uid === uid);

    if (index === -1) return;

    const entry = activeEntries[index];

    const without = activeEntries.filter(entry => entry.uid !== uid);

    const newList = [
      ...without.slice(0, maxTabs - 1),
      entry,
      ...without.slice(maxTabs -1)
    ];

    setActiveEntries(newList);
    setActiveUid(uid);
  };

  const addPage = (): void => {
    const currentEntries = activeEntriesRef.current;

    const openIds = new Set(
      currentEntries.map(entry => entry.selectedId)
    );

    let chosenEntry: any | null = null;
    let chosenFile: string | undefined;

    for (const file of allEntries) {
      const match = file.data.entries.find(
        entry => !openIds.has(entry.id)
      );

      if (match) {
        chosenEntry = match;
        chosenFile = file.name;
        break;
      }
    }

    if (!chosenEntry) {
      chosenEntry = blankEntry();
      chosenFile = allEntries[0]?.name;$
    }

    const newEntry = createNewEntry(chosenEntry, chosenFile);

    setActiveUid(newEntry.uid);

    setActiveEntries(prev => [
      ...prev.slice(0, maxTabs - 1),
      newEntry,
      ...prev.slice(maxTabs - 1)
    ]);
  };

  const closePage = (uid: string): void => {
    const currentEntries = activeEntriesRef.current;
    const currentUid = activeUidRef.current;

    if (currentEntries.length === 1) return;

    const updated = currentEntries.filter(entry => entry.uid !== uid);
    const removed = currentEntries.find(entry => entry.uid === uid);

    if (!removed) return;

    if (isEntryDirty(removed)) {
      // Confirm modal to remove entry
    }

    setActiveEntries(updated);

    if (uid === currentUid) {
      const index = currentEntries.findIndex(
        entry => entry.uid === uid
      );

      const next = updated[Math.min(index, updated.length - 1)];

      if (next) setActiveUid(next.uid);
    }
  };
*/
  return (
    <div className="flex items-center gap-2 sticky top-0 z-20 w-full bg-gray-900 rounded-t-lg">
      {/* Tabs Container */}
    </div>
  )
}