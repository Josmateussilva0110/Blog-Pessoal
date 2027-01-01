import { useCallback, useEffect, useRef, useState } from "react";
import type { LocalImage } from "@/features/projects/hooks/useProjectImages";

function toExistingCover(url?: string): LocalImage | null {
  return url ? { id: url, url, isExisting: true } : null;
}

/** Estado da capa no formulário de projeto: uma única imagem, à parte da galeria */
export function useProjectCover() {
  const [cover, setCover] = useState<LocalImage | null>(null);
  const localUrlRef = useRef<string | null>(null);

  /** Troca a capa e libera a URL local (blob:) da anterior */
  const replaceCover = useCallback((next: LocalImage | null) => {
    if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current);
    localUrlRef.current = next?.file ? next.url : null;
    setCover(next);
  }, []);

  useEffect(
    () => () => {
      if (localUrlRef.current) URL.revokeObjectURL(localUrlRef.current);
    },
    [],
  );

  const resetCover = useCallback((url?: string) => replaceCover(toExistingCover(url)), [replaceCover]);

  const selectCover = useCallback(
    (file: File) => replaceCover({ id: crypto.randomUUID(), url: URL.createObjectURL(file), file }),
    [replaceCover],
  );

  const removeCover = useCallback(() => replaceCover(null), [replaceCover]);

  return { cover, resetCover, selectCover, removeCover };
}
