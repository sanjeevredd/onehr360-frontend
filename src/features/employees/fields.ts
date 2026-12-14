import { PATTERNS, type FieldDef } from "@/components/forms/fields";
import { opt } from "@/features/common/options";
import { BRANCHES, DEPARTMENTS } from "@/config/app";

export const employeeFields: FieldDef[] = [
  { name: "code", label: "Employee code", required: true, half: true },
  { name: "employmentType", label: "Employment type", type: "select" as const, options: ["Full-time", "Contract", "Intern"], required: true, half: true },
  { name: "firstName", label: "First name", required: true, half: true },
  { name: "lastName", label: "Last name", required: true, half: true },
  { name: "email", label: "Work email", type: "email" as const, required: true, half: true },
  { name: "phone", label: "Mobile", type: "tel" as const, required: true, half: true, pattern: PATTERNS.phone },
  { name: "gender", label: "Gender", type: "select" as const, options: ["Male", "Female", "Other"], required: true, half: true },
  { name: "dob", label: "Date of birth", type: "date" as const, required: true, half: true },
  { name: "department", label: "Department", type: "select" as const, options: DEPARTMENTS, required: true, half: true },
  { name: "designation", label: "Designation", type: "select" as const, optionsFrom: opt.designations, required: true, half: true },
  { name: "branch", label: "Branch", type: "select" as const, options: BRANCHES, required: true, half: true },
  { name: "joiningDate", label: "Joining date", type: "date" as const, required: true, half: true },
  { name: "managerCode", label: "Manager code", half: true, helper: "For example E1003" },
  { name: "ctc", label: "Annual CTC (₹)", type: "number" as const, required: true, min: 100000, half: true },
  { name: "pan", label: "PAN", required: true, half: true, pattern: PATTERNS.pan },
  { name: "city", label: "City", required: true, half: true },
  { name: "status", label: "Status", type: "select" as const, options: ["Active", "Probation", "Notice", "Exited"], required: true, editOnly: true },
];
