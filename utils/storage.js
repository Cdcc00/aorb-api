import { randomUUID } from "node:crypto";
import supabase from "#utils/supabase";

const BUCKET = "post-images";

export function isStorageConfigured() {
  return supabase !== null;
}

export async function uploadImage({ buffer, mimetype }) {
  const extension = mimetype === "image/png" ? "png" : "jpg";
  const path = `${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: mimetype });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
