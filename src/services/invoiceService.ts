import { api } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  InvoiceResponseDto,
  InvoiceRequestDto,
  InvoicePaymentConfirmationRequest,
} from "@/types/models";

export const invoiceService = {
  /**
   * GET /api/invoices/{id} — Get invoice details by ID
   */
  async getById(id: string): Promise<InvoiceResponseDto> {
    const { data } = await api.get<ApiResponse<InvoiceResponseDto>>(
      `/api/invoices/${id}`
    );
    return data.result;
  },

  /**
   * POST /api/invoices/{id}/confirm-payment — Staff/Admin confirms payment for an invoice
   */
  async payInvoice(
    id: string,
    payload: InvoicePaymentConfirmationRequest = { method: "CASH" }
  ): Promise<InvoiceResponseDto> {
    const { data } = await api.post<ApiResponse<InvoiceResponseDto>>(
      `/api/invoices/${id}/confirm-payment`,
      payload
    );
    return data.result;
  },

  /**
   * Student: Get my invoices
   */
  async getMyInvoices(): Promise<InvoiceResponseDto[]> {
    const { data } = await api.get<ApiResponse<InvoiceResponseDto[]>>(
      "/api/users/me/invoices"
    );
    return data.result;
  },

  /**
   * Admin: Create a new invoice
   */
  async createInvoice(payload: InvoiceRequestDto): Promise<InvoiceResponseDto> {
    const { data } = await api.post<ApiResponse<InvoiceResponseDto>>(
      "/api/invoices",
      payload
    );
    return data.result;
  },

  /**
   * Admin: List all invoices
   */
  async listAllInvoices(): Promise<InvoiceResponseDto[]> {
    const { data } = await api.get<ApiResponse<InvoiceResponseDto[]>>(
      "/api/invoices"
    );
    return data.result;
  },
};
