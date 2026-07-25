import { supabase } from "../lib/supabase";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  profilePicUrl: string | null;
  role: "admin" | "student";
}

interface DBProfile {
  id: string;
  full_name: string | null;
  email: string;
  profile_pic_url: string | null;
  role: string;
  reminder_offset_hours: number;
}

async function getProfile(userId: string): Promise<DBProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, profile_pic_url, role, reminder_offset_hours")
    .eq("id", userId)
    .maybeSingle();
  if (error) console.error("[getProfile] error:", error.message, error.code);
  return data as DBProfile | null;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  const user = data.user!;
  const profile = await getProfile(user.id);

  return {
    id: user.id,
    email: user.email ?? email,
    displayName: profile?.full_name ?? email.split("@")[0] ?? "You",
    profilePicUrl: profile?.profile_pic_url ?? null,
    role: (profile?.role as "admin" | "student") ?? "student",
  };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession(): Promise<AuthUser | null> {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return null;

  const profile = await getProfile(session.user.id);
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    displayName: profile?.full_name ?? session.user.email?.split("@")[0] ?? "You",
    profilePicUrl: profile?.profile_pic_url ?? null,
    role: (profile?.role as "admin" | "student") ?? "student",
  };
}

export async function updateDisplayName(userId: string, name: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: name })
    .eq("id", userId);
  if (error) throw error;
}

export async function updateProfilePic(userId: string, url: string): Promise<void> {
  const { error } = await supabase
    .from("profiles")
    .update({ profile_pic_url: url })
    .eq("id", userId);
  if (error) throw error;
}
