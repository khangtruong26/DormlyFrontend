import { decodeJWT, tokenService } from "@/services/tokenService";

export interface SessionRoleFlags {
  userId: string;
  roles: string[];
  isAdmin: boolean;
  isStaff: boolean;
  isManager: boolean;
  isManagerOnly: boolean;
  isStaffOnly: boolean;
  isOperator: boolean;
}

export function normalizeRoleNames(rawRoles: unknown[] = []): string[] {
  return rawRoles
    .map((r) =>
      (typeof r === "string"
        ? r
        : (r as { name?: string })?.name || String(r)
      )
        .replace(/^ROLE_/i, "")
        .toUpperCase()
        .trim()
    )
    .filter(Boolean);
}

export function getSessionRoleFlags(): SessionRoleFlags {
  if (typeof window === "undefined") {
    return {
      userId: "",
      roles: [],
      isAdmin: false,
      isStaff: false,
      isManager: false,
      isManagerOnly: false,
      isStaffOnly: false,
      isOperator: false,
    };
  }

  const token = tokenService.getAccessToken();
  const decoded = token ? decodeJWT(token) : null;

  let sessionObj: { id?: string; roles?: unknown[] } | null = null;
  try {
    const stored =
      localStorage.getItem("session.user") || localStorage.getItem("user");
    sessionObj = stored ? JSON.parse(stored) : null;
  } catch {
    sessionObj = null;
  }

  const rawRoles: unknown[] = Array.isArray(sessionObj?.roles)
    ? sessionObj.roles
    : Array.isArray(decoded?.roles)
    ? decoded.roles
    : [];

  const roles = normalizeRoleNames(rawRoles);
  const userId = String(decoded?.id || sessionObj?.id || "");

  const isAdmin = roles.includes("ADMIN");
  const isStaff = roles.includes("STAFF");
  const isManager = roles.includes("MANAGER");

  return {
    userId,
    roles,
    isAdmin,
    isStaff,
    isManager,
    isManagerOnly: isManager && !isAdmin && !isStaff,
    isStaffOnly: isStaff && !isAdmin,
    isOperator: isAdmin || isStaff,
  };
}
