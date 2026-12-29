"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { UnderConstruction } from "ui";

import { usePBSConfig } from "@/providers/PBSConfigProvider";
import { ActivityEntry, listActivity } from "@/services/pbsActivityLog";

export default function Home() {
  const { config, isSignedIn } = usePBSConfig();
  const { lng } = useParams<{lng: string }>();
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  
  const projectKey = config.activeProjectId ?? "local";

  useEffect(() => {
    let cancelled = false;

    void listActivity(isSignedIn, projectKey).then(result => {
      if (!cancelled) setEntries(result);
    });

    return () => { cancelled = true };
  }, [projectKey]);

  if (entries.length === 0) {
    return <UnderConstruction/>
  }

  const activeProject = config.projects.find(p => p.projectId === config.activeProjectId);

  return (
    <div className="p-4 text-white">
      <h1 className="head1 mb-4">Recent Activity</h1>
      <ul className="space-y-2">
        {entries.map(entry => {
          const params = new URLSearchParams({
            ...(activeProject ? { project: activeProject.slug } : {} ),
            file: entry.file,
            entry: entry.entryId
          });

          return (
            <li key={`${entry.pbsType}:${entry.file}:${entry.entryId}`}>
              <Link
                href={`/${lng}/${entry.pbsType}?${params.toString()}`}
                className="block rounded border border-gray-700 bg-gray-800 px-3 py-2 hover:bg-gray-700"
              >
                <span className="font-semibold">{entry.entryId}</span>
                <span className="text-gray-400 text-sm"> in {entry.file}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}