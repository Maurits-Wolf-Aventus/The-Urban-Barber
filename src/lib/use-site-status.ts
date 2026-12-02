"use client";

import { useEffect, useState } from "react";

import type { StatusResponse } from "@/app/api/status/route";

let request: Promise<StatusResponse | null> | null = null;

function loadStatus() {
  request ??= fetch("/api/status", { cache: "no-store" })
    .then((response) => (response.ok ? (response.json() as Promise<StatusResponse>) : null))
    .catch(() => null);
  return request;
}

export function useSiteStatus(): StatusResponse | null {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  useEffect(() => {
    let active = true;
    loadStatus().then((value) => {
      if (active) setStatus(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return status;
}

export function newSubmissionId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
