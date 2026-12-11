export const GOAL_UNITS = ["lectures", "minutes"] as const;
export type GoalUnit = (typeof GOAL_UNITS)[number];

/** How much to study each day, and in which courses. Only the chosen courses count. */
export interface DailyGoal {
  unit: GoalUnit;
  amount: number;
  courseIds: string[];
}

interface UnitRules {
  label: string;
  min: number;
  max: number;
  /** What one click on − / + changes. */
  step: number;
  default: number;
}

const MINUTES_PER_HOUR = 60;

export const UNIT_RULES: Record<GoalUnit, UnitRules> = {
  lectures: { label: "Clases", min: 1, max: 30, step: 1, default: 3 },
  minutes: { label: "Tiempo", min: 15, max: 8 * MINUTES_PER_HOUR, step: 15, default: 30 },
};

export const DEFAULT_DAILY_GOAL: DailyGoal = { unit: "lectures", amount: UNIT_RULES.lectures.default, courseIds: [] };

/** Keeps the amount within the unit's range and on its steps. */
export function clampGoalAmount(unit: GoalUnit, amount: number): number {
  const { min, max, step, default: fallback } = UNIT_RULES[unit];
  if (!Number.isFinite(amount)) return fallback;
  return Math.min(max, Math.max(min, Math.round(amount / step) * step));
}

/** A goal read from storage, fixing anything missing or out of range. */
export function sanitizeDailyGoal(stored: unknown): DailyGoal {
  const value = (stored ?? {}) as Partial<DailyGoal>;
  const unit = GOAL_UNITS.find((candidate) => candidate === value.unit) ?? DEFAULT_DAILY_GOAL.unit;
  const amount = value.unit === unit ? clampGoalAmount(unit, Number(value.amount)) : UNIT_RULES[unit].default;
  const courseIds = Array.isArray(value.courseIds) ? value.courseIds.filter((id) => typeof id === "string") : [];
  return { unit, amount, courseIds };
}

/** Switching unit starts from that unit's default, since 3 lectures and 3 minutes mean different things. */
export function withUnit(goal: DailyGoal, unit: GoalUnit): DailyGoal {
  return goal.unit === unit ? goal : { ...goal, unit, amount: UNIT_RULES[unit].default };
}

export function withCourseTracked(goal: DailyGoal, courseId: string, tracked: boolean): DailyGoal {
  const others = goal.courseIds.filter((id) => id !== courseId);
  return { ...goal, courseIds: tracked ? [...others, courseId] : others };
}

/** "3 clases", "1 clase", "45 min", "1 h 30 min". */
export function formatGoalAmount(unit: GoalUnit, amount: number): string {
  if (unit === "lectures") return `${amount} ${amount === 1 ? "clase" : "clases"}`;
  const hours = Math.floor(amount / MINUTES_PER_HOUR);
  const minutes = Math.floor(amount % MINUTES_PER_HOUR);
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}
