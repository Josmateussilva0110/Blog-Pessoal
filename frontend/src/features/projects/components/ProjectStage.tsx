import type { Project } from "@blog/shared";
import { Image } from "@/components/ui/Image";
import { getProjectCover, getProjectScreenshot } from "@/features/projects/lib/projectCover";
import { cn } from "@/lib/cn";
import { normalizeProjectPlatform, PLATFORM_KIND_LABELS } from "@/lib/projectPlatform";

/**
 * `sizes` da imagem no palco (também usados no preload da lista). Web desktop: 37rem =
 * paddings do main, do card e do palco + lista + gap; a capa não tem o
 * padding do palco (7rem). Ajuste se o layout mudar.
 */
const STAGE_SIZES = {
  mobile: "236px",
  web: "min(calc(100vw - 37rem), 47.5rem)",
  compactMobile: "136px",
  // Card do carrossel: 78% (45% a partir de sm) da faixa, até 20rem, menos os paddings
  compactWeb:
    "(min-width: 640px) calc(min(45vw - 2.9rem, 20rem) - 3.5rem), calc(min(78vw - 3.1rem, 20rem) - 3.5rem)",
  cover: "min(calc(100vw - 30rem), 58rem)",
  compactCover:
    "(min-width: 640px) calc(min(45vw - 2.9rem, 20rem) - 1rem), calc(min(78vw - 3.1rem, 20rem) - 1rem)",
} as const;

/** `sizes` da imagem que o palco vai mostrar: capa, print de celular ou print web */
export function getStageSizes(project: Project, compact = false) {
  if (project.coverImage) return compact ? STAGE_SIZES.compactCover : STAGE_SIZES.cover;
  if (normalizeProjectPlatform(project.platform) === "mobile") {
    return compact ? STAGE_SIZES.compactMobile : STAGE_SIZES.mobile;
  }
  return compact ? STAGE_SIZES.compactWeb : STAGE_SIZES.web;
}

interface ProjectStageProps {
  project: Project;
  /** Versão menor, sem os rótulos no topo, usada nos cards do carrossel no celular */
  compact?: boolean;
}

/**
 * Palco do projeto: a capa preenchendo tudo ou, sem capa, print de celular num aparelho
 * saindo da borda de baixo e print web numa janela com borda. No desktop é sempre 16:9,
 * para a altura não pular ao trocar de projeto. Sem `filter: blur`: o palco fica dentro
 * de painéis com transform 3D e o Chrome projeta filtros errado.
 */
export function ProjectStage({ project, compact = false }: ProjectStageProps) {
  const cover = getProjectCover(project);
  const screenshot = getProjectScreenshot(project);
  const platform = normalizeProjectPlatform(project.platform);
  const alt = `Tela do ${project.title}`;

  // Sem os rótulos do topo: a capa já traz o nome, que também está logo abaixo do palco
  if (cover) {
    return (
      <div
        className={cn(
          "aspect-video overflow-hidden bg-home-inset",
          compact ? "rounded-2xl" : "rounded-[1.25rem]",
        )}
      >
        <Image
          src={cover.thumb}
          srcSet={cover.srcSet}
          sizes={getStageSizes(project, compact)}
          fallback={cover.original}
          alt={`Capa do ${project.title}`}
          fit="cover"
          rounded="none"
          decoding="async"
          className="block size-full"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "home-stage relative flex justify-center overflow-hidden",
        compact
          ? "h-52 items-end rounded-2xl px-5 pt-7"
          : "aspect-video rounded-[1.25rem] px-6 pt-16 sm:px-14",
        // O aparelho parte do topo e a borda de baixo corta o que sobra, em qualquer largura
        !compact && (platform === "mobile" ? "items-start" : "items-end"),
      )}
    >
      {!compact && (
        <div className="absolute inset-x-6 top-5 flex items-center justify-between gap-3 font-mono text-xs text-on-scrim/60">
          <span className="truncate">{project.title}</span>
          <span className="shrink-0">{PLATFORM_KIND_LABELS[platform]}</span>
        </div>
      )}

      {!screenshot ? (
        <span className="my-auto flex size-16 items-center justify-center rounded-2xl bg-home-raised text-2xl font-semibold text-home-muted">
          {project.title.charAt(0).toUpperCase()}
        </span>
      ) : platform === "mobile" ? (
        <div
          className={cn(
            "border border-b-0 border-on-scrim/15 bg-home-device shadow-stage",
            compact
              ? "w-[8.5rem] rounded-t-[1.75rem] px-1.5 pt-1.5"
              : "w-[14.75rem] rounded-t-[2.625rem] px-[9px] pt-[9px]",
          )}
        >
          <Image
            src={screenshot.thumb}
            srcSet={screenshot.srcSet}
            sizes={getStageSizes(project, compact)}
            fallback={screenshot.original}
            alt={alt}
            fit="cover"
            rounded="none"
            decoding="async"
            className={cn(
              "block w-full bg-transparent object-top",
              compact ? "h-[11.25rem] rounded-t-[1.375rem]" : "h-[29rem] rounded-t-[2.0625rem]",
            )}
          />
        </div>
      ) : (
        // Sem barra de navegador desenhada: os prints web já costumam trazer a do próprio navegador
        <div className="w-full max-w-[47.5rem] overflow-hidden rounded-t-[0.875rem] border border-b-0 border-on-scrim/12 bg-home-device shadow-stage">
          <Image
            src={screenshot.thumb}
            srcSet={screenshot.srcSet}
            sizes={getStageSizes(project, compact)}
            fallback={screenshot.original}
            alt={alt}
            fit="cover"
            rounded="none"
            decoding="async"
            className={cn(
              "block w-full bg-transparent object-left-top",
              compact ? "h-[10.5rem]" : "aspect-video",
            )}
          />
        </div>
      )}
    </div>
  );
}
