// Run against mongos (localhost:27017). Safe to re-run.
const existing = db.getSiblingDB("config").shards.find().toArray().map(s => s._id);
if (!existing.includes("shard1RS")) printjson(sh.addShard("shard1RS/localhost:27018"));
if (!existing.includes("shard2RS")) printjson(sh.addShard("shard2RS/localhost:27022"));

printjson(sh.enableSharding("UniversityDB"));
const uni = db.getSiblingDB("UniversityDB");
uni.students.createIndex({ studentId: "hashed" });

const already = db.getSiblingDB("config").collections.findOne({ _id: "UniversityDB.students" });
if (already) {
  print("UniversityDB.students is already sharded.");
} else {
  printjson(sh.shardCollection("UniversityDB.students", { studentId: "hashed" }));
}
sh.status();
