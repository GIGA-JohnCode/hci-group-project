import { supabase } from "../lib/supabase";
import { Course } from "../types";

interface DBCourse {
  id: string;
  course_code: string;
  course_name: string;
  instructor: string | null;
  teacher_id: string | null;
  created_at: string;
}

function dbToCourse(row: DBCourse): Course {
  return {
    id: row.id,
    code: row.course_code,
    name: row.course_name,
    instructor: row.instructor ?? "",
  };
}

export async function fetchCourses(): Promise<Course[]> {
  const { data, error } = await supabase
    .from("courses")
    .select("id, course_code, course_name, instructor, teacher_id, created_at")
    .order("course_code");
  if (error) throw error;
  return (data as DBCourse[]).map(dbToCourse);
}

export async function createCourse(c: Omit<Course, "id">): Promise<Course> {
  const { data, error } = await supabase
    .from("courses")
    .insert({ course_code: c.code, course_name: c.name, instructor: c.instructor || null })
    .select()
    .single();
  if (error) throw error;
  return dbToCourse(data as DBCourse);
}

export async function updateCourse(id: string, c: Omit<Course, "id">): Promise<Course> {
  const { data, error } = await supabase
    .from("courses")
    .update({ course_code: c.code, course_name: c.name, instructor: c.instructor || null })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return dbToCourse(data as DBCourse);
}

export async function deleteCourse(id: string): Promise<void> {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteCoursesById(ids: string[]): Promise<void> {
  const { error } = await supabase.from("courses").delete().in("id", ids);
  if (error) throw error;
}
