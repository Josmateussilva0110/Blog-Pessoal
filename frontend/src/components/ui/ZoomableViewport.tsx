import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/cn";

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 3;
export const ZOOM_STEP = 0.25;

/** Botões de zoom sobre a mídia (fundo escurecido) */
const ZOOM_BUTTON_CLASS = cn(
  "inline-flex size-8 items-center justify-center rounded-md text-on-scrim/80 transition-colors",
  "hover:bg-on-scrim/10 hover:text-on-scrim",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
  "disabled:pointer-events-none disabled:opacity-35",
);

export function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function ZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  const zoomLabel = `${Math.round(zoom * 100)}%`;

  return (
    <div className="flex items-center gap-1 rounded-lg border border-on-scrim/15 bg-scrim/40 p-1">
      <button
        type="button"
        className={ZOOM_BUTTON_CLASS}
        aria-label="Diminuir zoom"
        disabled={zoom <= MIN_ZOOM}
        onClick={onZoomOut}
      >
        <ZoomOut className="size-4" aria-hidden />
      </button>

      <span className="min-w-[3rem] text-center font-mono text-3xs tabular-nums text-on-scrim/70">
        {zoomLabel}
      </span>

      <button
        type="button"
        className={ZOOM_BUTTON_CLASS}
        aria-label="Aumentar zoom"
        disabled={zoom >= MAX_ZOOM}
        onClick={onZoomIn}
      >
        <ZoomIn className="size-4" aria-hidden />
      </button>

      <button
        type="button"
        className={ZOOM_BUTTON_CLASS}
        aria-label="Resetar zoom"
        disabled={zoom === 1}
        onClick={onReset}
      >
        <RotateCcw className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

export function ZoomableViewport({ zoom, children }: { zoom: number; children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(0);

  // O scale não muda o espaço ocupado: a altura real é medida e multiplicada pelo zoom
  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    const updateHeight = () => setContentHeight(element.offsetHeight);
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-auto overscroll-contain touch-pan-x touch-pan-y [-webkit-overflow-scrolling:touch]",
        // Até 100% a imagem cabe na largura; com zoom a barra é necessária para arrastar com o mouse
        zoom > 1
          ? "[scrollbar-color:var(--color-home-raised)_transparent] [scrollbar-width:thin]"
          : "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
      )}
    >
      {/* Larguras em %: em px ficariam desatualizadas e criariam rolagem lateral sem zoom */}
      <div
        className="relative mx-auto"
        style={{ width: `${zoom * 100}%`, height: contentHeight * zoom }}
      >
        <div
          ref={contentRef}
          className="absolute left-0 top-0 origin-top-left py-1 transition-transform duration-150 ease-out"
          style={{ width: `${100 / zoom}%`, transform: `scale(${zoom})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
