"use client";
import { useEffect } from "react";

/** Keeps the tab title in step with content edited from the travel desk after the server rendered the page. */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    if (title) document.title = `${title} | Through Vacations`;
  }, [title]);
}
