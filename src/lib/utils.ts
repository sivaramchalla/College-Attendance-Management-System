import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const adjustScheduleToCurrentWeek = (data: any[]) => {
  const today = new Date();
  const currentWeekStart = new Date(today);
  currentWeekStart.setDate(today.getDate() - today.getDay() + 1); // Monday

  return data.map(item => {
    const originalStart = new Date(item.start);
    const originalEnd = new Date(item.end);

    // Get weekday in local time (IST)
    const weekday = originalStart.getDay();

    // Create new dates in local timezone
    const adjustedStart = new Date(currentWeekStart);
    adjustedStart.setDate(currentWeekStart.getDate() + (weekday - 1));
    adjustedStart.setHours(
      originalStart.getHours(),
      originalStart.getMinutes(),
      originalStart.getSeconds()
    );

    const adjustedEnd = new Date(currentWeekStart);
    adjustedEnd.setDate(currentWeekStart.getDate() + (weekday - 1));
    adjustedEnd.setHours(
      originalEnd.getHours(),
      originalEnd.getMinutes(),
      originalEnd.getSeconds()
    );

    return {
      ...item,
      start: adjustedStart,
      end: adjustedEnd,
      title: item.title || "Lesson",
    };
  });
};

