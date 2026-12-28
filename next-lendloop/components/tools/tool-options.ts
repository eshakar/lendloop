import { category, condition } from "@/convex/lib/validators";

// Taken from the Convex validators, so the form can never drift from the database.
export const CATEGORIES = category.members.map((member) => member.value);
export const CONDITIONS = condition.members.map((member) => member.value);

export type Category = (typeof CATEGORIES)[number];
export type Condition = (typeof CONDITIONS)[number];

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
