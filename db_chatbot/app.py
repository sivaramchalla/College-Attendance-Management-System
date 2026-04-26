from flask import Flask, render_template, request, jsonify
import os
import requests
import psycopg2
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)

# Database connection
conn = psycopg2.connect(os.getenv("DATABASE_URL"))
cursor = conn.cursor()

def ask_gemini(question):
    headers = {
        "Content-Type": "application/json"
    }
    schema_context = """
    Tables:
    - Admin(id, username)
    - User(id, name, username, email, password, role, createdAt, updatedAt)
    - Account(userId, type, provider, providerAccountId, refresh_token, access_token, expires_at, token_type, scope, id_token, session_state, createdAt, updatedAt)
    - Session(sessionToken, userId, expires, createdAt, updatedAt)
    - VerificationToken(identifier, token, expires)
    - Admission(id, studentName, contactNumber, bloodGroup, email, nationality, gender, image, birthCertificate, religion, dateOfBirth, presentAddress, fatherName, fatherPhone, fatherOccupation, motherName, motherPhone, motherOccupation, sscEquivalent, sscGroup, sscBoard, sscBoardRoll, sscGPA, sscPassingYear, sscInstituteName, hscEquivalent, hscGroup, hscBoard, hscBoardRoll, hscGPA, hscPassingYear, hscInstituteName, createdAt)
    - Student(id, username, name, surname, email, phone, address, img, bloodType, sex, createdAt, parentNId, parentName, classId, birthday)
    - Teacher(id, username, name, surname, email, phone, address, img, bloodType, sex, createdAt, joiningDate)
    - Parent(id, username, name, surname, email, phone, address, createdAt)
    - Class(id, name, fees, capacity, supervisorId)
    - Subject(id, name)
    - Lesson(id, name, day, startTime, endTime, subjectId, classId, teacherId)
    - ExamRoutine(id, title, startTime, classId, subjectId)
    - Assignment(id, title, description, startDate, dueDate)
    - Result(id, studentId, subjectId, marks, grade, createdAt, updatedAt)
    - Event(id, title, description, startTime, endTime, classId)
    - Announcement(id, title, description, startDate, endDate, img)
    - Attendance(id, classId, date, day, present, total)
    - Finance(id, type, amount, description, date, createdAt, updatedAt)
    - Payment(id, amount, status, createdAt, updatedAt, studentId)
    - OnlinePayment(id, transactionId, amount, status, createdAt, studentId)
    - ClassMaterial(id, title, pdfUrl, classId, uploadedAt)

    Relationships:
    - Account.userId -> User.id
    - Session.userId -> User.id
    - Student.classId -> Class.id
    - Student.admission[] -> Admission.id
    - Student.results -> Result.studentId
    - Student.payments -> Payment.studentId
    - Student.onlinePayment -> OnlinePayment.studentId
    - Teacher.subjects -> Subject.id
    - Teacher.lessons -> Lesson.teacherId
    - Teacher.classes -> Class.supervisorId
    - Teacher.assignments -> Assignment.id
    - Class.supervisorId -> Teacher.id
    - Class.lessons -> Lesson.classId
    - Class.students -> Student.classId
    - Class.examRoutines -> ExamRoutine.classId
    - Class.attendances -> Attendance.classId
    - Class.classMaterials -> ClassMaterial.classId
    - Subject.lessons -> Lesson.subjectId
    - Subject.results -> Result.subjectId
    - Subject.assignments -> Assignment.id
    - Subject.examRoutines -> ExamRoutine.subjectId
    - Lesson.subjectId -> Subject.id
    - Lesson.classId -> Class.id
    - Lesson.teacherId -> Teacher.id
    - ExamRoutine.classId -> Class.id
    - ExamRoutine.subjectId -> Subject.id
    - Result.studentId -> Student.username
    - Result.subjectId -> Subject.id
    - Event.classId -> Class.id
    - Payment.studentId -> Student.username
    - OnlinePayment.studentId -> Student.username
    - ClassMaterial.classId -> Class.id
    """

    prompt = f"""Here is the schema:\n{schema_context}\n
    Convert this to a PostgreSQL SQL query. Return ONLY the SQL, no comments or markdown:\n{question}"""


    body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ]
    }

    gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={os.getenv('GEMINI_API_KEY')}"

    response = requests.post(gemini_url, json=body, headers=headers)
    data = response.json()

    try:
        raw_sql = data["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError) as e:
        raise Exception(f"Gemini API call failed: {e}\nMessage: {data}")

    # Strip markdown if present
    cleaned_sql = raw_sql.strip().replace("```sql", "").replace("```", "").strip()
    
    return cleaned_sql


@app.route('/')
def index():
    return render_template('index.html')

@app.route('/query', methods=['POST'])
def query():
    user_input = request.json.get("message", "")
    try:
        sql = ask_gemini(user_input)

        print(f"SQL: {sql}")

        cursor.execute(sql)
        if cursor.description:
            rows = cursor.fetchall()
            columns = [desc[0] for desc in cursor.description]
            results = [dict(zip(columns, row)) for row in rows]
        else:
            conn.commit()
            results = {"status": "✅ Executed successfully"}

        return jsonify({"sql": sql, "result": results})

    except Exception as e:
        conn.rollback()
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5001, debug=True)
