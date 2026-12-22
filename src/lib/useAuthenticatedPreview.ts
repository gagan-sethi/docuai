"use client";

import { useEffect, useState } from "react";
import { apiUrl, fetchApiBlobUrl } from "@/lib/api";

interface PreviewState {
  docId: string | null;
  url: string | null;
  error: boolean;
}

/**
 * Fetches an authenticated document preview as an object URL so <iframe> and <img>
 * tags work across origins (where httpOnly cookies on the API domain are not sent
 * to the frontend origin).
 */
export function useAuthenticatedPreviewUrl(
  docId: string | null | undefined,
  enabled = true
): {
  previewUrl: string | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
} {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<PreviewState>({
    docId: null,
    url: null,
    error: false,
  });

  useEffect(() => {
    if (!docId || !enabled) return;

    const controller = new AbortController();
    let activeObjectUrl: string | null = null;

    fetchApiBlobUrl(apiUrl(`/api/documents/${docId}/preview`), controller.signal)
      .then((objectUrl) => {
        if (controller.signal.aborted) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        activeObjectUrl = objectUrl;
        setState({ docId, url: objectUrl, error: false });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setState({ docId, url: null, error: true });
      });

    return () => {
      controller.abort();
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
      }
    };
  }, [docId, enabled, attempt]);

  const isCurrentDoc = Boolean(docId) && state.docId === docId;
  const previewUrl = enabled && isCurrentDoc ? state.url : null;
  const error = enabled && isCurrentDoc ? state.error : false;
  const loading = Boolean(docId && enabled && !isCurrentDoc);

  const retry = () => {
    setState({ docId: null, url: null, error: false });
    setAttempt((n) => n + 1);
  };

  return { previewUrl, loading, error, retry };
}
