export function getRedirectPathByRole(roles: string[] = []): string {
  if (!roles || roles.length === 0) {
    return "/student/home";
  }

  const normalized = roles.map((r) => r.toLowerCase().replace("role_", ""));

  // Admin / Staff go to main operational dashboard
  if (normalized.some((r) => ["admin", "staff"].includes(r))) {
    return "/platform/dashboard";
  }

  // Manager-only goes to analytics insights (avoids 403 on building/resident endpoints)
  if (normalized.includes("manager")) {
    return "/platform/analytics/insights";
  }

  // Student roles: Student, User, Resident
  if (normalized.some((r) => ["student", "user", "resident"].includes(r))) {
    return "/student/home";
  }

  // Default fallback for authenticated accounts
  return "/student/home";
}