// Embed a validated raster image so the project can preview it without a temporary URL.
export async function readElementImage(file: File): Promise<string> {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        throw new Error("Choose a PNG, JPEG or WebP image.");
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Choose an image smaller than 5 MB.");
    }

    const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Unable to read the image."));
        reader.readAsDataURL(file);
    });

    const image = new Image();
    image.src = source;
    try {
        await image.decode();
    } catch {
        throw new Error("The selected file could not be decoded as an image.");
    }
    return source;
}
