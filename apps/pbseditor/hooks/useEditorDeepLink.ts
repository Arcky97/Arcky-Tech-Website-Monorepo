"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMainRef } from "ui";

import { usePBSConfig } from "@/providers/PBSConfigProvider";

interface DeepLinkController {
  isLoading: boolean;
  files: string[];
  activeIndex: number;
  activeEntry?: { file: string; selectedId: string};
  editorActions: {
    onFileChange: (file: string) => void;
    onSelectChange: (id: string) => void;
  };
}

export function useEditorDeepLink(controller: DeepLinkController) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mainRef = useMainRef();

  const { config, switchActiveProject } = usePBSConfig();

  const appliedTarget = useRef<string | null>(null);

  const projectSlug = searchParams.get("project");
  const fileParam = searchParams.get("file");
  const entryParam = searchParams.get("entry");

  // Resolve ?project=<slug> to a projectId and switch to it if it isn't already active.
  useEffect(() => {
    if (!projectSlug ||config.projects.length === 0) return;

    const match = config.projects.find(p => p.slug === projectSlug);
    if (!match || match.projectId === config.activeProjectId) return;

    void switchActiveProject(match.projectId);
  }, [projectSlug, config.projects, config.activeProjectId, switchActiveProject]);

  // Apply ?file=&entry= to the active tab once entries are loaded. File and entry settle
  // over two passes: changing the file resets the tab's entry, so we re-check on the next
  // render rather than trying to do both in one dispatch.
  useEffect(() => {
    if (controller.isLoading || controller.activeIndex < 0) return;
    if (!fileParam && !entryParam) return;

    const targetKey = `${fileParam ?? ""}:${entryParam ?? ""}`;
    if (appliedTarget.current === targetKey) return;

    if (fileParam && 
      controller.files.includes(fileParam) && 
      controller.activeEntry?.file !== fileParam
    ) {
      controller.editorActions.onFileChange(fileParam);
      return;
    }

    if (entryParam && controller.activeEntry?.selectedId !== entryParam) {
      controller.editorActions.onSelectChange(entryParam);
    }

    appliedTarget.current = targetKey;
  }, [controller, fileParam, entryParam]);

  // Scroll to a field anchor once the target entry has actually rendered.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    if (entryParam && controller.activeEntry?.selectedId !== entryParam) return;

    const mainEl = mainRef?.current;
    const target = document.getElementById(hash);
    if (!mainEl || !target) return;

    const offset = 48;
    const top = target.getBoundingClientRect().top + mainEl.scrollTop - offset;
    mainEl.scrollTo({ top, behavior: "smooth" });
  }, [controller.activeEntry?.selectedId, entryParam, mainRef]);

  // Kepp the the URL in sync with the active project/file/entry so refresh/share/back-forward work.
  useEffect(() => {
    if (controller.isLoading || !controller.activeEntry) return;

    const params = new URLSearchParams(searchParams.toString());
    const activeProject = config.projects.find(p => p.projectId === config.activeProjectId);

    if (activeProject) {
      params.set("project", activeProject.slug);
    } else {
      params.delete("project");
    }

    params.set("file", controller.activeEntry.file);

    if (controller.activeEntry.selectedId) {
      params.set("entry", controller.activeEntry.selectedId);
    } else {
      params.delete("entry");
    }

    const nextUrl = `${pathname}?${params.toString()}${window.location.hash}`;
    const currentUrl = `${pathname}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      router.replace(nextUrl, { scroll: false });
    }
  }, [
    controller.isLoading,
    controller.activeEntry?.file,
    controller.activeEntry?.selectedId,
    config.activeProjectId,
    config.projects,
    pathname,
    router,
    searchParams
  ]);
}