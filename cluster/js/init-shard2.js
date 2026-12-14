// Run against localhost:27022. Safe to re-run.
try {
  rs.status();
  print("shard2RS already initiated, skipping rs.initiate()");
} catch (e) {
  printjson(rs.initiate({ _id: "shard2RS", members: [{ _id: 0, host: "localhost:27022" }] }));
  sleep(5000);
}
rs.status().members.forEach(m => print(m.name + "  " + m.stateStr));
