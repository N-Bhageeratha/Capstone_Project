import cv2
import os
from pathlib import Path
from datetime import datetime, timedelta
import pytesseract
import re

class VideoProcessor:
    def __init__(self, database, face_detector, frames_dir, results_dir, frames_per_second=5, min_detection_interval=2.0):
        self.db = database
        self.face_detector = face_detector
        self.frames_dir = Path(frames_dir)
        self.results_dir = Path(results_dir)
        self.frames_per_second = frames_per_second
        self.min_detection_interval = min_detection_interval

    def extract_timestamp_from_frame(self, frame):
        try:
            height, width = frame.shape[:2]

            roi_height = int(height * 0.15)
            roi = frame[0:roi_height, :]

            gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)

            _, thresh = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)

            text = pytesseract.image_to_string(thresh, config='--psm 6')

            date_patterns = [
                r'\d{4}[-/]\d{2}[-/]\d{2}',
                r'\d{2}[-/]\d{2}[-/]\d{4}',
            ]

            time_patterns = [
                r'\d{2}:\d{2}:\d{2}',
                r'\d{2}:\d{2}',
            ]

            date_match = None
            time_match = None

            for pattern in date_patterns:
                match = re.search(pattern, text)
                if match:
                    date_match = match.group()
                    break

            for pattern in time_patterns:
                match = re.search(pattern, text)
                if match:
                    time_match = match.group()
                    break

            return date_match, time_match
        except Exception:
            return None, None

    def get_video_metadata(self, video_path):
        cap = cv2.VideoCapture(video_path)

        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0

        cap.release()

        return {
            'fps': fps,
            'frame_count': frame_count,
            'duration': duration
        }

    def process_video(self, video_path, reference_path, video_id, progress_callback=None):
        self.face_detector.load_reference_image(reference_path)

        cap = cv2.VideoCapture(video_path)

        metadata = self.get_video_metadata(video_path)
        fps = metadata['fps']
        frame_count = metadata['frame_count']

        video_filename = Path(video_path).stem
        video_frames_dir = self.frames_dir / str(video_id)
        video_frames_dir.mkdir(parents=True, exist_ok=True)

        detections = []
        frame_number = 0
        last_detection_time = -10

        # Process more frames - use settings or default to 5 fps for better detection
        process_every_n_frames = max(1, int(fps / self.frames_per_second))

        base_date = None
        base_time = None

        if progress_callback:
            progress_callback(0, 'Starting video processing')

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            if frame_number % process_every_n_frames == 0:
                timestamp_seconds = frame_number / fps

                if timestamp_seconds - last_detection_time >= self.min_detection_interval:
                    matches = self.face_detector.detect_faces_in_frame(frame)

                    if matches:
                        if base_date is None and frame_number < fps * 10:
                            date_str, time_str = self.extract_timestamp_from_frame(frame)
                            if date_str:
                                base_date = date_str
                            if time_str:
                                base_time = time_str

                        best_match = max(matches, key=lambda x: x['confidence'])

                        detected_date = base_date
                        detected_time = None

                        if base_time:
                            try:
                                time_parts = base_time.split(':')
                                base_seconds = int(time_parts[0]) * 3600 + int(time_parts[1]) * 60
                                if len(time_parts) > 2:
                                    base_seconds += int(time_parts[2])

                                total_seconds = base_seconds + int(timestamp_seconds)
                                hours = (total_seconds // 3600) % 24
                                minutes = (total_seconds % 3600) // 60
                                seconds = total_seconds % 60
                                detected_time = f"{hours:02d}:{minutes:02d}:{seconds:02d}"
                            except:
                                pass

                        frame_with_detection = self.face_detector.draw_detections(
                            frame.copy(), [best_match]
                        )

                        frame_filename = f"frame_{frame_number:08d}.jpg"
                        frame_path = video_frames_dir / frame_filename
                        cv2.imwrite(str(frame_path), frame_with_detection)

                        relative_frame_path = f"frames/{video_id}/{frame_filename}"

                        detection_id = self.db.add_detection(
                            video_id=video_id,
                            frame_number=frame_number,
                            timestamp_seconds=timestamp_seconds,
                            confidence=best_match['confidence'],
                            frame_path=relative_frame_path,
                            bbox=best_match['bbox'],
                            date_detected=detected_date,
                            time_detected=detected_time
                        )

                        detections.append({
                            'detection_id': detection_id,
                            'frame_number': frame_number,
                            'timestamp_seconds': timestamp_seconds,
                            'confidence': best_match['confidence'],
                            'date': detected_date,
                            'time': detected_time
                        })

                        last_detection_time = timestamp_seconds

                if progress_callback and frame_number % (process_every_n_frames * 10) == 0:
                    progress = int((frame_number / frame_count) * 100)
                    progress_callback(progress, f'Processing frame {frame_number}/{frame_count}')

            frame_number += 1

        cap.release()

        if progress_callback:
            progress_callback(100, 'Processing completed')

        return detections
