import * as z from "zod";

export const cursorSchema = z.object({
  file: z.string(),
  offset: z.number().int().nonnegative(),
});

export type Cursor = z.infer<typeof cursorSchema>;
