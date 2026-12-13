// Entrega de arquivos: compartilhar no celular e no tablet, baixar no computador.

/** Celular e tablet compartilham; no computador, o arquivo vai para Downloads. */
export const canShare = (files: File[]): boolean => matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files });

/** 'cancelled': a pessoa fechou sem escolher para onde mandar. */
export async function sendFiles(files: File[]): Promise<'shared' | 'saved' | 'cancelled'> {
  if (canShare(files)) {
    try {
      await navigator.share({ files });
      return 'shared';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled';
    }
  }
  for (const f of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    await new Promise((r) => setTimeout(r, 300)); // o navegador ignora downloads colados
  }
  return 'saved';
}
