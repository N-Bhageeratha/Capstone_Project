import face_recognition
import cv2
import numpy as np
from pathlib import Path

class FaceDetector:
    def __init__(self, tolerance=0.6):
        self.tolerance = tolerance
        self.reference_encoding = None

    def get_face_encoding(self, image_path):
        image = face_recognition.load_image_file(image_path)
        encodings = face_recognition.face_encodings(image)

        if len(encodings) == 0:
            return None

        return encodings[0]

    def load_reference_image(self, reference_path):
        self.reference_encoding = self.get_face_encoding(reference_path)
        if self.reference_encoding is None:
            raise ValueError("No face found in reference image")
        return True

    def detect_faces_in_frame(self, frame, model='hog'):
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

        # Use 'hog' for speed, 'cnn' for accuracy (slower but more accurate)
        face_locations = face_recognition.face_locations(rgb_frame, model=model)

        if len(face_locations) == 0:
            return []

        face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)

        matches = []
        for (top, right, bottom, left), encoding in zip(face_locations, face_encodings):
            if self.reference_encoding is not None:
                distance = face_recognition.face_distance([self.reference_encoding], encoding)[0]

                if distance < self.tolerance:
                    confidence = 1 - distance
                    matches.append({
                        'bbox': (left, top, right - left, bottom - top),
                        'confidence': float(confidence),
                        'location': (top, right, bottom, left)
                    })

        return matches

    def draw_detections(self, frame, detections):
        for detection in detections:
            left, top, width, height = detection['bbox']
            confidence = detection['confidence']

            cv2.rectangle(frame, (left, top), (left + width, top + height), (0, 255, 0), 2)

            label = f"Match: {confidence*100:.1f}%"
            cv2.putText(frame, label, (left, top - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

        return frame
