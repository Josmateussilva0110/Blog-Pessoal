import type { Project } from "@blog/shared"
import type { ProjectRow } from "../../types/projects/row"
import { normalizeProjectStatus } from "./projectStatus"

/** Projetos antigos gravavam o primeiro print como capa: isso não conta como capa própria */
function toExplicitCover(coverUrl: string | null, images: string[]): string | undefined {
  return coverUrl && !images.includes(coverUrl) ? coverUrl : undefined
}

export function mapProjectRow(row: ProjectRow): Project {
  const images = row.images ?? []
  const contentMarkdown = row.content_markdown ?? ""

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description || contentMarkdown,
    contentMarkdown,
    status: normalizeProjectStatus(row.status),
    platform: row.platform === "mobile" ? "mobile" : "web",
    techStack: row.tech_stack ?? [],
    repoUrl: row.repo_url ?? undefined,
    coverImage: toExplicitCover(row.cover_image_url, images),
    images,
    markdownFiles: row.markdown_files ?? [],
    featured: row.featured ?? false,
    updates: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapProjectListRow(row: ProjectRow): Project {
  return mapProjectRow({
    ...row,
    content_markdown: "",
    markdown_files: [],
  })
}
