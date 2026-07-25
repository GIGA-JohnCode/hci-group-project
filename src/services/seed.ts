import { supabase } from "../lib/supabase";

const TYPE_MAP: Record<string, string> = {
  "Class Test": "class_test",
  "Lab Task": "lab_task",
  "Assignment": "assignment",
  "Quiz": "quiz",
  "Notice": "notice",
};

const COURSES = [
  { code: "CSE 3101", name: "Data Structures", instructor: "Dr. M. Rahman" },
  { code: "CSE 3103", name: "Algorithm Design", instructor: "Dr. S. Hossain" },
  { code: "CSE 3105", name: "Database Systems", instructor: "Dr. F. Akter" },
  { code: "CSE 3107", name: "Computer Networks", instructor: "Dr. K. Karim" },
];

const ACTIVITIES_SEED = [
  {
    courseCode: "CSE 3101",
    title: "Mid-term Class Test",
    type: "Class Test",
    date: "2026-07-28",
    time: "10:00 AM",
    scope: "Chapter 3–6: BST, AVL Trees, B-Trees, Heaps, Hash Tables (chaining & open addressing)",
    description: "Written test in Lab Block 3. Bring university ID. 45 min. No electronic devices.",
  },
  {
    courseCode: "CSE 3105",
    title: "Lab Task #4",
    type: "Lab Task",
    date: "2026-07-30",
    time: "2:00 PM",
    scope: "SQL Joins, Subqueries, Aggregate Functions. Normalization (1NF–3NF).",
    description: "Computer Lab 2. Pre-read ER diagram handout. Groups of max 2.",
  },
  {
    courseCode: "CSE 3103",
    title: "Assignment 2 Submission",
    type: "Assignment",
    date: "2026-08-04",
    time: "11:59 PM",
    scope: "Dynamic Programming: Matrix Chain Multiplication, LCS, 0/1 Knapsack.",
    description: "Submit as single PDF via portal. Show full derivations. –20% per late day.",
  },
  {
    courseCode: "CSE 3107",
    title: "Quiz: OSI & TCP/IP",
    type: "Quiz",
    date: "2026-08-07",
    time: "9:00 AM",
    scope: "OSI layers 1–4, TCP/IP model, CIDR subnetting, MAC vs IP addressing.",
    description: "15-min MCQ at class start. Closed book. No partial credit.",
  },
  {
    courseCode: "CSE 3101",
    title: "Final Class Test",
    type: "Class Test",
    date: "2026-08-15",
    time: "10:00 AM",
    scope: "Comprehensive: Chapter 1–9, Graphs, Sorting, complexity analysis.",
    description: "Cumulative exam, same format as mid-term. 60 minutes.",
  },
];

export async function seedDatabase(userId: string): Promise<{ courses: number; activities: number }> {
  // Insert courses
  const { data: insertedCourses, error: courseErr } = await supabase
    .from("courses")
    .insert(
      COURSES.map((c) => ({
        course_code: c.code,
        course_name: c.name,
        instructor: c.instructor,
        teacher_id: userId,
      }))
    )
    .select("id, course_code");
  if (courseErr) throw courseErr;

  const codeToId: Record<string, string> = {};
  for (const row of insertedCourses as { id: string; course_code: string }[]) {
    codeToId[row.course_code] = row.id;
  }

  // Insert activities
  const activityRows = ACTIVITIES_SEED.map((a) => ({
    title: a.title,
    type: TYPE_MAP[a.type] ?? a.type,
    course_id: codeToId[a.courseCode],
    activity_date: a.date,
    activity_time: a.time,
    scope: a.scope,
    description: a.description,
    created_by: userId,
  })).filter((a) => a.course_id);

  const { data: insertedActivities, error: actErr } = await supabase
    .from("activities")
    .insert(activityRows)
    .select("id");
  if (actErr) throw actErr;

  return {
    courses: (insertedCourses as unknown[]).length,
    activities: (insertedActivities as unknown[]).length,
  };
}
