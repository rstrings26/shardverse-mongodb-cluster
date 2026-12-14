// Run against mongos (localhost:27017). Inserts 1000 students only if the collection is empty.
const uni = db.getSiblingDB("UniversityDB");
if (uni.students.countDocuments() > 0) {
  print("students already has data, skipping seed (no duplicates).");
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
  print("Inserted " + docs.length + " students.");
}
sh.status();
uni.students.getShardDistribution();
