// Student/Teacher documents don't store email directly (it lives on the
// linked User account) — this flattens it onto the response object so the
// frontend can read `student.email` / `teacher.email` without an extra hop.
export function withEmail(doc) {
  if (!doc) return doc;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  if (obj.user && typeof obj.user === "object" && obj.user.email) {
    obj.email = obj.user.email;
  }
  return obj;
}

export function withEmailMany(docs) {
  return docs.map(withEmail);
}
