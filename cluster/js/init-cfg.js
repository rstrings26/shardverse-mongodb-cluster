// Run against localhost:27019. Safe to re-run: skips if already initiated.
try {
  rs.status();
  print("cfgRS already initiated, skipping rs.initiate()");
} catch (e) {
  printjson(rs.initiate({
    _id: "cfgRS",
    configsvr: true,
    members: [
      { _id: 0, host: "localhost:27019" },
      { _id: 1, host: "localhost:27020" },
      { _id: 2, host: "localhost:27021" }
    ]
  }));
  sleep(8000); // wait for election
}
const s = rs.status();
s.members.forEach(m => print(m.name + "  " + m.stateStr));
