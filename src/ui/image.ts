import { notify } from '../core/store';

/** Read an image file into a data URL, with size and type guards. */
export function readImage(file: File, onLoad: (dataUrl: string) => void, maxMb = 3): void {
  if (!file.type.startsWith('image/')) {
    notify('O ficheiro escolhido não é uma imagem', 'error');
    return;
  }
  if (file.size > maxMb * 1024 * 1024) {
    notify(`Imagem demasiado grande (máximo ${maxMb} MB)`, 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onLoad(reader.result);
  };
  reader.onerror = () => notify('Não foi possível ler a imagem', 'error');
  reader.readAsDataURL(file);
}
