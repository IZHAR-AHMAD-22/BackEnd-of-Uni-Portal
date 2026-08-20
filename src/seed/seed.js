// Populates MongoDB with data that mirrors the frontend's mock dataset —
// same demo credentials, same institution shape — so the two projects feel
// like one system immediately after `npm run seed`.
//
// Run with: npm run seed   (safe to re-run — it wipes and rebuilds every time)
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";

import { User } from "../models/User.js";
import { Department } from "../models/Department.js";
import { Subject } from "../models/Subject.js";
import { Class } from "../models/Class.js";
import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { TimetableEntry } from "../models/TimetableEntry.js";
import { Grade } from "../models/Grade.js";
import { Attendance } from "../models/Attendance.js";
import { Assignment } from "../models/Assignment.js";
import { Submission } from "../models/Submission.js";
import { Announcement } from "../models/Announcement.js";
import { Complaint } from "../models/Complaint.js";
import { Event } from "../models/Event.js";
import { CalendarEvent } from "../models/CalendarEvent.js";
import { Notification } from "../models/Notification.js";

const MODELS = [
  User, Department, Subject, Class, Student, Teacher, TimetableEntry,
  Grade, Attendance, Assignment, Submission, Announcement, Complaint,
  Event, CalendarEvent, Notification,
];

async function wipe() {
  for (const model of MODELS) await model.deleteMany({});
}

async function hash(pw) {
  return bcrypt.hash(pw, 10);
}

async function run() {
  await connectDB();
  console.log("[seed] wiping existing collections…");
  await wipe();

  console.log("[seed] departments…");
  const deptDocs = await Department.insertMany([
    { name: "Computer Science", code: "CS" },
    { name: "Business Administration", code: "BA" },
    { name: "Engineering", code: "ENG" },
    { name: "Natural Sciences", code: "SCI" },
    { name: "Humanities", code: "HUM" },
  ]);
  const dept = Object.fromEntries(deptDocs.map((d) => [d.code, d]));

  console.log("[seed] subjects…");
  const subjectDocs = await Subject.insertMany([
    { code: "CS101", name: "Programming Fundamentals", department: dept.CS._id, credits: 3 },
    { code: "CS210", name: "Data Structures", department: dept.CS._id, credits: 4 },
    { code: "CS305", name: "Database Systems", department: dept.CS._id, credits: 3 },
    { code: "CS330", name: "Operating Systems", department: dept.CS._id, credits: 4 },
    { code: "CS220", name: "Object-Oriented Programming", department: dept.CS._id, credits: 4 },
    { code: "MATH150", name: "Calculus I", department: dept.SCI._id, credits: 3 },
    { code: "PHY110", name: "Physics I", department: dept.SCI._id, credits: 3 },
    { code: "STAT201", name: "Statistics", department: dept.SCI._id, credits: 3 },
    { code: "ENG101", name: "English Composition", department: dept.HUM._id, credits: 2 },
    { code: "COMM120", name: "Communication Skills", department: dept.HUM._id, credits: 2 },
  ]);
  const subj = Object.fromEntries(subjectDocs.map((s) => [s.code, s]));

  console.log("[seed] classes…");
  const classDocs = await Class.insertMany([
    { name: "BSCS-1A", department: dept.CS._id, semester: 1, academicYear: "2025-2026", room: "Tech 101", schedule: "Mon-Fri, 08:00-14:00" },
    { name: "BSCS-2A", department: dept.CS._id, semester: 3, academicYear: "2025-2026", room: "Tech 102", schedule: "Mon-Fri, 08:00-14:00" },
    { name: "BSCS-3A", department: dept.CS._id, semester: 5, academicYear: "2025-2026", room: "Tech 205", schedule: "Mon-Fri, 09:00-15:00" },
    { name: "BSCS-4A", department: dept.CS._id, semester: 7, academicYear: "2025-2026", room: "Tech 206", schedule: "Mon-Fri, 09:00-15:00" },
  ]);
  const cls = Object.fromEntries(classDocs.map((c) => [c.name, c]));

  console.log("[seed] admin + teachers…");
  const adminUser = await User.create({
    name: "Jonathan Reeves", email: "admin@edusphere.com", passwordHash: await hash("admin123"),
    role: "admin", isVerified: true, status: "active",
  });

  const teacherSeeds = [
    { firstName: "Sarah", lastName: "Whitmore", email: "teacher@edusphere.com", password: "teacher123", employeeId: "EMP-2001", department: "CS", designation: "Associate Professor", office: "Tech Building, Room 214", courses: ["CS101", "CS210", "CS220"], classes: ["BSCS-1A", "BSCS-2A"] },
    { firstName: "David", lastName: "Nkemelu", email: "d.nkemelu@edusphere.com", password: "teacher123", employeeId: "EMP-2002", department: "CS", designation: "Assistant Professor", office: "Tech Building, Room 118", courses: ["CS305", "CS330"], classes: ["BSCS-3A"] },
    { firstName: "Elena", lastName: "Marchetti", email: "e.marchetti@edusphere.com", password: "teacher123", employeeId: "EMP-2003", department: "SCI", designation: "Professor", office: "Sciences Hall, Room 302", courses: ["MATH150", "PHY110"], classes: ["BSCS-1A"] },
    { firstName: "Marcus", lastName: "Reyes", email: "m.reyes@edusphere.com", password: "teacher123", employeeId: "EMP-2004", department: "HUM", designation: "Lecturer", office: "Humanities Wing, Room 45", courses: ["ENG101", "COMM120"], classes: ["BSCS-1A", "BSCS-2A"] },
    { firstName: "Priya", lastName: "Anand", email: "p.anand@edusphere.com", password: "teacher123", employeeId: "EMP-2005", department: "SCI", designation: "Associate Professor", office: "Sciences Hall, Room 210", courses: ["STAT201"], classes: ["BSCS-2A"] },
  ];

  const teachers = {};
  for (const t of teacherSeeds) {
    const user = await User.create({
      name: `${t.firstName} ${t.lastName}`, email: t.email, passwordHash: await hash(t.password),
      role: "teacher", isVerified: true, status: "active",
    });
    const teacher = await Teacher.create({
      user: user._id, employeeId: t.employeeId, firstName: t.firstName, lastName: t.lastName,
      phone: "+1 (555) 201-0001", department: dept[t.department]._id, designation: t.designation, office: t.office,
      courses: t.courses.map((c) => subj[c]._id), classes: t.classes.map((c) => cls[c]._id),
    });
    teachers[t.employeeId] = teacher;
  }

  // Assign class teachers now that Teacher docs exist.
  cls["BSCS-1A"].teacher = teachers["EMP-2003"]._id; await cls["BSCS-1A"].save();
  cls["BSCS-2A"].teacher = teachers["EMP-2001"]._id; await cls["BSCS-2A"].save();
  cls["BSCS-3A"].teacher = teachers["EMP-2002"]._id; await cls["BSCS-3A"].save();
  cls["BSCS-4A"].teacher = teachers["EMP-2001"]._id; await cls["BSCS-4A"].save();

  console.log("[seed] students…");
  const names = [
    ["Ahmed", "Khan"], ["Maria", "Santos"], ["Liam", "O'Connor"], ["Fatima", "Al-Sayed"],
    ["Noah", "Bergstrom"], ["Aisha", "Bello"], ["Ethan", "Park"], ["Sofia", "Rossi"],
    ["Yuki", "Tanaka"], ["Chloe", "Dubois"], ["Daniel", "Kim"], ["Amara", "Chukwu"],
  ];
  const classCycle = ["BSCS-1A", "BSCS-2A", "BSCS-3A", "BSCS-4A"];
  const students = [];
  for (let i = 0; i < names.length; i++) {
    const [firstName, lastName] = names[i];
    const isDemo = i === 0;
    const email = isDemo ? "student@edusphere.com" : `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/[^a-z]/g, "")}@edusphere.com`;
    const targetClass = cls[classCycle[i % 4]];

    const user = await User.create({
      name: `${firstName} ${lastName}`, email, passwordHash: await hash(isDemo ? "student123" : "student123"),
      role: "student", isVerified: true, status: "active",
    });

    const gpa = Number((2.6 + ((i * 37) % 140) / 100).toFixed(2));
    const student = await Student.create({
      user: user._id, studentId: `EDU-STU-${1001 + i}`, rollNo: `R-${100 + i}`,
      firstName, lastName, phone: `+1 (555) 300-01${10 + i}`, gender: i % 2 === 0 ? "Male" : "Female",
      dob: new Date(2004 + (i % 4), i % 9, 10 + (i % 15)),
      department: dept.CS._id, class: targetClass._id, section: "A", program: "BS Computer Science",
      semester: targetClass.semester, enrollmentDate: new Date(2021 + (i % 4), 7, 15),
      gpa, cgpa: Number((gpa - 0.08).toFixed(2)), attendance: 82 + ((i * 13) % 18), completedCredits: 30 + i * 6,
      address: "1204 Maple Avenue, Springfield",
      guardian: { name: `${lastName} Sr.`, relationship: "Parent", phone: `+1 (555) 400-01${i}`, email: `guardian.${lastName.toLowerCase()}@example.com`, address: "1204 Maple Avenue, Springfield" },
      emergencyContact: { name: `${firstName} Emergency Contact`, relationship: "Sibling", phone: `+1 (555) 500-01${i}` },
    });
    students.push(student);
  }

  console.log("[seed] timetable…");
  const timetableSeed = [
    ["BSCS-1A", "Mon", "08:00", "MATH150", "EMP-2003", "Sci 210"], ["BSCS-1A", "Mon", "09:00", "PHY110", "EMP-2003", "Sci 210"],
    ["BSCS-1A", "Mon", "11:00", "ENG101", "EMP-2004", "Hum 45"], ["BSCS-1A", "Tue", "08:00", "CS101", "EMP-2001", "Tech 101"],
    ["BSCS-1A", "Wed", "08:00", "CS101", "EMP-2001", "Tech 101"], ["BSCS-1A", "Thu", "08:00", "MATH150", "EMP-2003", "Sci 210"],
    ["BSCS-1A", "Fri", "08:00", "PHY110", "EMP-2003", "Sci 210"],
    ["BSCS-2A", "Mon", "08:00", "CS210", "EMP-2001", "Tech 102"], ["BSCS-2A", "Mon", "09:00", "STAT201", "EMP-2005", "Sci 118"],
    ["BSCS-2A", "Tue", "08:00", "CS220", "EMP-2001", "Tech 102"], ["BSCS-2A", "Wed", "08:00", "CS210", "EMP-2001", "Tech 102"],
    ["BSCS-2A", "Thu", "08:00", "STAT201", "EMP-2005", "Sci 118"], ["BSCS-2A", "Fri", "08:00", "CS220", "EMP-2001", "Tech 102"],
  ];
  await TimetableEntry.insertMany(
    timetableSeed.map(([className, day, time, code, empId, room]) => ({
      class: cls[className]._id, day, time, subject: subj[code]._id, teacher: teachers[empId]._id, room,
    }))
  );
  // Break slots
  await TimetableEntry.insertMany(
    ["BSCS-1A", "BSCS-2A"].flatMap((c) =>
      ["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => ({ class: cls[c]._id, day, time: "10:00", subject: null, teacher: null, room: "" }))
    )
  );

  console.log("[seed] grades & attendance…");
  const gradeSubjects = ["CS101", "CS210", "MATH150", "PHY110", "ENG101"];
  for (const [i, student] of students.entries()) {
    for (const code of gradeSubjects) {
      const midterm = 60 + ((i * 7 + code.length * 11) % 35);
      const final = 55 + ((i * 5 + code.length * 13) % 40);
      const total = Math.round(midterm * 0.4 + final * 0.6);
      const grade = total >= 93 ? "A" : total >= 87 ? "B+" : total >= 80 ? "B" : total >= 70 ? "C" : "D";
      await Grade.create({
        student: student._id, subject: subj[code]._id, class: student.class, semester: student.semester,
        assessment: "Final Result", midterm, final, total, grade, gpa: Number((total / 25).toFixed(2)),
      });
    }
    // Two weeks of attendance across the student's first two subjects.
    for (const code of gradeSubjects.slice(0, 2)) {
      for (let d = 1; d <= 14; d++) {
        const r = (i + d) % 10;
        const status = r === 0 ? "absent" : r === 1 ? "late" : d % 7 === 0 ? "holiday" : "present";
        await Attendance.create({ student: student._id, subject: subj[code]._id, class: student.class, date: new Date(2026, 7, d), status });
      }
    }
  }

  console.log("[seed] assignments & submissions…");
  const assignmentSeed = [
    { title: "Linked List Implementation", code: "CS210", empId: "EMP-2001", className: "BSCS-2A", dueDate: "2026-08-14", maxMarks: 20, description: "Implement a singly and doubly linked list with insert, delete, and search operations.", instructions: "Submit source code and a short README." },
    { title: "Newton's Laws Problem Set", code: "PHY110", empId: "EMP-2003", className: "BSCS-1A", dueDate: "2026-08-12", maxMarks: 15, description: "Solve the ten problems covering Newton's three laws of motion.", instructions: "Handwritten or typed, single PDF." },
    { title: "Essay: Academic Integrity", code: "ENG101", empId: "EMP-2004", className: "BSCS-1A", dueDate: "2026-08-05", maxMarks: 10, description: "Write a 1000-word essay reflecting on academic integrity.", instructions: "APA formatting, double spaced." },
    { title: "OOP Mini Project: Library System", code: "CS220", empId: "EMP-2001", className: "BSCS-2A", dueDate: "2026-08-25", maxMarks: 30, description: "Build a small OOP library management console app.", instructions: "Any OOP language; include a class diagram." },
  ];
  for (const a of assignmentSeed) {
    const assignment = await Assignment.create({
      title: a.title, subject: subj[a.code]._id, teacher: teachers[a.empId]._id, class: cls[a.className]._id,
      dueDate: new Date(a.dueDate), maxMarks: a.maxMarks, description: a.description, instructions: a.instructions, status: "open",
    });
    const roster = students.filter((s) => s.class.toString() === cls[a.className]._id.toString());
    if (roster[0]) {
      await Submission.create({ assignment: assignment._id, student: roster[0]._id, submittedAt: new Date(), fileName: "submission.pdf", status: "submitted" });
    }
  }

  console.log("[seed] announcements, complaints, events, calendar…");
  await Announcement.insertMany([
    { title: "Midterm Examination Schedule Released", category: "exam", priority: "high", author: adminUser._id, authorName: "Office of the Registrar", body: "The midterm examination schedule for Fall 2026 is now available on the student portal.", date: new Date("2026-08-08") },
    { title: "Library Extended Hours During Finals", category: "general", priority: "normal", author: adminUser._id, authorName: "University Library", body: "The main library will remain open until 2:00 AM during the two weeks preceding final examinations.", date: new Date("2026-08-07") },
    { title: "Campus Closed for National Holiday", category: "holiday", priority: "normal", author: adminUser._id, authorName: "Administration", body: "The university will be closed on August 14th in observance of the national holiday.", date: new Date("2026-08-05") },
  ]);

  await Complaint.create({
    refId: "CMP-1042", subject: "Examination Schedule Conflict", category: "examination", priority: "high",
    description: "Two of my midterm exams are scheduled at the same time on August 14th.",
    submittedBy: students[0].user, role: "student", status: "in_progress",
    updates: [{ date: new Date("2026-08-08"), note: "Complaint submitted." }, { date: new Date("2026-08-09"), note: "Assigned to the Examinations Office for review." }],
  });

  await Event.insertMany([
    { title: "Fall Career Fair", type: "career", date: new Date("2026-08-20"), time: "10:00 AM - 4:00 PM", location: "Main Gymnasium", organizer: "Career Services", description: "Connect with over 60 employers across technology, finance, and engineering." },
    { title: "AI & Ethics Seminar", type: "seminar", date: new Date("2026-08-15"), time: "2:00 PM - 4:00 PM", location: "Auditorium A", organizer: "Department of Computer Science", description: "A panel discussion on the ethical implications of AI in society." },
    { title: "Robotics Workshop", type: "workshop", date: new Date("2026-08-18"), time: "1:00 PM - 5:00 PM", location: "Tech Building, Lab 3", organizer: "Robotics Club", description: "Hands-on workshop building and programming simple autonomous robots." },
  ]);

  await CalendarEvent.insertMany([
    { title: "Fall Semester Begins", date: new Date("2026-08-01"), type: "semester" },
    { title: "Add/Drop Deadline", date: new Date("2026-08-08"), type: "deadline" },
    { title: "Midterm Examinations Begin", date: new Date("2026-08-17"), type: "exam" },
    { title: "National Holiday", date: new Date("2026-08-14"), type: "holiday" },
    { title: "Final Examinations Begin", date: new Date("2026-09-14"), type: "exam" },
  ]);

  console.log("\n[seed] done. Demo accounts:");
  console.log("  student@edusphere.com / student123");
  console.log("  teacher@edusphere.com / teacher123");
  console.log("  admin@edusphere.com   / admin123\n");

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
