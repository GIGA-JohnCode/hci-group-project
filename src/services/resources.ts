import { supabase } from "../lib/supabase";
import { Resource } from "../types";

const CATEGORY_TO_DB: Record<string, string> = {
  "Slides": "slides",
  "Notes": "notes",
  "Question Paper": "question_paper",
  "Book": "other",
  "Reference": "other",
  "Other": "other",
};
const DB_TO_CATEGORY: Record<string, string> = {
  "slides": "Slides",
  "notes": "Notes",
  "question_paper": "Question Paper",
  "other": "Other",
};

// ─── DB row type ──────────────────────────────────────────────────────────────

interface DBResource {
  id: string;
  name: string;
  type: string;
  course_id: string;
  storage_path: string;
  file_size_bytes: number | null;
  uploaded_by: string | null;
  uploaded_at: string;
  category: string | null;
  description: string | null;
  url: string | null;
  size: string | null;
  created_at: string | null;
  courses?: { course_code: string } | null;
  profiles?: { full_name: string | null } | null;
  activity_resources?: { activity_id: string }[];
}

function bytesToHuman(bytes: number | null): string | undefined {
  if (!bytes) return undefined;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Mapper ───────────────────────────────────────────────────────────────────

export function dbToResource(row: DBResource): Resource {
  let fileUrl = row.url || undefined;
  if (!fileUrl && row.storage_path) {
    const { data } = supabase.storage.from("resources").getPublicUrl(row.storage_path);
    if (data?.publicUrl) {
      fileUrl = data.publicUrl;
    }
  }

  return {
    id: row.id,
    name: row.name,
    type: (row.category ?? "pdf") as Resource["type"],
    category: (DB_TO_CATEGORY[row.type] ?? "Other") as Resource["category"],
    addedBy: row.profiles?.full_name ?? "Unknown",
    activityIds: (row.activity_resources ?? []).map((ar) => ar.activity_id),
    courseCode: row.courses?.course_code ?? "",
    size: row.size ?? bytesToHuman(row.file_size_bytes),
    description: row.description ?? undefined,
    url: fileUrl,
  };
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

const SELECT = `
  id, name, type, course_id, storage_path, file_size_bytes, uploaded_by, uploaded_at,
  category, description, url, size, created_at,
  courses(course_code),
  profiles(full_name),
  activity_resources(activity_id)
`;

export async function fetchResources(): Promise<Resource[]> {
  const { data, error } = await supabase
    .from("resources")
    .select(SELECT)
    .order("uploaded_at", { ascending: false });
  if (error) throw error;
  return (data as DBResource[]).map(dbToResource);
}

export async function uploadResourceFile(
  file: File,
  userId: string,
): Promise<{ storagePath: string; url: string; fileSizeBytes: number; type: Resource["type"] }> {
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from("resources").upload(path, file);
  if (error) throw error;
  const { data } = supabase.storage.from("resources").getPublicUrl(path);
  let type: Resource["type"] = "doc";
  if (file.type === "application/pdf") type = "pdf";
  else if (file.type.startsWith("image/")) type = "image";
  return { storagePath: path, url: data.publicUrl, fileSizeBytes: file.size, type };
}

export async function createResource(payload: {
  name: string;
  type: string;
  category: string;
  courseId: string;
  uploadedBy: string;
  activityId?: string;
  storagePath?: string;
  fileSizeBytes?: number;
  size?: string;
  description?: string;
  url?: string;
}): Promise<Resource> {
  const { data, error } = await supabase
    .from("resources")
    .insert({
      name: payload.name,
      type: CATEGORY_TO_DB[payload.category] ?? "other",
      course_id: payload.courseId,
      uploaded_by: payload.uploadedBy,
      storage_path: payload.storagePath ?? "",
      file_size_bytes: payload.fileSizeBytes ?? null,
      category: payload.type,
      description: payload.description || null,
      url: payload.url || null,
      size: payload.size || null,
    })
    .select(SELECT)
    .single();
  if (error) throw error;

  const res = data as DBResource;

  if (payload.activityId) {
    await supabase.from("activity_resources").insert({
      activity_id: payload.activityId,
      resource_id: res.id,
    });
    const { data: full, error: fullErr } = await supabase
      .from("resources")
      .select(SELECT)
      .eq("id", res.id)
      .single();
    if (fullErr) throw fullErr;
    return dbToResource(full as DBResource);
  }

  return dbToResource(res);
}

export async function updateResource(
  id: string,
  payload: Partial<{
    name: string;
    type: string;
    category: string;
    size: string;
    description: string;
    url: string;
  }>,
): Promise<Resource> {
  const { data, error } = await supabase
    .from("resources")
    .update({
      ...(payload.name !== undefined && { name: payload.name }),
      ...(payload.type !== undefined && { category: payload.type }),
      ...(payload.category !== undefined && { type: CATEGORY_TO_DB[payload.category] ?? "other" }),
      ...(payload.size !== undefined && { size: payload.size || null }),
      ...(payload.description !== undefined && { description: payload.description || null }),
      ...(payload.url !== undefined && { url: payload.url || null }),
    })
    .eq("id", id)
    .select(SELECT)
    .single();
  if (error) throw error;
  return dbToResource(data as DBResource);
}

export async function deleteResource(id: string): Promise<void> {
  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteResourcesById(ids: string[]): Promise<void> {
  const { error } = await supabase.from("resources").delete().in("id", ids);
  if (error) throw error;
}

export async function assignResourcesToActivity(
  resourceIds: string[],
  activityId: string,
): Promise<void> {
  const rows = resourceIds.map((rid) => ({
    resource_id: rid,
    activity_id: activityId,
  }));
  const { error } = await supabase
    .from("activity_resources")
    .upsert(rows, { onConflict: "resource_id,activity_id" });
  if (error) throw error;
}

export async function addExistingResourcesToActivity(
  resourceIds: string[],
  activityId: string,
): Promise<void> {
  return assignResourcesToActivity(resourceIds, activityId);
}
