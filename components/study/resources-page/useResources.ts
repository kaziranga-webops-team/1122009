"use client";

import { useEffect, useState } from "react";
import { loadFeed } from "@/lib/core/feeds";
import { RESOURCES, type Resource, type ResourceKindId } from "@/lib/study/resources";
import { KIND_IDS } from "./constants";

/** The resources kept in the database (Website → Study resources), plus any in code. */
export function useResources(): Resource[] {
  const [rows, setRows] = useState<Resource[]>(RESOURCES);
  useEffect(() => {
    let alive = true;
    void loadFeed<{ title: string; url: string; level: string; subject: string; kind: string; author: string; tags: string }[]>("/api/study-resources")
      .then((data) => {
        if (!alive || !Array.isArray(data)) return;
        const live: Resource[] = data
          .filter((r) => r.title && r.url && r.subject)
          .map((r, i) => ({
            id: `db-${i}`,
            title: r.title,
            url: r.url,
            level: r.level as Resource["level"],
            subject: r.subject,
            kind: KIND_IDS.includes(r.kind as ResourceKindId) ? (r.kind as ResourceKindId) : undefined,
            author: r.author || undefined,
            tags: r.tags ? r.tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
          }));
        // The database copy wins; a link in both is listed once.
        const links = new Set(live.map((r) => r.url));
        setRows([...live, ...RESOURCES.filter((r) => !links.has(r.url))]);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return rows;
}
