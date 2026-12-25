"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { getColorFromTailwindString } from "ui";

export interface ActionMenuItem {
  key: string;
  label: string;
  action?: () => void;
  color?: string;
  disabled?: boolean;
}

interface ActionMenuProps {
  triggerLabel: string;
  items: ActionMenuItem[];
}

export default function ActionMenu({ triggerLabel, items }: ActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(open => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="border select-none text-sm md:text-base text-white px-2 py-1 md:px-3 md:py-2 rounded-lg border-green-700 bg-green-700 cursor-pointer flex items-center gap-1 w-full justify-center"
      >
        {triggerLabel}
        <ChevronDown
          size={16}
          className={clsx("transition-transform", isOpen && "rotate-180")}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            role="menu"
            className="absolute right-0 mt-2 w-48 rounded-lg border border-gray-700 bg-gray-900 shadow-lg z-50 overflow-hidden"
          >
            {items.map(item => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  item.action?.();
                  setIsOpen(false);
                }}
                className={clsx(
                  "block w-full text-left px-3 py-2 text-sm text-white hover:bg-white/10 transition-colors", item.disabled && "opacity-50 cursor-default"
                )}
                style={{
                  color: item.color 
                    ? getColorFromTailwindString(item.color)
                    : undefined
                }}
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}