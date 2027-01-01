import type { Project } from "@blog/shared";
import { getThumbnailSrcSet, getThumbnailUrl } from "@/lib/imageUrl";

function toResponsiveImage(original?: string) {
  if (!original) return undefined;

  return {
    /** Maior miniatura: `src` de reserva para quem não lê `srcSet` */
    thumb: getThumbnailUrl(original),
    original,
    /** Miniaturas e original: o navegador escolhe pela largura exibida e pela densidade da tela */
    srcSet: getThumbnailSrcSet(original),
  };
}

/** Capa 16:9 enviada no admin; ausente nos projetos que só têm prints */
export function getProjectCover(project: Project) {
  return toResponsiveImage(project.coverImage);
}

/** Primeiro print da galeria: usado no aparelho do palco e na miniatura da lista */
export function getProjectScreenshot(project: Project) {
  return toResponsiveImage(project.images[0] ?? project.coverImage);
}

/** Imagem que representa o projeto ao compartilhar o link: a capa ou o primeiro print */
export function getProjectShareImage(project: Project) {
  return project.coverImage ?? project.images[0];
}
