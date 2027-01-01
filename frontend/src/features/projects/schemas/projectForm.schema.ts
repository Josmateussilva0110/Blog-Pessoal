import { projectFormSchema as sharedProjectFormSchema } from "@blog/shared";
import type { z } from "zod";

/**
 * Mesmo schema validado pelo backend; a ordem das imagens (imageOrder)
 * e a capa (coverImage) são montadas no envio a partir do estado local, então
 * não fazem parte do form.
 */
export const projectFormSchema = sharedProjectFormSchema.omit({ imageOrder: true, coverImage: true });

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
