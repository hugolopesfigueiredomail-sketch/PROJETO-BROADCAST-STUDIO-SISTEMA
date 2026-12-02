import { notify } from '../core/store';

export function outputUrl(): string {
  const url = new URL(window.location.href);
  url.hash = '#/output';
  return url.toString();
}

export function openOutputWindow(): void {
  const win = window.open(outputUrl(), 'bs-output', 'popup=yes,width=1440,height=810');
  if (!win) {
    notify('Janela bloqueada — permita popups para abrir o OUTPUT', 'warn');
    return;
  }
  win.focus();
}
