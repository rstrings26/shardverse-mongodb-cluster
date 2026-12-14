# Test Table (results from the run on 2026-12-11, evidence in docs/screenshots)

| # | Test case | Expected result | Actual result | Pass/Fail |
|---|---|---|---|---|
| 1 | Create valid student (ID 1001); appears in table and database | 201; listed; findOne via mongos returns it | POST 201; list total=1; findOne via mongos returns the document | PASS |
| 2 | Create duplicate studentId 1001 | 409 'already exists' | HTTP 409 {'error': 'Student 1001 already exists.'} | PASS |
| 3 | Search name 'Student 4'; filter department CS | Only matching CS students | name=Student 4 & dept=CS -> 56 CS students matching; dept=SE -> all SE | PASS |
| 4 | Retrieve student by studentId | 200 with the student | HTTP 200 studentId=1001 | PASS |
| 5 | Update department -> SE, CGPA -> 3.90 | 200; persisted in API and database | PUT 200; re-read department=SE cgpa=3.9; DB confirms | PASS |
| 6a | Submit semester = 9 | 400 validation message | HTTP 400 ['semester must be an integer from 1 to 8.'] | PASS |
| 6b | Submit CGPA = 4.5 | 400 validation message | HTTP 400 ['cgpa must be a number from 0.00 to 4.00.'] | PASS |
| 6c | Submit malformed JSON | 400, no stack trace | HTTP 400 {'error': 'Malformed JSON in request body.'} | PASS |
| 7 | Delete student 1001 (confirmation dialog) | 200; student gone | DELETE 200; re-read 404; findOne via mongos = null | PASS |
| 8 | GET non-existent student 999999 | 404 | HTTP 404 {'error': 'Student 999999 not found.'} | PASS |
| 9a | Stop mongos, use the app | Graceful 503, API keeps running | health 503, list 503, create 503; message: Database is temporarily unavailable. Please try again shortly. | PASS |
| 9b | Restart mongos, use the app again | Works again, API not restarted | health 200, list 200 after mongos restart; API process not restarted | PASS |

## Cluster verification (screenshots in docs/screenshots)
- 02-config-rs-status, 03-shard1-status, 04-shard2-status
- 05-sh-status, 06-shard-distribution (520 / 480 documents)
- 07-processes-ports
