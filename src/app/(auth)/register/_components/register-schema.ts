// app/(auth)/register/_components/register-schema.ts
import { z } from "zod";

export function createRegisterSchema(t: (key: string, fallback?: string) => string) {
  return z
    .object({
      email: z.string().email(t("authPages.register.errors.invalidEmail", "Please enter a valid email address.")),
      fullName: z.string().min(2, t("authPages.register.errors.fullNameMin", "Full name must be at least 2 characters.")),
      studentCode: z.string().min(5, t("authPages.register.errors.studentIdMin", "Student ID must be at least 5 characters.")),
      dateOfBirth: z.string().min(1, t("authPages.register.errors.dobRequired", "Please select your date of birth.")),
      major: z.string().min(1, t("authPages.register.errors.majorRequired", "Please select your major.")),
      identityNumber: z
        .string()
        .min(12, t("authPages.register.errors.cccdLength", "Identity number must be exactly 12 digits."))
        .max(12, t("authPages.register.errors.cccdLength", "Identity number must be exactly 12 digits."))
        .regex(/^\d{12}$/, t("authPages.register.errors.cccdDigits", "Identity number must contain only digits.")),
      startYear: z.string().min(4, t("authPages.register.errors.startYearRequired", "Please select start year.")),
      endYear: z.string().min(4, t("authPages.register.errors.endYearRequired", "Please select end year.")),
      phoneNumber: z
        .string()
        .min(10, t("authPages.register.errors.phoneLength", "Phone number must be 10-11 digits."))
        .max(11, t("authPages.register.errors.phoneLength", "Phone number must be 10-11 digits."))
        .regex(/^\d{10,11}$/, t("authPages.register.errors.phoneDigits", "Phone number must contain only digits.")),
      password: z.string().min(6, t("authPages.register.errors.passwordMin", "Password must be at least 6 characters.")),
      confirmPassword: z.string().min(6, t("authPages.register.errors.confirmPasswordMin", "Please confirm your password.")),
      registrationCode: z.string().min(6, t("authPages.register.errors.otpLength", "Please enter the 6-digit OTP code.")),
      roommatePreference: z.string().min(1, t("authPages.register.errors.roommatePrefRequired", "Please select your roommate preference.")),
      sleepTime: z.string().default(""),
      wakeUpTime: z.string().default(""),
      quietPreference: z.string().default(""),
      socialPreference: z.string().default(""),
      studyHabit: z.string().default(""),
      routineStrictness: z.string().default(""),
      adaptability: z.string().default(""),
      friendName: z.string().default(""),
      friendStudentId: z.string().default(""),
      friendBlock: z.string().default(""),
      friendFloor: z.string().default(""),
      friendRoom: z.string().default(""),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("authPages.register.errors.passwordsMismatch", "Passwords don't match."),
      path: ["confirmPassword"],
    })
    .refine(
      (data) => {
        if (!data.startYear || !data.endYear) return true;
        const start = parseInt(data.startYear);
        const end = parseInt(data.endYear);
        return end >= start + 2;
      },
      {
        message: t("authPages.register.errors.endYearAfterStart", "End year must be at least 2 years after start year."),
        path: ["endYear"],
      }
    )
    .refine(
      (data) => {
        if (data.roommatePreference === "friend") {
          return data.friendName && data.friendName.trim().length > 0;
        }
        return true;
      },
      { message: t("authPages.register.errors.friendNameRequired", "Please enter your friend's full name."), path: ["friendName"] }
    )
    .refine(
      (data) => {
        if (data.roommatePreference === "friend") {
          return data.friendStudentId && data.friendStudentId.trim().length > 0;
        }
        return true;
      },
      { message: t("authPages.register.errors.friendIdRequired", "Please enter your friend's student ID."), path: ["friendStudentId"] }
    )
    .refine(
      (data) => {
        if (data.roommatePreference === "friend") {
          return data.friendBlock && data.friendBlock.trim().length > 0;
        }
        return true;
      },
      { message: t("authPages.register.errors.friendBlockRequired", "Please enter your friend's block."), path: ["friendBlock"] }
    )
    .refine(
      (data) => {
        if (data.roommatePreference === "friend") {
          return data.friendFloor && data.friendFloor.trim().length > 0;
        }
        return true;
      },
      { message: t("authPages.register.errors.friendFloorRequired", "Please enter your friend's floor."), path: ["friendFloor"] }
    )
    .refine(
      (data) => {
        if (data.roommatePreference === "friend") {
          return data.friendRoom && data.friendRoom.trim().length > 0;
        }
        return true;
      },
      { message: t("authPages.register.errors.friendRoomRequired", "Please enter your friend's room number."), path: ["friendRoom"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.sleepTime.trim().length > 0,
      { message: t("authPages.register.errors.sleepTimeRequired", "Please select your preferred sleep time."), path: ["sleepTime"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.wakeUpTime.trim().length > 0,
      { message: t("authPages.register.errors.wakeUpTimeRequired", "Please select your preferred wake-up time."), path: ["wakeUpTime"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.quietPreference.trim().length > 0,
      { message: t("authPages.register.errors.quietPrefRequired", "Please select your quiet environment preference."), path: ["quietPreference"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.socialPreference.trim().length > 0,
      { message: t("authPages.register.errors.socialPrefRequired", "Please select your social interaction preference."), path: ["socialPreference"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.studyHabit.trim().length > 0,
      { message: t("authPages.register.errors.studyHabitRequired", "Please select your study habit preference."), path: ["studyHabit"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.routineStrictness.trim().length > 0,
      { message: t("authPages.register.errors.routineRequired", "Please select your routine strictness."), path: ["routineStrictness"] }
    )
    .refine(
      (data) => data.roommatePreference !== "system" || data.adaptability.trim().length > 0,
      { message: t("authPages.register.errors.adaptabilityRequired", "Please select your adaptability level."), path: ["adaptability"] }
    );
}

export const registerSchema = createRegisterSchema((_, fallback) => fallback || "");

// Export type từ schema
export type RegisterFormValues = z.infer<typeof registerSchema>;