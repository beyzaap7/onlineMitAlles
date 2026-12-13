// Copy buttons for the press bios: button[data-copy-target] copies the text of the
// element with that id. Falls back to selecting the text when the Clipboard API is missing.

export function initCopyButtons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLButtonElement>('button[data-copy-target]').forEach((button) => {
    const label = button.textContent;
    button.addEventListener('click', async () => {
      const target = document.getElementById(button.dataset.copyTarget!) as HTMLTextAreaElement | null;
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.value);
      } catch {
        target.focus();
        target.select();
        return;
      }
      button.textContent = button.dataset.copied ?? label;
      window.setTimeout(() => (button.textContent = label), 2000);
    });
  });
}
