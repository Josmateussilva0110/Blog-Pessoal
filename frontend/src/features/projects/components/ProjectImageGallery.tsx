import type { ProjectPlatform } from "@blog/shared";
import { Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Image } from "@/components/ui/Image";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { cn } from "@/lib/cn";
import { getThumbnailSrcSet, getThumbnailUrl } from "@/lib/imageUrl";
import { prefersReducedMotion } from "@/lib/viewTransition";

interface ProjectImageGalleryProps {
  images: string[];
  projectTitle: string;
  platform: ProjectPlatform;
}

/**
 * Imagem principal da galeria web: 16/10 limitada pelos max-h (320/460/600/680px de
 * altura = 512/736/960/1088px de largura) e pela largura da página
 */
const MAIN_IMAGE_SIZES =
  "(min-width: 1280px) min(calc(100vw - 3rem), 1088px), (min-width: 768px) min(calc(100vw - 3rem), 960px), (min-width: 640px) min(calc(100vw - 3rem), 736px), min(calc(100vw - 2rem), 512px)";
/** Mesmas larguras das classes dos aparelhos (62vw até 240px; 210px em sm; 230px em lg) */
const PHONE_SIZES = "(min-width: 1024px) 230px, (min-width: 640px) 210px, min(62vw, 240px)";
/** Mesmas larguras das classes da tira de miniaturas (w-28 / sm:w-36) */
const FILMSTRIP_SIZES = "(min-width: 640px) 9rem, 7rem";

function padIndex(index: number) {
  return String(index + 1).padStart(2, "0");
}

export function ProjectImageGallery({
  images,
  projectTitle,
  platform,
}: ProjectImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const activeImage = images[activeIndex] ?? images[0];

  const lightbox = lightboxIndex !== null && (
    <ImageLightbox
      key={lightboxIndex}
      images={images}
      initialIndex={lightboxIndex}
      open
      onClose={() => setLightboxIndex(null)}
      altPrefix={projectTitle}
      platform={platform}
    />
  );

  if (platform === "mobile") {
    return (
      <>
        <PhoneGallery
          images={images}
          projectTitle={projectTitle}
          onOpen={setLightboxIndex}
        />
        {lightbox}
      </>
    );
  }

  return (
    <section className="space-y-3" aria-label="Galeria de imagens">
      <div className="home-card relative overflow-hidden">
        <button
          type="button"
          onClick={() => setLightboxIndex(activeIndex)}
          className="group relative block w-full cursor-zoom-in bg-home-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
          aria-label={`Ampliar imagem ${activeIndex + 1} de ${projectTitle}`}
        >
          {/* Proporção fixa reserva a altura antes do download: sem layout shift */}
          {/* Provável LCP do detalhe: miniatura da largura certa e prioridade alta */}
          <Image
            src={getThumbnailUrl(activeImage)}
            srcSet={getThumbnailSrcSet(activeImage)}
            sizes={MAIN_IMAGE_SIZES}
            fallback={activeImage}
            alt={`${projectTitle} — imagem ${activeIndex + 1}`}
            fit="contain"
            rounded="none"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className={cn(
              "mx-auto block aspect-[16/10] w-full object-contain",
              "max-h-[320px] sm:max-h-[460px] md:max-h-[600px] xl:max-h-[680px]",
            )}
          />
          {/* Sem mouse não há hover: no toque a dica fica sempre visível */}
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-home-line bg-home-card/85 px-2.5 py-1 text-xs text-home-ink opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
            <Maximize2 className="size-3" aria-hidden />
            ampliar
          </span>
        </button>

        {images.length > 1 && (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-home-line bg-home-card/85 px-2.5 py-1 font-mono text-2xs text-home-muted backdrop-blur-sm">
            {padIndex(activeIndex)} / {padIndex(images.length - 1)}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((image, index) => {
            const isActive = index === activeIndex;

            return (
              <button
                key={image}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Mostrar imagem ${index + 1}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "shrink-0 overflow-hidden rounded-xl border bg-home-inset transition-[opacity,border-color,box-shadow]",
                  "aspect-video w-28 sm:w-36",
                  isActive
                    ? "border-brand ring-2 ring-brand/25"
                    : "border-home-line opacity-60 hover:opacity-100",
                )}
              >
                <Image
                  src={getThumbnailUrl(image)}
                  srcSet={getThumbnailSrcSet(image)}
                  sizes={FILMSTRIP_SIZES}
                  fallback={image}
                  alt=""
                  rounded="none"
                  className="h-full w-full object-top"
                />
              </button>
            );
          })}
        </div>
      )}

      {lightbox}
    </section>
  );
}

/**
 * Prints de celular são estreitos: todos lado a lado como aparelhos, em vez de
 * um por vez num bloco largo cheio de espaço vazio. No celular vira um
 * carrossel de ponta a ponta com o aparelho da vez centralizado.
 */
function PhoneGallery({
  images,
  projectTitle,
  onOpen,
}: {
  images: string[];
  projectTitle: string;
  onOpen: (index: number) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const [current, setCurrent] = useState(0);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const measure = () => setOverflowing(scroller.scrollWidth > scroller.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [images.length]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  /** Aparelho mais próximo do centro do carrossel */
  function updateCurrent() {
    frameRef.current = 0;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    const items = Array.from(scroller.querySelectorAll<HTMLElement>("[data-phone]"));
    let closest = 0;
    items.forEach((item, index) => {
      const itemCenter = item.offsetLeft + item.offsetWidth / 2;
      const best = items[closest].offsetLeft + items[closest].offsetWidth / 2;
      if (Math.abs(itemCenter - center) < Math.abs(best - center)) closest = index;
    });
    setCurrent(closest);
  }

  // No máximo uma medição por frame, por mais eventos de scroll que cheguem
  function handleScroll() {
    if (!frameRef.current) frameRef.current = requestAnimationFrame(updateCurrent);
  }

  function scrollToPhone(index: number) {
    const phones = scrollerRef.current?.querySelectorAll<HTMLElement>("[data-phone]");
    phones?.[index]?.scrollIntoView({
      behavior: prefersReducedMotion() ? "instant" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }

  return (
    <section
      className="home-stage -mx-4 overflow-hidden sm:mx-0 sm:rounded-3xl"
      aria-label="Galeria de imagens"
    >
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="snap-x snap-mandatory overflow-x-auto py-8 [scrollbar-width:none] sm:py-10 [&::-webkit-scrollbar]:hidden"
      >
        {/* Padding lateral de meia tela menos meio aparelho: qualquer um pode centralizar */}
        <ul className="mx-auto flex w-max gap-4 px-[19vw] sm:gap-6 sm:px-8">
          {images.map((image, index) => (
            <li key={image} data-phone className="snap-center">
              <button
                type="button"
                onClick={() => onOpen(index)}
                className="block w-[62vw] max-w-[240px] cursor-zoom-in overflow-hidden rounded-[1.75rem] border border-on-scrim/15 bg-home-device p-1.5 shadow-media focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:w-[210px] lg:w-[230px]"
                aria-label={`Ampliar imagem ${index + 1} de ${projectTitle}`}
              >
                {/* Aparelho tem no máximo 240px: a miniatura basta; o original fica para o lightbox */}
                <Image
                  src={getThumbnailUrl(image)}
                  srcSet={getThumbnailSrcSet(image)}
                  sizes={PHONE_SIZES}
                  fallback={image}
                  alt={`${projectTitle} — imagem ${index + 1}`}
                  rounded="none"
                  className="aspect-[9/20] w-full rounded-[1.375rem] object-top"
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {overflowing && images.length > 1 && (
        <div className="-mt-6 flex justify-center pb-3">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => scrollToPhone(index)}
              aria-label={`Ir para a imagem ${index + 1}`}
              aria-current={index === current ? "true" : undefined}
              // Área de toque de 24px em volta do ponto de 6px
              className="group flex size-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full transition-colors duration-200",
                  index === current ? "bg-brand" : "bg-home-muted/40 group-hover:bg-home-muted",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
