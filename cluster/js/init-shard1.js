// Run against localhost:27018. Safe to re-run.
try {
  rs.status();
  print("shard1RS already initiated, skipping rs.initiate()");
} catch (e) {
  printjson(rs.initiate({ _id: "shard1RS", members: [{ _id: 0, host: "localhost:27018" }] }));
  sleep(5000);
}
rs.status().members.forEach(m => print(m.name + "  " + m.stateStr));
