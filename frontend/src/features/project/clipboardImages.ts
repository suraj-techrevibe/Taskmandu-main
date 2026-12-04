const CLIPBOARD_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

export function getClipboardImages(data: DataTransfer): File[] {
  const timestamp = Date.now();
  return Array.from(data.items).flatMap((item, index) => {
    const extension = CLIPBOARD_IMAGE_TYPES[item.type];
    if (!extension) return [];
    const file = item.getAsFile();
    if (!file) return [];
    if (file.name) return [file];
    return [new File([file], `pasted-image-${timestamp}-${index}.${extension}`, { type: item.type })];
  });
}
