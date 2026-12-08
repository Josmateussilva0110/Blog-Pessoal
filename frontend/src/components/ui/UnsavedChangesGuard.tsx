import { useCallback, useEffect, useRef } from "react";
import { useBlocker, type BlockerFunction } from "react-router-dom";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

type UnsavedChangesGuardProps = {
  /** Há alterações não salvas (desligar durante o envio, senão o redirecionamento pós-salvar é barrado) */
  when: boolean;
};

/**
 * Pergunta antes de sair de um formulário com alterações não salvas: navegação
 * interna (menu, Cancelar, voltar) abre a confirmação; fechar ou recarregar a aba
 * usa o aviso nativo do navegador.
 */
export function UnsavedChangesGuard({ when }: UnsavedChangesGuardProps) {
  // Ref: o bloqueio lê o valor do momento da navegação, não o do último render do router
  const whenRef = useRef(when);
  whenRef.current = when;

  const shouldBlock = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) =>
      whenRef.current && currentLocation.pathname !== nextLocation.pathname,
    [],
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!when) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [when]);

  return (
    <ConfirmModal
      open={blocker.state === "blocked"}
      title="Sair sem salvar?"
      description="As alterações feitas neste formulário serão perdidas."
      confirmLabel="Sair sem salvar"
      cancelLabel="Continuar editando"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}
