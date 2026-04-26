import os
import pickle
import numpy as np
import face_recognition

DATASET_PATH = "students_dataset"
ENCODINGS_FILE = "face_encodings.pkl"

def train_faces():
    encodings = {}

    if not os.path.exists(DATASET_PATH):
        print(f"❌ Dataset path {DATASET_PATH} not found!")
        return

    for student in os.listdir(DATASET_PATH):
        student_folder = os.path.join(DATASET_PATH, student)
        if not os.path.isdir(student_folder):
            continue  # Skip non-folder files

        face_encodings = []
        for img_file in os.listdir(student_folder):
            img_path = os.path.join(student_folder, img_file)

            try:
                img = face_recognition.load_image_file(img_path)
                face_encoding = face_recognition.face_encodings(img)

                if face_encoding:
                    face_encodings.append(face_encoding[0])
            except Exception as e:
                print(f"⚠️ Skipping {img_file}: {e}")

        if face_encodings:
            # Store all encodings, not just the mean
            encodings[student] = face_encodings

    # Save trained face encodings
    with open(ENCODINGS_FILE, "wb") as f:
        pickle.dump(encodings, f)

    print("✅ Training complete. Encodings saved.")

if __name__ == "__main__":
    train_faces()
