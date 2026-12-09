import * as z from "zod";

export const settingsSchema = z.object({
  journalDir: z.string().catch(""),
  notesFolder: z.string().min(1).catch("Elite"),
  pollSeconds: z.number().min(1).catch(5),
});

export type Settings = z.infer<typeof settingsSchema>;
