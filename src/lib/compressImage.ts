// Keep two data URLs and their brief comfortably within the deployment body limit.
const MAX_DATA_URL_LENGTH = 1_950_000;

export async function compressImageFile(image: Blob): Promise<string> {
  const url = URL.createObjectURL(image);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image conversion is unavailable");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    if (dataUrl.length > MAX_DATA_URL_LENGTH || !dataUrl.startsWith("data:image/jpeg;")) {
      throw new Error("Could not prepare image");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareRoomImage(source: string) {
  if (source.startsWith("data:image/jpeg;") && source.length <= MAX_DATA_URL_LENGTH) return source;
  const response = await fetch(source);
  if (!response.ok) throw new Error("Could not load room image");
  return compressImageFile(await response.blob());
}
