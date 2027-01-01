import { useRef, type ChangeEvent } from "react";
import {
  formatMegabytes,
  IMAGE_FORMAT_LABELS,
  PROJECT_IMAGE_MAX_BYTES,
  PROJECT_IMAGE_MIME_TYPES,
} from "@blog/shared/constants";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast";
import type { LocalImage } from "@/features/projects/hooks/useProjectImages";
import { partitionImageFiles } from "@/lib/imageFiles";

type ProjectCoverFieldProps = {
  cover: LocalImage | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
};

/** Seção da capa: imagem única que preenche o palco do projeto na home */
export function ProjectCoverField({ cover, onSelect, onRemove }: ProjectCoverFieldProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const selectButtonRef = useRef<HTMLButtonElement>(null);

  function handleRemove() {
    onRemove();
    // O botão "Remover" some: sem isso o foco do teclado se perderia
    selectButtonRef.current?.focus();
  }

  function handleSelection(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    // Limpa para permitir escolher o mesmo arquivo de novo
    event.target.value = "";

    const { accepted, rejected } = partitionImageFiles(selected, {
      mimeTypes: PROJECT_IMAGE_MIME_TYPES,
      maxBytes: PROJECT_IMAGE_MAX_BYTES,
    });

    if (rejected.length > 0) {
      toast.error(`Use ${IMAGE_FORMAT_LABELS} de até ${formatMegabytes(PROJECT_IMAGE_MAX_BYTES)}.`);
    }
    if (accepted[0]) onSelect(accepted[0]);
  }

  return (
    <section className="admin-card-muted space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-semibold text-home-ink">Capa do projeto</h2>
        <p className="mt-1 text-xs text-home-muted">
          Preenche o quadro do projeto na home. Use uma imagem 16:9, de preferência 1920 × 1080 (
          {IMAGE_FORMAT_LABELS}, até {formatMegabytes(PROJECT_IMAGE_MAX_BYTES)}). Sem capa, a home
          mostra a primeira imagem do sistema.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={PROJECT_IMAGE_MIME_TYPES.join(",")}
        className="hidden"
        aria-label="Arquivo da capa do projeto"
        onChange={handleSelection}
      />

      {cover && (
        // Mesma proporção e corte da home: o que aparece aqui é o que será publicado
        <img
          src={cover.url}
          alt="Prévia da capa do projeto"
          className="aspect-video w-full max-w-xl rounded-xl border border-home-line object-cover"
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          ref={selectButtonRef}
          type="button"
          size="sm"
          variant="outline"
          onClick={() => inputRef.current?.click()}
        >
          {cover ? "Trocar capa" : "Adicionar capa"}
        </Button>
        {cover && (
          <Button type="button" size="sm" variant="outline" onClick={handleRemove}>
            Remover capa
          </Button>
        )}
      </div>
    </section>
  );
}
