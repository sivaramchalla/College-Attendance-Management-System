from flask import Flask, request, jsonify, send_file
import cv2
import numpy as np
import face_recognition
import pickle
import os
from ultralytics import YOLO
import time
from datetime import datetime
import pandas as pd
from werkzeug.utils import secure_filename
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
# Configuration
MODEL_PATH = "yolov8n-face.pt"
ENCODINGS_FILE = "face_encodings.pkl"
ATTENDANCE_FILE = "attendance_records.xlsx"
MIN_FACE_SIZE = 2500  # Reduced minimum face size for long-distance detection (was 10000)

# Initialize models
try:
    model = YOLO(MODEL_PATH)
except Exception as e:
    print(f"❌ Error loading YOLO model: {e}")
    exit(1)

# Load known encodings
if os.path.exists(ENCODINGS_FILE):
    try:
        with open(ENCODINGS_FILE, "rb") as f:
            known_encodings = pickle.load(f)
    except (pickle.UnpicklingError, EOFError):
        known_encodings = {}
        print("⚠️ Warning: face_encodings.pkl is corrupted! Starting fresh.")
else:
    known_encodings = {}
    print("⚠️ Warning: face_encodings.pkl not found! No pre-trained data available.")

# Attendance tracking
attendance_records = {}
last_detection_time = {}

def ensure_attendance_file():
    """Ensure attendance file exists with proper columns"""
    if not os.path.exists(ATTENDANCE_FILE):
        df = pd.DataFrame(columns=["Name", "Date", "Time"])
        df.to_excel(ATTENDANCE_FILE, index=False)
        print(f"✅ Created new attendance file: {ATTENDANCE_FILE}")

def recognize_faces(camera_source, duration=30):
    ensure_attendance_file()  # Ensure file exists before starting
    
    cap = cv2.VideoCapture(camera_source)
    if not cap.isOpened():
        print(f"❌ Error: Could not open camera source {camera_source}")
        return []

    # Improved camera settings for distance
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1920)  # Higher resolution
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 1080)
    cap.set(cv2.CAP_PROP_AUTOFOCUS, 1)  # Enable autofocus
    cap.set(cv2.CAP_PROP_ZOOM, 0)  # Reset zoom

    students_present = set()
    start_time = time.time()
    end_time = start_time + duration * 60

    while time.time() < end_time:
        ret, frame = cap.read()
        if not ret:
            print("⚠️ Warning: Unable to read frame.")
            continue

        # Enhance image for better detection at distance
        enhanced_frame = cv2.detailEnhance(frame, sigma_s=10, sigma_r=0.15)
        rgb_frame = cv2.cvtColor(enhanced_frame, cv2.COLOR_BGR2RGB)
        
        # Scale down for faster processing (while maintaining quality)
        small_frame = cv2.resize(rgb_frame, (0, 0), fx=0.75, fy=0.75)
        
        results = model(small_frame)

        for result in results:
            boxes = result.boxes.xyxy.cpu().numpy()

            for box in boxes:
                x1, y1, x2, y2 = map(int, box)
                # Scale coordinates back up
                x1, y1, x2, y2 = int(x1/0.75), int(y1/0.75), int(x2/0.75), int(y2/0.75)
                face_area = (x2 - x1) * (y2 - y1)
                
                if face_area < MIN_FACE_SIZE:
                    continue
                
                face_image = frame[y1:y2, x1:x2]
                face_location = [(y1, x2, y2, x1)]
                face_encodings = face_recognition.face_encodings(rgb_frame, face_location)

                if not face_encodings:
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                    cv2.putText(frame, "UNKNOWN", (x1, y1 - 10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                    continue

                face_encoding = face_encodings[0]
                min_distance = 1.0
                best_match = None

                for student_name, encodings_list in known_encodings.items():
                    distances = face_recognition.face_distance(encodings_list, face_encoding)
                    best_distance = np.min(distances)

                    if best_distance < min_distance:
                        min_distance = best_distance
                        best_match = student_name

                # Relaxed threshold for distance (was 0.4)
                if min_distance < 0.5:  
                    students_present.add(best_match)
                    last_detection_time[best_match] = time.time()
                    
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                    cv2.putText(frame, best_match, (x1, y1 - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
                else:
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                    cv2.putText(frame, "UNKNOWN", (x1, y1 - 10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)

        cv2.imshow("Classroom Attendance", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()
    
    save_attendance(list(students_present))
    return list(students_present)

def save_attendance(students):
    """Save attendance records to Excel file"""
    ensure_attendance_file()  # Double-check file exists
    
    now = datetime.now()
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")
    
    new_records = [{"Name": name, "Date": date_str, "Time": time_str} for name in students]
    
    try:
        df = pd.read_excel(ATTENDANCE_FILE)
    except:
        df = pd.DataFrame(columns=["Name", "Date", "Time"])
    
    df = pd.concat([df, pd.DataFrame(new_records)], ignore_index=True)
    df.to_excel(ATTENDANCE_FILE, index=False)
    print(f"✅ Attendance saved for {len(students)} students")

@app.route("/")
def home():
    return jsonify({"message": "Face Recognition API is running!"})

@app.route("/attendance", methods=["GET"])
def get_attendance():
    camera_ip = request.args.get("camera_ip", "").strip()
    duration = int(request.args.get("duration", 1))
    camera_source = int(camera_ip) if camera_ip.isdigit() else camera_ip if camera_ip else 0

    students_present = recognize_faces(camera_source, duration)
    return jsonify({
        "attendance": students_present,
        "status": "success",
        "duration_minutes": duration,
        "timestamp": datetime.now().isoformat()
    })

@app.route("/download_attendance", methods=["GET"])
def download_attendance():
    ensure_attendance_file()  # Create if doesn't exist
    return send_file(
        ATTENDANCE_FILE,
        as_attachment=True,
        download_name=f"attendance_{datetime.now().strftime('%Y%m%d')}.xlsx"
    )

if __name__ == "__main__":
    ensure_attendance_file()  # Initialize at startup
    app.run(host="0.0.0.0", port=5000, debug=True)