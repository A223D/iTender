"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Shrinks a photo in the browser before upload so creators on mobile data
 * don't upload 5–10 MB camera originals. Falls back to the original file if
 * the browser can't decode it (e.g. some HEIC files outside Safari).
 */
export async function resizeImage(file: File, maxSide: number, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

export const IMAGE_MAX_SIDE = { avatar: 800, gallery: 1600 } as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Uploads to the `profile-images` bucket and returns the public URL. */
export async function uploadProfileImage(
  supabase: SupabaseClient,
  userId: string,
  file: File,
  kind: "profile" | "gallery",
  index = 0,
): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be under 10 MB.");
  const blob = await resizeImage(file, kind === "profile" ? IMAGE_MAX_SIDE.avatar : IMAGE_MAX_SIDE.gallery);
  const ext = blob.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() ?? "jpg").toLowerCase();
  const path = `${userId}/${kind === "profile" ? "profile" : `gallery-${index}`}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("profile-images")
    .upload(path, blob, { contentType: blob.type || file.type, upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from("profile-images").getPublicUrl(path).data.publicUrl;
}
