import { api } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  UserResponseDto,
  UserRequest,
  ChangePasswordRequest,
  MyProfileUpdateRequest,
} from "@/types/models";
import { tokenService, decodeJWT } from "./tokenService";

export const userService = {
  /**
   * Get current authenticated user's full profile (phone, gender, dateOfBirth, etc.)
   * Decodes the stored JWT to extract userId, then calls GET /api/users/{id}
   */
  async getMe(): Promise<UserResponseDto> {
    const token = tokenService.getAccessToken();
    const decoded = token ? decodeJWT(token) : null;
    if (!decoded?.id) {
      throw new Error("No authenticated user found");
    }
    const { data } = await api.get<ApiResponse<UserResponseDto>>(`/api/users/${decoded.id}`);
    return data.result;
  },

  /**
   * Get all users (Admin/Staff)
   */
  async list(): Promise<UserResponseDto[]> {
    const { data } = await api.get<ApiResponse<UserResponseDto[]>>("/api/users");
    return data.result;
  },

  /**
   * Get user details by ID
   */
  async getById(id: string): Promise<UserResponseDto> {
    const { data } = await api.get<ApiResponse<UserResponseDto>>(`/api/users/${id}`);
    return data.result;
  },

  /**
   * Create new user
   */
  async create(payload: UserRequest): Promise<UserResponseDto> {
    const { data } = await api.post<ApiResponse<UserResponseDto>>("/api/users", payload);
    return data.result;
  },

  /**
   * Update user details
   */
  async update(id: string, payload: UserRequest): Promise<UserResponseDto> {
    const { data } = await api.put<ApiResponse<UserResponseDto>>(`/api/users/${id}`, payload);
    return data.result;
  },

  /**
   * Delete user (Admin only)
   */
  async delete(id: string): Promise<void> {
    await api.delete<ApiResponse<void>>(`/api/users/${id}`);
  },

  /**
   * Toggle active/inactive status of a user
   */
  async toggleStatus(id: string): Promise<UserResponseDto> {
    const { data } = await api.patch<ApiResponse<UserResponseDto>>(`/api/users/toggle/${id}`);
    return data.result;
  },

  /** PUT /api/users/{id}/update-password — Update user password. */
  async updatePassword(id: string, payload: ChangePasswordRequest): Promise<void> {
    await api.put<ApiResponse<void>>(`/api/users/${id}/update-password`, payload);
  },

  /** GET /api/users/me/profile — Manager: get own profile. */
  async getMyProfile(): Promise<UserResponseDto> {
    const { data } = await api.get<ApiResponse<UserResponseDto>>(
      "/api/users/me/profile"
    );
    return data.result;
  },

  /** PUT /api/users/me/profile — Manager: update own profile (editable fields only). */
  async updateMyProfile(payload: MyProfileUpdateRequest): Promise<UserResponseDto> {
    const { data } = await api.put<ApiResponse<UserResponseDto>>(
      "/api/users/me/profile",
      payload
    );
    return data.result;
  },

  /** PUT /api/users/me/update-password — Manager: update own password. */
  async updateMyPassword(payload: {
    oldPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> {
    await api.put<ApiResponse<void>>(
      "/api/users/me/update-password",
      payload
    );
  },
};
