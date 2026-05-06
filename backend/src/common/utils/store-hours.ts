import { DateTime } from 'luxon';

export type DaySlot = { open: string; close: string };

/** weekday: Luxon ISO weekday (1 = Monday … 7 = Sunday). */
export type WeeklyHoursDay = { weekday: number; slots: DaySlot[] };

export type WeeklyHours = WeeklyHoursDay[];

function parseHHmm(s: string): number {
  const [h, m] = s.split(':').map((x) => parseInt(x, 10));
  if (
    Number.isNaN(h) ||
    Number.isNaN(m) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59
  ) {
    throw new Error(`Invalid time slot: ${s}`);
  }
  return h * 60 + m;
}

/**
 * Whether the store accepts orders right now according to manual switch + optional weekly schedule.
 */
export function isAcceptingOrdersNow(
  manualOpen: boolean,
  scheduleEnabled: boolean,
  timezone: string,
  weeklyHours: WeeklyHours | null | undefined,
  now: DateTime = DateTime.now(),
): boolean {
  if (!manualOpen) {
    return false;
  }
  if (!scheduleEnabled) {
    return true;
  }
  if (!weeklyHours?.length) {
    return false;
  }

  let local: DateTime;
  try {
    local = now.setZone(timezone);
  } catch {
    return false;
  }

  const weekday = local.weekday;
  const dayConfig = weeklyHours.find((d) => d.weekday === weekday);
  if (!dayConfig?.slots?.length) {
    return false;
  }

  const minutesNow = local.hour * 60 + local.minute;

  for (const slot of dayConfig.slots) {
    const openM = parseHHmm(slot.open);
    const closeM = parseHHmm(slot.close);
    if (closeM > openM) {
      if (minutesNow >= openM && minutesNow < closeM) {
        return true;
      }
    } else {
      if (minutesNow >= openM || minutesNow < closeM) {
        return true;
      }
    }
  }
  return false;
}
