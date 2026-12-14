# API Reference (base URL `http://localhost:3000/api`)

## GET /health
`200` `{ "status": "ok", "api": "running", "mongodb": "reachable" }`
`503` `{ "status": "degraded", "api": "running", "mongodb": "unreachable" }`

## GET /students
Query: `name` (partial, case-insensitive), `department`, `page` (default 1), `limit` (default 10, max 100)

`GET /students?name=Student 1&department=CS&page=1&limit=2`
```json
200
{
  "data": [
    { "studentId": 10, "name": "Student 10", "department": "CS", "semester": 3, "email": "student10@example.edu", "cgpa": 3.12 },
    { "studentId": 12, "name": "Student 12", "department": "CS", "semester": 5, "email": "student12@example.edu", "cgpa": 2.74 }
  ],
  "page": 1, "limit": 2, "total": 55, "totalPages": 28
}
```

## GET /students/:studentId
`200` `{ "studentId": 1, "name": "Student 1", "department": "SE", "semester": 2, "email": "student1@example.edu", "cgpa": 3.4 }`
`404` `{ "error": "Student 99999 not found." }`
`400` `{ "error": "studentId must be a positive integer." }`

## POST /students
Request:
```json
{ "studentId": 1001, "name": "Ali Khan", "department": "CS", "semester": 5, "email": "ali@example.edu", "cgpa": 3.45 }
```
`201` returns the created document.
`400` `{ "error": "Validation failed.", "details": ["semester must be an integer from 1 to 8."] }`
`409` `{ "error": "Student 1001 already exists." }`

## PUT /students/:studentId
Editable: `name, department, semester, email, cgpa` (send any subset).
Request: `{ "department": "SE", "cgpa": 3.9 }`
`200` returns the updated document · `400` validation · `404` not found

## DELETE /students/:studentId
`200` `{ "message": "Student 1001 deleted." }` · `404` `{ "error": "Student 1001 not found." }`

## Errors
`400` malformed JSON / validation · `404` not found · `409` duplicate · `503` MongoDB unreachable · `500` unexpected (generic message only)

## curl examples (PowerShell: use `curl.exe`)
```powershell
curl.exe http://localhost:3000/api/health
curl.exe "http://localhost:3000/api/students?limit=3"
curl.exe -X POST http://localhost:3000/api/students -H "Content-Type: application/json" -d "{\"studentId\":1001,\"name\":\"Ali Khan\",\"department\":\"CS\",\"semester\":5,\"email\":\"ali@example.edu\",\"cgpa\":3.45}"
curl.exe -X PUT http://localhost:3000/api/students/1001 -H "Content-Type: application/json" -d "{\"department\":\"SE\",\"cgpa\":3.9}"
curl.exe -X DELETE http://localhost:3000/api/students/1001
```
