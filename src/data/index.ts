import { Activity, Course, Resource } from "../types";

// ─── Data ─────────────────────────────────────────────────────────────────────

export const INITIAL_COURSES: Course[] = [
  {
    id: "1",
    code: "CSE 3101",
    name: "Data Structures",
    instructor: "Dr. M. Rahman",
  },
  {
    id: "2",
    code: "CSE 3103",
    name: "Algorithm Design",
    instructor: "Dr. S. Hossain",
  },
  {
    id: "3",
    code: "CSE 3105",
    name: "Database Systems",
    instructor: "Dr. F. Akter",
  },
  {
    id: "4",
    code: "CSE 3107",
    name: "Computer Networks",
    instructor: "Dr. K. Karim",
  },
];

export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: "a1",
    title: "Mid-term Class Test",
    type: "Class Test",
    course: "Data Structures",
    courseCode: "CSE 3101",
    date: "2026-07-28",
    time: "10:00 AM",
    scope:
      "Chapter 3–6: BST, AVL Trees, B-Trees, Heaps, Hash Tables (chaining & open addressing)",
    description:
      "Written test in Lab Block 3. Bring university ID. 45 min. No electronic devices.",
    notif: {
      status: "scheduled",
      notifDate: "2026-07-27",
      notifHour: 10,
      notifMin: 0,
      notifAmPm: "am",
    },
  },
  {
    id: "a2",
    title: "Lab Task #4",
    type: "Lab Task",
    course: "Database Systems",
    courseCode: "CSE 3105",
    date: "2026-07-30",
    time: "2:00 PM",
    scope:
      "SQL Joins, Subqueries, Aggregate Functions. Normalization (1NF–3NF).",
    description:
      "Computer Lab 2. Pre-read ER diagram handout. Groups of max 2.",
    notif: {
      status: "pushed",
      notifDate: "2026-07-29",
      notifHour: 2,
      notifMin: 0,
      notifAmPm: "pm",
    },
  },
  {
    id: "a3",
    title: "Assignment 2 Submission",
    type: "Assignment",
    course: "Algorithm Design",
    courseCode: "CSE 3103",
    date: "2026-08-04",
    time: "11:59 PM",
    scope:
      "Dynamic Programming: Matrix Chain Multiplication, LCS, 0/1 Knapsack.",
    description:
      "Submit as single PDF via portal. Show full derivations. –20% per late day.",
    notif: {
      status: "scheduled",
      notifDate: "2026-08-03",
      notifHour: 11,
      notifMin: 55,
      notifAmPm: "pm",
    },
  },
  {
    id: "a4",
    title: "Quiz: OSI & TCP/IP",
    type: "Quiz",
    course: "Computer Networks",
    courseCode: "CSE 3107",
    date: "2026-08-07",
    time: "9:00 AM",
    scope:
      "OSI layers 1–4, TCP/IP model, CIDR subnetting, MAC vs IP addressing.",
    description:
      "15-min MCQ at class start. Closed book. No partial credit.",
    notif: {
      status: "off",
      notifDate: "2026-08-06",
      notifHour: 9,
      notifMin: 0,
      notifAmPm: "am",
    },
  },
  {
    id: "a5",
    title: "Final Class Test",
    type: "Class Test",
    course: "Data Structures",
    courseCode: "CSE 3101",
    date: "2026-08-15",
    time: "10:00 AM",
    scope:
      "Comprehensive: Chapter 1–9, Graphs, Sorting, complexity analysis.",
    description:
      "Cumulative exam, same format as mid-term. 60 minutes.",
    notif: {
      status: "scheduled",
      notifDate: "2026-08-13",
      notifHour: 10,
      notifMin: 0,
      notifAmPm: "am",
    },
  },
];

export const PAST_ACTIVITIES: Activity[] = [
  {
    id: "p1",
    title: "Lab Task #3",
    type: "Lab Task",
    course: "Database Systems",
    courseCode: "CSE 3105",
    date: "2026-07-10",
    time: "2:00 PM",
    scope: "ER Diagrams, relational schema design",
    description: "Completed.",
    isPast: true,
    notif: {
      status: "pushed",
      notifDate: "2026-07-09",
      notifHour: 2,
      notifMin: 0,
      notifAmPm: "pm",
    },
  },
  {
    id: "p2",
    title: "Assignment 1",
    type: "Assignment",
    course: "Algorithm Design",
    courseCode: "CSE 3103",
    date: "2026-07-14",
    time: "11:59 PM",
    scope:
      "Divide & Conquer: Merge Sort, Quick Sort, Binary Search",
    description: "Graded. Class average: 78%.",
    isPast: true,
    notif: {
      status: "pushed",
      notifDate: "2026-07-13",
      notifHour: 11,
      notifMin: 55,
      notifAmPm: "pm",
    },
  },
  {
    id: "p3",
    title: "Quiz 1: OSI Basics",
    type: "Quiz",
    course: "Computer Networks",
    courseCode: "CSE 3107",
    date: "2026-07-17",
    time: "9:00 AM",
    scope: "OSI model, physical & data link layers",
    description: "Completed.",
    isPast: true,
    notif: {
      status: "pushed",
      notifDate: "2026-07-16",
      notifHour: 9,
      notifMin: 0,
      notifAmPm: "am",
    },
  },
];

export const INITIAL_RESOURCES: Resource[] = [
  {
    id: "r1",
    name: "BST & AVL Trees — Lecture Slides",
    type: "pdf",
    category: "Slides",
    addedBy: "Admin",
    activityIds: ["a1"],
    courseCode: "CSE 3101",
    size: "2.4 MB",
    description:
      "Covers BST operations, AVL rotations, and height-balanced properties. Includes worked examples from mid-term prep.",
  },
  {
    id: "r2",
    name: "Hash Table Cheat Sheet",
    type: "doc",
    category: "Notes",
    addedBy: "Rafiq H.",
    activityIds: ["a1"],
    courseCode: "CSE 3101",
    size: "340 KB",
    description:
      "Quick reference for chaining vs open addressing collision strategies with complexity comparison.",
  },
  {
    id: "r3",
    name: "Mid-term Practice Set",
    type: "pdf",
    category: "Question Paper",
    addedBy: "Mitu A.",
    activityIds: ["a1"],
    courseCode: "CSE 3101",
    size: "1.1 MB",
    description:
      "15 practice problems with solutions covering the complete mid-term scope.",
  },
  {
    id: "r4",
    name: "Data Structures Full Notes",
    type: "pdf",
    category: "Notes",
    addedBy: "Admin",
    courseCode: "CSE 3101",
    size: "8.1 MB",
    description:
      "Comprehensive semester notes covering all topics from Chapter 1 through 9.",
  },
  {
    id: "r5",
    name: "SQL Joins Visual Guide",
    type: "link",
    category: "Reference",
    addedBy: "Nadia R.",
    activityIds: ["a2"],
    courseCode: "CSE 3105",
    description:
      "Interactive visual guide showing INNER, LEFT, RIGHT, and FULL OUTER joins with Venn diagrams.",
    url: "https://sql-joins.example.edu/guide",
  },
  {
    id: "r6",
    name: "Lab 4 ER Diagram",
    type: "pdf",
    category: "Slides",
    addedBy: "Admin",
    activityIds: ["a2"],
    courseCode: "CSE 3105",
    size: "890 KB",
  },
  {
    id: "r7",
    name: "DP Algorithms Notes",
    type: "pdf",
    category: "Notes",
    addedBy: "Sumon K.",
    activityIds: ["a3"],
    courseCode: "CSE 3103",
    size: "3.2 MB",
    description:
      "Handwritten notes on Matrix Chain Multiplication, LCS, and 0/1 Knapsack with recurrence derivations.",
  },
  {
    id: "r8",
    name: "CLRS Ch.15 Extract",
    type: "pdf",
    category: "Book",
    addedBy: "Admin",
    courseCode: "CSE 3103",
    size: "1.8 MB",
    description:
      "Scanned extract from CLRS covering dynamic programming fundamentals.",
  },
  {
    id: "r9",
    name: "OSI Model Diagram",
    type: "image",
    category: "Reference",
    addedBy: "Admin",
    activityIds: ["a4"],
    courseCode: "CSE 3107",
    size: "520 KB",
    description:
      "High-resolution diagram of all 7 OSI layers with protocol examples at each layer.",
  },
  {
    id: "r10",
    name: "Subnet Calculator",
    type: "link",
    category: "Reference",
    addedBy: "Imran T.",
    activityIds: ["a4"],
    courseCode: "CSE 3107",
    description:
      "Online tool for CIDR notation and subnet mask calculations. Useful for quiz prep.",
    url: "https://subnet-calc.example.edu",
  },
];
