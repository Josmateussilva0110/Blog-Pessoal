import type { Request } from "express"
import type { ProjectUploads } from "../../types/projects"

/** Arquivos dos campos "images" e "cover" que o multer (upload.fields) deixou no request */
export function getProjectUploads(request: Request): ProjectUploads {
  const files = request.files as Record<string, Express.Multer.File[]> | undefined
  return { images: files?.images ?? [], cover: files?.cover?.[0] }
}
