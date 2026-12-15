"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ticketService } from "../services/ticketService";
import { mapTicketErrorMessage } from "@/lib/ticketErrors";
import { useLanguage } from "@/i18n/LanguageContext";
import type { TicketSummary, TicketStatus, CreateTicketPayload } from "../types/ticket";

export function useTickets(status?: TicketStatus) {
  const { t, language } = useLanguage();
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.getMyTickets(status);
      setTickets(result);
    } catch (err) {
      const message = mapTicketErrorMessage(
        err,
        t("studentRequests.toasts.loadListError", "Unable to load request list."),
        language
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [status, t, language]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTickets();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchTickets]);

  const createTicket = useCallback(
    async (payload: CreateTicketPayload, files: File[]) => {
      try {
        const result = await ticketService.createTicket(payload, files);
        toast.success(
          t(
            "studentRequests.toasts.createSuccess",
            "Support ticket {code} created successfully."
          ).replace("{code}", result.code)
        );
        await fetchTickets();
        return result;
      } catch (err) {
        const message = mapTicketErrorMessage(
          err,
          t("studentRequests.toasts.createError", "Failed to create support ticket."),
          language
        );
        toast.error(message);
        throw new Error(message);
      }
    },
    [fetchTickets, t, language]
  );

  return { tickets, loading, error, refetch: fetchTickets, createTicket };
}
