import * as z from "zod";

export const pushResultSchema = z.object({
  received: z.number(),
  stored: z.number(),
});

export type PushResult = z.infer<typeof pushResultSchema>;
