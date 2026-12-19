import * as z from "zod";

const strongPassword = z.string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .refine((val) => /[0-9]/.test(val), { error: "Must include a number" })
  .refine((val) => /[^A-Za-z0-9]/.test(val), { error: "Must include a symbol" })
  .refine((val) => /[A-Z]/.test(val), { error: "Must include an uppercase letter" })
  .refine((val) => /[a-z]/.test(val), { error: "Must include a lowercase letter" });

const usernameField = z.string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, underscores, dots, and hyphens");

const Register = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name must be at most 80 characters"),
  username: usernameField,
  email: z.email("Invalid email address").trim().toLowerCase().max(254, "Email is too long"),
  password: strongPassword,
  passwordConfirmation: z.string().max(128).optional(),
}).refine((data) => !data.passwordConfirmation || data.password === data.passwordConfirmation, {
  error: "Passwords do not match",
  path: ["passwordConfirmation"]
});

const Login = z.object({
  username: usernameField,
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password must be at most 128 characters"),
});

const ResetPassword = z.object({
  username: usernameField,
  oldPassword: z.string().min(1, "Current password is required").max(128, "Password must be at most 128 characters"),
  newPassword: strongPassword,
}).refine((data) => data.oldPassword !== data.newPassword, {
  error: "New password must be different from the current password",
  path: ["newPassword"]
});

const Tasks = z.object({
  title: z.string()
    .trim()
    .min(1, "Title is required")
    .max(20, "Title must be at most 20 characters")
    .regex(/^[a-zA-Z0-9 .,!?'\-\r\n]+$/, "Title contains invalid characters"),
  description: z.string()
    .trim()
    .min(1, "Description is required")
    .max(2000, "Description must be at most 2000 characters")
    .regex(/^[a-zA-Z0-9 .,!?'\-\r\n]+$/, "Description contains invalid characters"),
  deadline: z.coerce.date(),
});

const formatValidationError = (zodError) => {
  if (!zodError || !Array.isArray(zodError.issues)) {
    return "Invalid input. Please check your fields and try again.";
  }
  return zodError.issues.map((issue) => issue.message).join(" • ");
};

export { Register, Login, ResetPassword, Tasks, formatValidationError };
