# System Architecture

This document explains the technical architecture of the CCTV Face Detection System.

## Overview

The system uses a client-server architecture with a React frontend and Python Flask backend. All processing happens locally with no external dependencies.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              React Frontend (Port 5173)               │  │
│  │  - Upload UI                                          │  │
│  │  - Progress Tracking                                  │  │
│  │  - Results Display                                    │  │
│  │  - Video Player                                       │  │
│  └───────────────────┬───────────────────────────────────┘  │
└────────────────────────┼─────────────────────────────────────┘
                         │ HTTP/REST API
                         ▼
┌─────────────────────────────────────────────────────────────┐
│           Python Flask Backend (Port 5000)                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                  API Layer                          │   │
│  │  - File Upload Endpoints                            │   │
│  │  - Status Polling                                   │   │
│  │  - Results Retrieval                                │   │
│  └─────────────────────┬───────────────────────────────┘   │
│                        │                                    │
│  ┌─────────────────────┴───────────────────────────────┐   │
│  │              Processing Pipeline                    │   │
│  │                                                      │   │
│  │  ┌──────────────────────────────────────────────┐   │   │
│  │  │      Video Processor                         │   │   │
│  │  │  - Frame Extraction                          │   │   │
│  │  │  - OCR Timestamp Detection                   │   │   │
│  │  │  - Frame Skipping Optimization               │   │   │
│  │  └─────────────────┬────────────────────────────┘   │   │
│  │                    │                                 │   │
│  │  ┌─────────────────┴────────────────────────────┐   │   │
│  │  │      Face Detector                           │   │   │
│  │  │  - Face Encoding (dlib)                      │   │   │
│  │  │  - Face Comparison                           │   │   │
│  │  │  - Confidence Scoring                        │   │   │
│  │  └──────────────────────────────────────────────┘   │   │
│  │                                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│                        │                                    │
│  ┌─────────────────────┴───────────────────────────────┐   │
│  │              Data Layer                             │   │
│  │                                                      │   │
│  │  ┌────────────────┐      ┌──────────────────────┐   │   │
│  │  │ SQLite Database│      │  Local File Storage  │   │   │
│  │  │  - References  │      │  - Videos            │   │   │
│  │  │  - Videos      │      │  - Images            │   │   │
│  │  │  - Detections  │      │  - Frames            │   │   │
│  │  └────────────────┘      └──────────────────────┘   │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend (React + TypeScript)

**Technology:**
- React 18 with hooks
- TypeScript for type safety
- Tailwind CSS for styling
- Lucide React for icons

**Key Components:**

1. **UploadReference.tsx**
   - Handles reference image upload
   - Image preview functionality
   - Validates face detection before proceeding

2. **UploadVideo.tsx**
   - CCTV video file upload
   - Links video to reference image
   - Initiates processing

3. **ProcessingStatus.tsx**
   - Real-time progress polling (2-second intervals)
   - Progress bar visualization
   - Status messages

4. **Results.tsx**
   - Table view of all detections
   - Video player with timestamp navigation
   - Click-to-seek functionality
   - Confidence score display

**API Client (client.ts):**
- Centralized HTTP communication
- Type-safe API calls
- Error handling

### Backend (Python Flask)

**Technology:**
- Flask web framework
- Flask-CORS for cross-origin requests
- Threading for async processing
- SQLite for data persistence

**Core Modules:**

#### 1. app.py - API Server
Routes:
- `POST /api/upload-reference` - Upload reference image
- `POST /api/upload-video` - Upload video and start processing
- `GET /api/processing-status/<id>` - Poll processing progress
- `GET /api/detections/<id>` - Retrieve results
- `GET /api/videos` - List all videos
- `GET /api/references` - List all references
- `GET /storage/<path>` - Serve stored files

#### 2. database.py - Data Persistence
Database Schema:
```sql
reference_images (id, filename, image_path, uploaded_at)
videos (id, filename, video_path, reference_id, status, uploaded_at, processed_at)
detections (id, video_id, frame_number, timestamp_seconds, date_detected,
           time_detected, confidence, frame_path, bbox_x, bbox_y, bbox_w, bbox_h)
```

#### 3. face_detector.py - Face Recognition
Algorithm:
- HOG (Histogram of Oriented Gradients) for face detection
- 128-dimensional face encoding using dlib
- Euclidean distance for comparison
- Configurable tolerance threshold (default: 0.6)

Process:
1. Load reference image
2. Extract face encoding
3. For each video frame:
   - Detect all faces
   - Encode detected faces
   - Compare with reference
   - Calculate confidence score

#### 4. video_processor.py - Video Analysis
Features:
- Frame extraction using OpenCV
- OCR timestamp detection (Tesseract)
- Optimized frame processing (skip frames for speed)
- Detection deduplication (2-second minimum interval)
- Frame annotation (bounding boxes, labels)

Process Flow:
1. Open video file with OpenCV
2. Extract metadata (FPS, duration, frame count)
3. Process frames (default: 2 per second)
4. For frames with timestamps:
   - Extract top 15% of frame
   - Apply OCR to detect date/time
   - Parse and store timestamps
5. Detect faces in each processed frame
6. Save frames with positive matches
7. Store detection metadata

## Data Flow

### 1. Reference Image Upload
```
User → Frontend → POST /api/upload-reference → Backend
                                                 ↓
                                         Face Detector (validate)
                                                 ↓
                                         Save to storage/images/
                                                 ↓
                                         Insert into database
                                                 ↓
Frontend ← JSON Response (reference_id) ← Backend
```

### 2. Video Processing
```
User → Frontend → POST /api/upload-video → Backend
                                             ↓
                                    Save to storage/videos/
                                             ↓
                                    Insert into database
                                             ↓
                                    Start background thread
                                             ↓
                                    ┌────────────────────┐
                                    │ Processing Thread  │
                                    │                    │
                                    │ Video Processor    │
                                    │   ↓                │
                                    │ Frame Extraction   │
                                    │   ↓                │
                                    │ OCR (Tesseract)    │
                                    │   ↓                │
                                    │ Face Detection     │
                                    │   ↓                │
                                    │ Face Comparison    │
                                    │   ↓                │
                                    │ Save Matches       │
                                    │   ↓                │
                                    │ Update Status      │
                                    └────────────────────┘
```

### 3. Results Retrieval
```
Frontend → GET /api/processing-status/<id> → Backend
                                               ↓
                                          Check status dict
                                               ↓
Frontend ← JSON (status, progress, message) ← Backend

[When completed]

Frontend → GET /api/detections/<id> → Backend
                                        ↓
                                   Query database
                                        ↓
Frontend ← JSON (detections array) ← Backend
```

## Storage Structure

```
backend/storage/
├── database.db              # SQLite database
├── videos/                  # Uploaded CCTV videos
│   └── video_001.mp4
├── images/                  # Reference images
│   └── person_001.jpg
├── frames/                  # Extracted frames with detections
│   └── 1/                   # Organized by video_id
│       ├── frame_00000123.jpg
│       └── frame_00000456.jpg
└── results/                 # Reserved for future use
```

## Performance Optimizations

### Frame Skipping
- Process 2 frames per second (configurable)
- Reduces processing time by ~50% with minimal accuracy loss
- Calculated as: `process_every_n_frames = max(1, int(fps / 2))`

### Detection Interval
- Minimum 2-second gap between saved detections
- Prevents duplicate detections of the same appearance
- Reduces storage and database size

### Memory Management
- Frames are processed one at a time
- Only frames with positive matches are saved
- VideoCapture released after processing

### Database Indexing
- Primary keys on all tables
- Foreign key constraints for data integrity
- Row factory for efficient dict conversion

## Security Considerations

### Local-Only Processing
- No external API calls
- No cloud storage
- All data stays on local machine

### File Upload Safety
- Filename sanitization using `secure_filename()`
- File type validation
- Maximum file size limits (configurable)

### Privacy
- No telemetry or analytics
- No user tracking
- Data under user's control

## Scalability Limitations

### Current Constraints
- Single-threaded video processing
- CPU-only processing (no GPU acceleration)
- Memory usage scales with video length
- SQLite may struggle with large datasets

### Potential Improvements
- Multi-threading for parallel video processing
- GPU acceleration using CUDA
- PostgreSQL for better concurrency
- Redis for caching and job queues
- Background worker processes (Celery)

## Technology Choices

### Why Flask?
- Lightweight and simple
- Easy integration with Python CV libraries
- Good for local applications
- Minimal overhead

### Why face_recognition (dlib)?
- Industry-standard accuracy
- Well-maintained library
- No external API dependencies
- Works offline

### Why SQLite?
- Zero configuration
- Single file database
- Perfect for local applications
- No server required

### Why React?
- Component-based architecture
- Large ecosystem
- TypeScript support
- Developer experience

## Future Enhancements

Possible improvements:
- Multiple reference images per person
- Batch video processing
- Export results to CSV/PDF
- Timeline visualization
- Confidence threshold adjustment UI
- Real-time camera feed support
- Multi-person tracking
- Face clustering (group unknown faces)
- Mobile-responsive design
- Docker containerization
