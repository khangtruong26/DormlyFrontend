'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';
import { ticketService } from '@/services/ticketService';
import { mapTicketErrorMessage } from '@/lib/ticketErrors';
import type { TicketBoardResponse } from '@/types/models';

const EMPTY_BOARD: TicketBoardResponse = {
  OPEN: [],
  IN_PROGRESS: [],
  RESOLVED: [],
  CLOSED: [],
  REJECTED: [],
};

export function useTicketBoard(enabled: boolean) {
  const { t, language } = useLanguage();
  const [board, setBoard] = useState<TicketBoardResponse>(EMPTY_BOARD);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ticketService.getBoard();
      setBoard(data);
    } catch (err) {
      const message = mapTicketErrorMessage(
        err,
        t('opsTickets.boardLoadError', 'Không tải được bảng Kanban.'),
        language
      );
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [t, language]);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      void fetchBoard();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, fetchBoard]);

  return { board, loading, error, refetch: fetchBoard };
}
