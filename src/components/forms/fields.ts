import { z } from "zod";

export type FieldType = "text" | "email" | "number" | "date" | "time" | "select" | "textarea" | "tel";
export interface FieldDef {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: string[];
  /** Load options for the current org (e.g. employee names). */
  optionsFrom?: (orgId: string) => Promise<string[]>;
  min?: number;
  max?: number;
  pattern?: { regex: RegExp; message: string };
  helper?: string;
  /** Half-width on desktop. */
  half?: boolean;
  /** Hide on create, show on edit (e.g. status). */
  editOnly?: boolean;
}

export type FormValues = Record<string, string | number>;

/** Build a Zod schema from field definitions so every form validates consistently. */
export function schemaFor(fields: FieldDef[]) {
  const shape: Record<string, z.ZodTypeAny> = {};
  fields.forEach((f) => {
    if (f.type === "number") {
      let s = z.coerce.number({ invalid_type_error: `${f.label} must be a number` });
      if (f.min !== undefined) s = s.min(f.min, `${f.label} must be at least ${f.min}`);
      if (f.max !== undefined) s = s.max(f.max, `${f.label} must be at most ${f.max}`);
      shape[f.name] = f.required ? s : s.optional();
      return;
    }
    let s = z.string().trim();
    if (f.type === "email") s = s.email("Enter a valid email address");
    if (f.pattern) s = s.regex(f.pattern.regex, f.pattern.message);
    shape[f.name] = f.required ? s.min(1, `${f.label} is required`) : z.union([s, z.literal("")]).optional();
  });
  return z.object(shape);
}

export const PATTERNS = {
  phone: { regex: /^[6-9]\d{9}$/, message: "Enter a valid 10-digit mobile number" },
  pan: { regex: /^[A-Z]{5}\d{4}[A-Z]$/, message: "PAN should look like ABCDE1234F" },
};
