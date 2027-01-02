"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import type { PBSConfig, PBSUserPreferences, PBSProjectConfig, PBSCustomDefinitions } from "@/types/pbsConfig";

import { DEFAULT_CONFIG } from "@/config/defaultConfig";
import { loadPBSConfig, savePBSConfig } from "@/services/pbsConfigStorage";
import { 
  type SyncedProject,
  fetchSyncedPreferences,
  updateSyncedPreferences,
  fetchSyncedProjects,
  createSyncedProject,
  updateSyncedProject,
  deleteSyncedProject
} from "@/services/pbsEditorSync";
import { saveDirectoryHandle } from "@/services/pbsProjectService";
import { LANGUAGE_COOKIE, SUPPORTED_LANGUAGES, setLanguageCookie } from "@/config/languages";
import { usePathname, useRouter } from "next/navigation";
import PBSConfigModal from "@/components/settings/PBSConfigModal";
import { useGoogleAuthContext } from "./GoogleAuthProvider";
import { clearProjectFolder, getProjectFolder } from "@/services/pbsProjectService";
import { clearActivity } from "@/services/pbsActivityLogService";
import { ToastError } from "@/lib/ToastError";

interface PBSConfigContextValue {
  config: PBSConfig;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  isSignedIn: boolean;
  isConfigReady: boolean;
  syncError: string | null;

  updatePreferences: (
    updates: Partial<PBSUserPreferences>
  ) => void;

  updateProject: (
    updates: Partial<PBSProjectConfig>
  ) => void;

  updateDefinitions: (
    updates: Partial<PBSCustomDefinitions>
  ) => void;

  resetConfig: () => void;
  saveNow: () => Promise<void>;

  // Multi-project (signed-in only)
  switchActiveProject: (projectId: string) => Promise<void>;
  createProject: (name: string) => Promise<void>;
  renameProject: (projectId: string, name: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  isConfigModalOpen: boolean;
  openConfigModal: () => void;
  closeConfigModal: () => Promise<void>;
}
const ACTIVE_PROJECT_KEY = "pbs_editor_active_project";

function toLocalConfig(stored: PBSConfig ): PBSConfig {
  return {
    ...structuredClone(DEFAULT_CONFIG),
    ...stored, 
    preferences: { ...DEFAULT_CONFIG.preferences, ...stored.preferences },
    project: { ...DEFAULT_CONFIG.project, ...stored.project },
    definitions: { ...DEFAULT_CONFIG.definitions, ...stored.definitions },
    projects: [],
    activeProjectId: null
  };
}

// Without a project, a signed-in user's defintions would not be saved anywhere
async function createFirstProject(): Promise<SyncedProject> {
  const local = toLocalConfig((await loadPBSConfig()) ?? DEFAULT_CONFIG);
  const created = await createSyncedProject("My Project", {
    plugins: local.project.plugins,
    definitions: local.definitions
  });
  if (!created) throw new ToastError("Failed to create your fist project.");

  const handle = await getProjectFolder();
  if (handle) await saveDirectoryHandle(handle, created.projectId);

  return created;
}

const PBSConfigContext =
  createContext<PBSConfigContextValue | null>(null);

  export function PBSConfigProvider({
    children
  }: {
    children: ReactNode
  }) {
    const router = useRouter();
    const pathname = usePathname();
    const googleAuth = useGoogleAuthContext();

    const [config, setConfig] = useState<PBSConfig>(() =>  structuredClone(DEFAULT_CONFIG));
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
    const [isFirstTimeSetup, setIsFirstTimeSetup] = useState(false);
    const [configSource, setConfigSource] = useState<"local" | "synced">("local");
    const [syncError, setSyncError] = useState<string | null>(null);

    // Load the local cache first - this is always the fastest path to a usable config,
    // regardless of sign-in state. If signed in, the server-sync effect bellow then
    // overrides preferences/project data once it resolves.
    useEffect(() => {
      let cancelled = false;

      async function initialize() {
        try {
          const stored = await loadPBSConfig();

          if (!cancelled && stored) {
            const merged = toLocalConfig(stored);

            setConfig(merged);

            if (!document.cookie.split("; ").some(c => c.startsWith(`${LANGUAGE_COOKIE}=`))) {
              setLanguageCookie(merged.preferences.language);
            }

            if (!merged.setupCompleted) {
              setIsFirstTimeSetup(true);
              setIsConfigModalOpen(true);
            }
          } else {
            const initialConfig = structuredClone(DEFAULT_CONFIG);
            
            await savePBSConfig(initialConfig);

            setConfig(initialConfig);
            setIsFirstTimeSetup(true);
            setIsConfigModalOpen(true);
          }
        } catch (error) {
          if (!cancelled) {
            setError(
              error instanceof Error 
                ? error.message
                : "Failed to load configuration."
            );
          }
        } finally {
          if (!cancelled) {
            setIsLoading(false);
          }
        }
      }

      void initialize();

      return () => {
        cancelled = true;
      };
    }, []);

    const updatePreferences = useCallback(
      (updates: Partial<PBSUserPreferences>) => {
        setConfig(current => ({
          ...current,
          preferences: {
            ...current.preferences,
            ...updates
          }
        }));
      },
      []
    );

    const updateProject = useCallback(
      (updates: Partial<PBSProjectConfig>) => {
        setConfig(current => ({
          ...current,
          project: {
            ...current.project,
            ...updates
          }
        }));
      },
      [] 
    );

    const updateDefinitions = useCallback(
      (updates: Partial<PBSCustomDefinitions>) => {
        setConfig(current => ({
          ...current,
          definitions: {
            ...current.definitions,
            ...updates
          }
        }));
      },
      []
    );

    const resetConfig = useCallback(() => {
      setConfig(structuredClone(DEFAULT_CONFIG));
    }, []);

    const applyProject = useCallback(async (
      projects: SyncedProject[],
      projectId: string,
      preferences?: Partial<PBSUserPreferences> | null
    ) => {
      const match = projects.find(p => p.projectId === projectId);
      if (!match) throw new ToastError("Project not found.");

      const handle = await getProjectFolder(projectId);
      localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);

      setConfig(current => ({
        ...current,
        preferences: { 
          ...current.preferences, 
          ...preferences 
        },
        activeProjectId: projectId,
        projects: projects.map(({ projectId, name, slug }) => ({
          projectId,
          name,
          slug
        })),
        project: {
          fileAccess: Boolean(handle),
          pbsFolder: handle?.name ?? "",
          plugins: { 
            ...DEFAULT_CONFIG.project.plugins, 
            ...match.plugins 
          }
        },
        definitions: { 
          ...DEFAULT_CONFIG.definitions, 
          ...match.definitions 
        }
      }));
      setConfigSource("synced");
    }, []);

    const switchActiveProject = useCallback(async (
      projectId: string
    ) => {
      try {
        await applyProject(await fetchSyncedProjects(), projectId);
        setError(null);
      } catch (error) {
        setError(error instanceof Error 
          ? error.message 
          : "Failed to switch projects."
        );
      }
    }, [applyProject])

    const createProject = useCallback(
      async (name: string) => {
        try {
          const created = await createSyncedProject(name);
          if (!created) throw new Error("Failed to create project");

          setConfig(current => ({
            ...current,
            projects: [
              ...current.projects, { 
                projectId: created.projectId, 
                name: created.name, 
                slug: created.slug 
              }
            ]
          }));

          await switchActiveProject(created.projectId);
        } catch (error) {
          setError(error instanceof Error 
            ? error.message 
            : "Faield to create project."
          );
          throw error;
        }
      }, 
      [switchActiveProject]
    );

    const renameProject = useCallback(
      async (projectId: string, name: string) => {
        try {
          const updated = await updateSyncedProject(projectId, {
            name
          });
          if (!updated) throw new Error("Failed to rename project.");

          setConfig(current => ({
            ...current,
            projects: current.projects.map(p => 
              p.projectId === projectId 
                ? { 
                    ...p, 
                    name: updated.name, 
                    slug: updated.slug 
                  } 
                : p
            )
          }))
        } catch (error) {
          setError(error instanceof Error 
            ? error.message 
            : "Failed to rename project."
          );
          throw error;
        }
      }, 
      []
    );

    const deleteProject = useCallback(
      async (projectId: string) => {
        try {
          const removed = await deleteSyncedProject(projectId);
          if (!removed) throw new Error("Failed to delete project.");

          await clearProjectFolder(projectId);
          await clearActivity(projectId);

          const wasActive = config.activeProjectId === projectId;
          const remaining = config.projects.filter(p => p.projectId !== projectId);

          setConfig(current => ({
            ...current,
            projects: current.projects.filter(p => p.projectId !== projectId)
          }));
 
          if (wasActive) {
            if (remaining[0]) {
              await switchActiveProject(remaining[0].projectId);
            } else {
              setConfig(current => ({
                ...current,
                activeProjectId: null,
                project: structuredClone(DEFAULT_CONFIG.project),
                definitions: structuredClone(DEFAULT_CONFIG.definitions)
              }));
            }
          }
        } catch (error) {
          setError(error instanceof Error 
            ? error.message 
            : "Failed to delete project."
          );
          throw error;
        }
      }, 
      [config.activeProjectId, config.projects, switchActiveProject]
    );

    // On sign-in, the server becomes the source of truth: pull preferences + the project
    // list, then resolve which project should be active (keep the current one if it still
    // exists, otherwise fall back to the first one).
    useEffect(() => {
      if (isLoading || googleAuth.status !== "signed-in") return;

      let cancelled = false;

      async function syncFromServer() {
        setSyncError(null);

        try {
          const [preferences, existing] = await Promise.all([
            fetchSyncedPreferences(),
            fetchSyncedProjects()
          ]);
          if (cancelled) return;

          const projects = existing.length ? existing : [await createFirstProject()];
          const slug = new URLSearchParams(window.location.search).get("project");
          const remembered = localStorage.getItem(ACTIVE_PROJECT_KEY);
          const target =
            projects.find(p => p.slug === slug) ?? 
            projects.find(p => p.projectId === remembered) ??
            projects[0];

          if (target) await applyProject(projects, target.projectId, preferences);
        } catch (error) {
          if (!cancelled) {
            setSyncError(error instanceof Error 
              ? error.message 
              : "Failed to load your synced data."
            );
          }
        }
      }

      void syncFromServer();

      return () => { cancelled = true; };
    }, [isLoading, googleAuth.status, applyProject]);

    // Restore the local state after logout
    useEffect(() => {
      if (googleAuth.status !== "signed-out" || configSource !== "synced") return;

      let cancelled = false;

      void loadPBSConfig()
        .then(stored => {
          if (cancelled) return;
          setConfig(toLocalConfig(stored ?? DEFAULT_CONFIG));
          setConfigSource("local");
        })
        .catch(() => {
          if (!cancelled) setSyncError("Failed to restore our local settings.");
        });

      return () => { cancelled = true; };
    }, [googleAuth.status, configSource]);

    // IndexedDB stays a cache in both states - cheap, always kept warm for instant reloads.
    useEffect(() => {
      if (isLoading || configSource !== "local") return;

      let cancelled = false;

      const timeout = window.setTimeout(async () => {
        setIsSaving(true);

        try {
          await savePBSConfig(config);

          if (!cancelled) setError(null);
        } catch (error) {
          if (!cancelled) {
            setError(
              error instanceof Error
                ? error.message
                : "Failed to save configuration"
            );
          }
        } finally {
          if (!cancelled) setIsSaving(false);
        }
      }, 300);

      return () => {
        cancelled = true;
        window.clearTimeout(timeout);
      };
    }, [config, isLoading, configSource]);

    // When signed in, also push preferences to the server (debounced).
    useEffect(() => {
      if (isLoading || googleAuth.status !== "signed-in" || configSource !== "synced") return;

      let cancelled = false;

      const timeout = window.setTimeout(async () => {
        try {
          await updateSyncedPreferences(config.preferences);
          if (!cancelled) setError(null);
        } catch (error) {
          if (!cancelled) {
            setError(error instanceof Error
              ? error.message 
              : "Failed to sync preferences to the server."
            );
          }
        }
      }, 500);

      return () => {
        cancelled = true;
        window.clearTimeout(timeout);
      };
    }, [isLoading, googleAuth.status, config.preferences, configSource]);

    // When signed in, also push the active project's plugins/definitions (debounced).
    useEffect(() => {
      if (isLoading || googleAuth.status !== "signed-in" || configSource !== "synced" || !config.activeProjectId) return;

      let cancelled = false;
      const projectId = config.activeProjectId;

      const timeout = window.setTimeout(async () => {
        try {
          await updateSyncedProject(projectId, {
            plugins: config.project.plugins,
            definitions: config.definitions
          })

          if (!cancelled) setError(null);
        } catch (error) {
          if (!cancelled) {
            setError(error instanceof Error 
              ? error.message 
              : "Failed to sync project to the server."
            );
          }
        }
      }, 500);

      return () => {
        cancelled = true;
        window.clearTimeout(timeout);
      };
    }, [
      isLoading,
      googleAuth.status,
      config.activeProjectId,
      config.project.plugins,
      config.definitions,
      configSource
    ]);

    const persist = useCallback(async (
      next: PBSConfig
    ) => {
      if (configSource === "local") {
        await savePBSConfig(next);
        return;
      }

      // Locally, only remember that setup was completed on this device
      const local = (await loadPBSConfig()) ?? DEFAULT_CONFIG;

      await Promise.all([
        savePBSConfig({ 
          ...local, 
          setupCompleted: next.setupCompleted
        }),
        updateSyncedPreferences(next.preferences),
        next.activeProjectId
          ? updateSyncedProject(next.activeProjectId, {
              plugins: next.project.plugins,
              definitions: next.definitions
            })
          : null
      ]);
    }, [configSource]);

    const saveNow = useCallback(async () => {
      setIsSaving(true);

      try {
        await persist(config);
        setError(null);
      } catch (error) {
        const message =
          error instanceof Error 
            ? error.message
            : "Failed to save configuration";

        setError(message);
        throw error;
      } finally {
        setIsSaving(false);
      }
    }, [config, persist]);

    const openConfigModal = useCallback(() => {
      setIsConfigModalOpen(true);
    }, []);

    // persist first, then switch route: navigating remounts this provider and would drop pending state
    const applyLanguage = useCallback((lng: string) => {
      const pathSegments = pathname.split("/").filter(Boolean);
      const currentLocale = pathSegments[0];
      
      const currentIsLocale = (
        SUPPORTED_LANGUAGES as readonly string[]
      ).includes(currentLocale);

      const routeSegments = currentIsLocale
        ? pathSegments.slice(1)
        : pathSegments;

      const nextPath = `/${[lng, ...routeSegments].join("/")}${
        window.location.search
      }${window.location.hash}`;

      if (pathname === nextPath.split(/[?#]/)[0]) {
        setLanguageCookie(lng);
        return;
      }

      setLanguageCookie(lng);
      router.replace(nextPath);
    }, [pathname, router]);

    const closeConfigModal = useCallback(async () => {
      setIsConfigModalOpen(false);

      try {
        await persist(config);
        setError(null);
        applyLanguage(config.preferences.language);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to save configuration"
        );
      }
    }, [config, persist, applyLanguage]);

    const completeFirstTimeSetup = useCallback(async () => {
      try {
        const updatedConfig = config.setupCompleted
          ? config
          : { ...config, setupCompleted: true };

        await persist(updatedConfig);

        if (!config.setupCompleted) {
          setConfig(updatedConfig);
          setTimeout(() => (
            setIsFirstTimeSetup(false)
          ), 500); 
        }
        
        setIsConfigModalOpen(false);
        setError(null);
        applyLanguage(updatedConfig.preferences.language);
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to complete initial setup."
        );
      }
    }, [config, persist, applyLanguage]);

    const expectedSource =
      googleAuth.status === "signed-in" 
        ? "synced" 
        : googleAuth.status === "signed-out" 
          ? "local" 
          : configSource;

    const isConfigReady = 
      !isLoading && 
      googleAuth.status !== "checking" && 
      configSource === expectedSource;

    const value = useMemo(
      () => ({
        config,
        isLoading,
        isSaving,
        error,
        isSignedIn: googleAuth.status === "signed-in",
        isConfigReady,
        syncError,
        updatePreferences,
        updateProject,
        updateDefinitions,
        resetConfig,
        saveNow,
        switchActiveProject,
        createProject,
        renameProject,
        deleteProject,
        isConfigModalOpen,
        openConfigModal,
        closeConfigModal
      }),
      [
        config,
        isLoading,
        isSaving,
        error,
        googleAuth.status,
        isConfigReady,
        syncError,
        updatePreferences,
        updateProject,
        updateDefinitions,
        resetConfig,
        saveNow,
        switchActiveProject,
        createProject,
        renameProject,
        deleteProject,
        isConfigModalOpen,
        openConfigModal,
        closeConfigModal
      ]
    );

    return (
      <PBSConfigContext.Provider value={value}>
        {children}

        <PBSConfigModal
          isOpen={isConfigModalOpen}
          onCompleteSetup={completeFirstTimeSetup}
          onClose={closeConfigModal}
          requireSetup={isFirstTimeSetup}
        />
      </PBSConfigContext.Provider>
    );
  }

  export function usePBSConfig() {
    const context = useContext(PBSConfigContext);

    if (!context) {
      throw new Error(
        "usePBSConfig must be used within PBSConfigProvider."
      );
    }

    return context;
  }