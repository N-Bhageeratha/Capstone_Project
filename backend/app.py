from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_cors import CORS
import os
import json
from pathlib import Path
from werkzeug.utils import secure_filename
import threading
import time
import cv2
from datetime import datetime
from database import Database
from video_processor import VideoProcessor
from face_detector import FaceDetector
from export_utils import generate_csv_report, generate_pdf_report
import io

app = Flask(__name__)
CORS(app)

BASE_DIR = Path(__file__).parent
STORAGE_DIR = BASE_DIR / 'storage'
VIDEOS_DIR = STORAGE_DIR / 'videos'
IMAGES_DIR = STORAGE_DIR / 'images'
FRAMES_DIR = STORAGE_DIR / 'frames'
RESULTS_DIR = STORAGE_DIR / 'results'

for directory in [VIDEOS_DIR, IMAGES_DIR, FRAMES_DIR, RESULTS_DIR]:
    directory.mkdir(parents=True, exist_ok=True)

# Initialize settings before using them
app_settings = {
    'confidence_threshold': 0.5,  # Lowered from 0.6 for better detection
    'frames_per_second': 5,  # Increased from 2 to process more frames
    'min_detection_interval': 1.0  # Reduced from 2.0 to catch more detections
}

db = Database(str(STORAGE_DIR / 'database.db'))
face_detector = FaceDetector(tolerance=1 - app_settings['confidence_threshold'])
video_processor = VideoProcessor(
    db, 
    face_detector, 
    str(FRAMES_DIR), 
    str(RESULTS_DIR),
    frames_per_second=app_settings['frames_per_second'],
    min_detection_interval=app_settings['min_detection_interval']
)

processing_status = {}
processing_metrics = {}  # Store processing metrics (time, fps, etc.)

ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'flv', 'wmv'}
ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'bmp'}

def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

@app.route('/api/upload-reference', methods=['POST'])
def upload_reference():
    if 'image' not in request.files:
        return jsonify({'error': 'No image file provided'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename, ALLOWED_IMAGE_EXTENSIONS):
        return jsonify({'error': 'Invalid file type'}), 400

    filename = secure_filename(file.filename)
    filepath = IMAGES_DIR / filename
    file.save(str(filepath))

    try:
        encoding = face_detector.get_face_encoding(str(filepath))
        if encoding is None:
            os.remove(str(filepath))
            return jsonify({'error': 'No face detected in reference image'}), 400

        reference_id = db.add_reference_image(filename, str(filepath))

        return jsonify({
            'success': True,
            'reference_id': reference_id,
            'filename': filename
        })
    except Exception as e:
        if os.path.exists(str(filepath)):
            os.remove(str(filepath))
        return jsonify({'error': str(e)}), 500

@app.route('/api/upload-video', methods=['POST'])
def upload_video():
    if 'video' not in request.files:
        return jsonify({'error': 'No video file provided'}), 400

    if 'reference_id' not in request.form:
        return jsonify({'error': 'No reference ID provided'}), 400

    file = request.files['video']
    reference_id = int(request.form['reference_id'])

    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename, ALLOWED_VIDEO_EXTENSIONS):
        return jsonify({'error': 'Invalid file type'}), 400

    filename = secure_filename(file.filename)
    filepath = VIDEOS_DIR / filename
    file.save(str(filepath))

    video_id = db.add_video(filename, str(filepath), reference_id)

    processing_status[video_id] = {
        'status': 'queued',
        'progress': 0,
        'message': 'Video queued for processing'
    }

    thread = threading.Thread(
        target=process_video_async,
        args=(video_id, str(filepath), reference_id)
    )
    thread.start()

    return jsonify({
        'success': True,
        'video_id': video_id,
        'filename': filename
    })

def process_video_async(video_id, video_path, reference_id):
    start_time = time.time()
    try:
        processing_status[video_id] = {
            'status': 'processing',
            'progress': 0,
            'message': 'Starting video processing'
        }

        reference = db.get_reference_image(reference_id)
        if not reference:
            processing_status[video_id] = {
                'status': 'error',
                'progress': 0,
                'message': 'Reference image not found'
            }
            return

        # Get video metadata for metrics
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = frame_count / fps if fps > 0 else 0
        cap.release()

        def progress_callback(progress, message):
            processing_status[video_id] = {
                'status': 'processing',
                'progress': progress,
                'message': message
            }

        # Update video processor settings dynamically
        video_processor.frames_per_second = app_settings['frames_per_second']
        video_processor.min_detection_interval = app_settings['min_detection_interval']
        
        detections = video_processor.process_video(
            video_path,
            reference['image_path'],
            video_id,
            progress_callback
        )

        processing_time = time.time() - start_time

        processing_status[video_id] = {
            'status': 'completed',
            'progress': 100,
            'message': f'Processing completed. Found {len(detections)} matches',
            'detections': len(detections)
        }

        # Store metrics
        processing_metrics[video_id] = {
            'processing_time': processing_time,
            'video_fps': fps,
            'total_frames': frame_count,
            'video_duration': duration,
            'detections_found': len(detections),
            'frames_processed': int(frame_count / max(1, int(fps / app_settings['frames_per_second'])))
        }

        db.update_video_status(video_id, 'completed')

    except Exception as e:
        processing_status[video_id] = {
            'status': 'error',
            'progress': 0,
            'message': str(e)
        }
        db.update_video_status(video_id, 'error')

@app.route('/api/processing-status/<int:video_id>', methods=['GET'])
def get_processing_status(video_id):
    if video_id not in processing_status:
        return jsonify({'error': 'Video not found'}), 404

    return jsonify(processing_status[video_id])

@app.route('/api/detections/<int:video_id>', methods=['GET'])
def get_detections(video_id):
    detections = db.get_detections(video_id)
    return jsonify(detections)

@app.route('/api/videos', methods=['GET'])
def get_videos():
    videos = db.get_all_videos()
    return jsonify(videos)

@app.route('/api/references', methods=['GET'])
def get_references():
    references = db.get_all_references()
    return jsonify(references)

@app.route('/storage/<path:filepath>', methods=['GET'])
def serve_storage(filepath):
    return send_from_directory(str(STORAGE_DIR), filepath)

# Export endpoints
@app.route('/api/export/csv/<int:video_id>', methods=['GET'])
def export_csv(video_id):
    detections = db.get_detections(video_id)
    video = db.get_video_by_id(video_id)
    if not video:
        return jsonify({'error': 'Video not found'}), 404
    
    csv_content = generate_csv_report(detections, video)
    return send_file(
        io.BytesIO(csv_content.encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name=f'detections_{video_id}_{datetime.now().strftime("%Y%m%d")}.csv'
    )

@app.route('/api/export/pdf/<int:video_id>', methods=['GET'])
def export_pdf(video_id):
    detections = db.get_detections(video_id)
    video = db.get_video_by_id(video_id)
    if not video:
        return jsonify({'error': 'Video not found'}), 404
    
    pdf_content = generate_pdf_report(detections, video, str(STORAGE_DIR))
    return send_file(
        io.BytesIO(pdf_content),
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'detections_{video_id}_{datetime.now().strftime("%Y%m%d")}.pdf'
    )

# Statistics endpoint
@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    stats = db.get_statistics()
    return jsonify(stats)

# Settings endpoints
@app.route('/api/settings', methods=['GET'])
def get_settings():
    return jsonify(app_settings)

@app.route('/api/settings', methods=['POST'])
def update_settings():
    global app_settings, video_processor, face_detector
    data = request.json
    if 'confidence_threshold' in data:
        app_settings['confidence_threshold'] = float(data['confidence_threshold'])
        face_detector.tolerance = 1 - app_settings['confidence_threshold']
    if 'frames_per_second' in data:
        app_settings['frames_per_second'] = float(data['frames_per_second'])
        video_processor.frames_per_second = app_settings['frames_per_second']
    if 'min_detection_interval' in data:
        app_settings['min_detection_interval'] = float(data['min_detection_interval'])
        video_processor.min_detection_interval = app_settings['min_detection_interval']
    return jsonify(app_settings)

# Performance metrics endpoint
@app.route('/api/metrics/<int:video_id>', methods=['GET'])
def get_metrics(video_id):
    if video_id in processing_metrics:
        return jsonify(processing_metrics[video_id])
    return jsonify({'error': 'Metrics not available'}), 404

# Search endpoint
@app.route('/api/search', methods=['GET'])
def search_detections():
    video_id = request.args.get('video_id', type=int)
    min_confidence = request.args.get('min_confidence', type=float)
    date_from = request.args.get('date_from')
    date_to = request.args.get('date_to')
    
    results = db.search_detections(
        video_id=video_id,
        min_confidence=min_confidence,
        date_from=date_from,
        date_to=date_to
    )
    return jsonify(results)

# Delete endpoints
@app.route('/api/videos/<int:video_id>', methods=['DELETE'])
def delete_video(video_id):
    db.delete_video(video_id)
    if video_id in processing_status:
        del processing_status[video_id]
    if video_id in processing_metrics:
        del processing_metrics[video_id]
    return jsonify({'success': True})

@app.route('/api/references/<int:reference_id>', methods=['DELETE'])
def delete_reference(reference_id):
    db.delete_reference(reference_id)
    return jsonify({'success': True})

# Batch upload endpoint
@app.route('/api/upload-video-batch', methods=['POST'])
def upload_video_batch():
    if 'videos' not in request.files:
        return jsonify({'error': 'No video files provided'}), 400
    
    if 'reference_id' not in request.form:
        return jsonify({'error': 'No reference ID provided'}), 400
    
    reference_id = int(request.form['reference_id'])
    files = request.files.getlist('videos')
    
    video_ids = []
    for file in files:
        if file.filename == '':
            continue
        
        if not allowed_file(file.filename, ALLOWED_VIDEO_EXTENSIONS):
            continue
        
        filename = secure_filename(file.filename)
        filepath = VIDEOS_DIR / filename
        file.save(str(filepath))
        
        video_id = db.add_video(filename, str(filepath), reference_id)
        video_ids.append(video_id)
        
        processing_status[video_id] = {
            'status': 'queued',
            'progress': 0,
            'message': 'Video queued for processing'
        }
        
        thread = threading.Thread(
            target=process_video_async,
            args=(video_id, str(filepath), reference_id)
        )
        thread.start()
    
    return jsonify({
        'success': True,
        'video_ids': video_ids,
        'count': len(video_ids)
    })

# Video clip export endpoint
@app.route('/api/export/clip/<int:video_id>/<int:detection_id>', methods=['GET'])
def export_clip(video_id, detection_id):
    detection = None
    detections = db.get_detections(video_id)
    for d in detections:
        if d['id'] == detection_id:
            detection = d
            break
    
    if not detection:
        return jsonify({'error': 'Detection not found'}), 404
    
    video = db.get_video_by_id(video_id)
    if not video:
        return jsonify({'error': 'Video not found'}), 404
    
    # Extract clip (10 seconds around detection)
    clip_duration = 10
    start_time = max(0, detection['timestamp_seconds'] - clip_duration / 2)
    end_time = detection['timestamp_seconds'] + clip_duration / 2
    
    cap = cv2.VideoCapture(video['video_path'])
    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    clip_path = RESULTS_DIR / f"clip_{video_id}_{detection_id}.mp4"
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(str(clip_path), fourcc, fps, (width, height))
    
    cap.set(cv2.CAP_PROP_POS_MSEC, start_time * 1000)
    end_frame = int(end_time * fps)
    current_frame = int(start_time * fps)
    
    while current_frame < end_frame:
        ret, frame = cap.read()
        if not ret:
            break
        out.write(frame)
        current_frame += 1
    
    cap.release()
    out.release()
    
    return send_file(
        str(clip_path),
        mimetype='video/mp4',
        as_attachment=True,
        download_name=f"clip_{video_id}_{detection_id}.mp4"
    )

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000, threaded=True)
