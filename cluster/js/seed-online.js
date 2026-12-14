// Fills an online (non-sharded) database such as MongoDB Atlas with 1000 sample students.
// Usage: mongosh "<your connection string>" --username <user> --file cluster/js/seed-online.js
const uni = db.getSiblingDB("UniversityDB");
if (uni.students.countDocuments() > 0) {
  print("students already has data, skipping.");
} else {
  const docs = [];
  for (let i = 1; i <= 1000; i++) {
    docs.push({
      studentId: i,
      name: "Student " + i,
      department: i % 2 === 0 ? "CS" : "SE",
      semester: (i % 8) + 1,
      email: "student" + i + "@example.edu",
      cgpa: Number((2 + Math.random() * 2).toFixed(2))
    });
  }
  uni.students.insertMany(docs);
  uni.students.createIndex({ studentId: 1 }, { unique: true });
  print("Inserted " + docs.length + " students.");
}
