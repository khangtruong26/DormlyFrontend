"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ticketService } from "../services/ticketService";
import {
  getTicketConflictReloadMessage,
  isTicketConflictError,
  mapTicketErrorMessage,
} from "@/lib/ticketErrors";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TicketDetail, CreateCommentPayload } from "../types/ticket";

interface UseTicketDetailOptions {
  onTicketMutated?: () => void;
}

export function useTicketDetail(
  ticketId: string | null,
  options?: UseTicketDetailOptions
) {
  const { t, language } = useLanguage();
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onTicketMutated = options?.onTicketMutated;

  const fetchDetail = useCallback(async () => {
    if (!ticketId) {
      setTicket(null);
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.getMyTicketDetail(ticketId);
      setTicket(result);
      return result;
    } catch (err) {
      const message = mapTicketErrorMessage(
        err,
        t("studentRequests.toasts.loadDetailError", "Unable to load ticket details."),
        language
      );
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [ticketId, t, language]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchDetail();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchDetail]);

  const handleCommandError = useCallback(
    async (err: unknown, fallback: string) => {
      if (isTicketConflictError(err)) {
        const conflictMsg = getTicketConflictReloadMessage(language);
        toast.warning(conflictMsg);
        await fetchDetail();
        onTicketMutated?.();
        throw new Error(conflictMsg);
      }
      const message = mapTicketErrorMessage(err, fallback, language);
      toast.error(message);
      throw new Error(message);
    },
    [fetchDetail, onTicketMutated, language]
  );

  const addComment = useCallback(
    async (payload: CreateCommentPayload, files: File[]) => {
      if (!ticketId) return;
      try {
        const result = await ticketService.addComment(ticketId, payload, files);
        toast.success(t("studentRequests.toasts.commentSuccess", "Comment posted."));
        await fetchDetail();
        return result;
      } catch (err) {
        const message = mapTicketErrorMessage(
          err,
          t("studentRequests.toasts.commentError", "Failed to post comment."),
          language
        );
        toast.error(message);
        throw new Error(message);
      }
    },
    [ticketId, fetchDetail, t, language]
  );

  const confirmTicket = useCallback(async () => {
    if (!ticketId || !ticket) return;
    setActionLoading(true);
    try {
      const updated = await ticketService.confirmTicket(ticketId, {
        expectedVersion: ticket.version,
      });
      setTicket(updated);
      toast.success(
        t(
          "studentRequests.toasts.confirmSuccess",
          "Completion confirmed and support ticket closed."
        )
      );
      onTicketMutated?.();
      return updated;
    } catch (err) {
      return handleCommandError(
        err,
        t("studentRequests.toasts.confirmError", "Unable to confirm ticket completion.")
      );
    } finally {
      setActionLoading(false);
    }
  }, [ticketId, ticket, onTicketMutated, handleCommandError, t]);

  const requestRework = useCallback(
    async (reason: string, files: File[] = []) => {
      if (!ticketId || !ticket) return;
      setActionLoading(true);
      try {
        const updated = await ticketService.requestRework(
          ticketId,
          {
            expectedVersion: ticket.version,
            reason,
          },
          files
        );
        setTicket(updated);
        toast.success(
          t(
            "studentRequests.toasts.reworkSuccess",
            "Rework request submitted. Technical staff will follow up."
          )
        );
        onTicketMutated?.();
        return updated;
      } catch (err) {
        return handleCommandError(
          err,
          t("studentRequests.toasts.reworkError", "Unable to submit rework request.")
        );
      } finally {
        setActionLoading(false);
      }
    },
    [ticketId, ticket, onTicketMutated, handleCommandError, t]
  );

  const submitReopenRequest = useCallback(
    async (reason: string, files: File[] = []) => {
      if (!ticketId || !ticket) return;
      setActionLoading(true);
      try {
        const updated = await ticketService.submitReopenRequest(
          ticketId,
          {
            expectedVersion: ticket.version,
            reason,
          },
          files
        );
        setTicket(updated);
        toast.success(
          t(
            "studentRequests.toasts.reopenSuccess",
            "Reopen request submitted. Awaiting management review."
          )
        );
        onTicketMutated?.();
        return updated;
      } catch (err) {
        return handleCommandError(
          err,
          t("studentRequests.toasts.reopenError", "Unable to submit reopen request.")
        );
      } finally {
        setActionLoading(false);
      }
    },
    [ticketId, ticket, onTicketMutated, handleCommandError, t]
  );

  return {
    ticket,
    loading,
    actionLoading,
    error,
    refetch: fetchDetail,
    addComment,
    confirmTicket,
    requestRework,
    submitReopenRequest,
  };
}
