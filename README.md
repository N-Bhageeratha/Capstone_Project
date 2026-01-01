# CCTV Face Detection System

A fully functional local web application for detecting and tracking people in CCTV footage. This system processes videos entirely on your local machine with no cloud dependencies.

## Features

- **100% Local Processing** - No data leaves your machine
- **Face Recognition** - Upload a reference photo and find matches in video footage
- **Timestamp Extraction** - Automatic detection of date/time from CCTV overlays using OCR
- **Video Navigation** - Click any detection to jump to that exact moment in the video
- **Confidence Scoring** - See match confidence percentage for each detection
- **Professional UI** - Clean, intuitive interface with real-time progress tracking

## Technology Stack

**Frontend:**
- React 18 with TypeScript
- Tailwind CSS for styling
- Vite for development and building

**Backend:**
- Python Flask REST API
- OpenCV for video processing
- face_recognition library (dlib) for face detection
- Tesseract OCR for timestamp extraction
- SQLite for local database

## Prerequisites

Before installation, ensure you have the following installed:

### System Requirements

1. **Python 3.8 or higher**
   - Download from: https://www.python.org/downloads/

2. **Node.js 18 or higher**
   - Download from: https://nodejs.org/

3. **Tesseract OCR**
   - **Windows:** Download installer from https://github.com/UB-Mannheim/tesseract/wiki
   - **macOS:** `brew install tesseract`
   - **Linux:** `sudo apt-get install tesseract-ocr`

4. **CMake** (required for dlib)
   - **Windows:** Download from https://cmake.org/download/
   - **macOS:** `brew install cmake`
   - **Linux:** `sudo apt-get install cmake`

5. **Visual Studio Build Tools** (Windows only)
   - Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/
   - Install "Desktop development with C++" workload

## Installation

### 1. Clone or Download the Project

```bash
cd cctv-face-detection
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

**Note:** Installing dlib and face_recognition can take several minutes as they compile from source.

**Troubleshooting:**
- If dlib installation fails, ensure CMake and build tools are properly installed
- On Windows, you may need to run the command prompt as Administrator
- On macOS, you might need: `brew install dlib`

### 4. Verify Tesseract Installation

```bash
tesseract --version
```

If this command fails, ensure Tesseract is in your system PATH.

**Windows:** Add Tesseract installation directory to PATH (typically `C:\Program Files\Tesseract-OCR`)

## Running the Application

You need to run both the backend and frontend servers.

### Step 1: Start the Backend Server

Open a terminal and run:

```bash
cd backend
python app.py
```

The backend will start on `http://localhost:5000`

You should see:
```
* Running on http://0.0.0.0:5000
```

### Step 2: Start the Frontend Development Server

Open a **new terminal** (keep the backend running) and run:

```bash
npm run dev
```

The frontend will start on `http://localhost:5173`

### Step 3: Open the Application

Open your browser and navigate to: `http://localhost:5173`

## How to Use

### 1. Upload Reference Image
- Click to upload a clear photo of the person you want to detect
- Ensure the face is clearly visible and well-lit
- Supported formats: PNG, JPG, JPEG, BMP

### 2. Upload CCTV Video
- Upload the CCTV footage you want to analyze
- Supported formats: MP4, AVI, MOV, MKV, FLV, WMV
- Processing will start automatically

### 3. Monitor Processing
- Watch real-time progress as the video is analyzed
- Processing time depends on video length and quality
- The system processes approximately 2 frames per second for efficiency

### 4. View Results
- See all detections in a table with timestamps
- Click any row to jump to that moment in the video
- View confidence scores for each match
- See extracted date and time information when available

## Project Structure

```
cctv-face-detection/
├── backend/
│   ├── app.py                 # Flask API server
│   ├── database.py            # SQLite database handler
│   ├── face_detector.py       # Face recognition logic
│   ├── video_processor.py     # Video processing and OCR
│   ├── requirements.txt       # Python dependencies
│   └── storage/               # Local file storage (auto-created)
│       ├── videos/            # Uploaded videos
│       ├── images/            # Reference images
│       ├── frames/            # Extracted frames with detections
│       ├── results/           # Processing results
│       └── database.db        # SQLite database
├── src/
│   ├── api/
│   │   └── client.ts          # Backend API client
│   ├── components/
│   │   ├── UploadReference.tsx    # Reference image upload
│   │   ├── UploadVideo.tsx        # Video upload
│   │   ├── ProcessingStatus.tsx   # Processing progress
│   │   └── Results.tsx            # Results display
│   └── App.tsx                # Main application
├── package.json               # Frontend dependencies
└── README.md                  # This file
```

## Performance Optimization

The system includes several optimizations:

- **Frame Skipping:** Processes 2 frames per second to balance speed and accuracy
- **Detection Interval:** Minimum 2-second gap between detections to avoid duplicates
- **Efficient Storage:** Only saves frames with positive matches
- **Progressive Processing:** Real-time progress updates during analysis

## Technical Details

### Face Recognition

- Uses HOG (Histogram of Oriented Gradients) for face detection
- Compares face encodings using Euclidean distance
- Default tolerance: 0.6 (lower = more strict)
- Confidence score: `1 - distance` (higher = better match)

### Timestamp Extraction

- OCR analyzes the top 15% of each frame
- Detects common date formats: `YYYY-MM-DD`, `DD/MM/YYYY`
- Detects time formats: `HH:MM:SS`, `HH:MM`
- Falls back to video metadata if OCR fails

### Database Schema

**reference_images** - Stores uploaded reference photos
**videos** - Tracks uploaded videos and processing status
**detections** - Records each face detection with timestamp and metadata

## Troubleshooting

### Backend won't start
- Ensure Python dependencies are installed: `pip install -r requirements.txt`
- Check that port 5000 is not in use
- Verify Tesseract is installed and in PATH

### Face not detected in reference image
- Use a clear, well-lit photo
- Ensure the face is clearly visible and not obscured
- Try a different photo with better quality

### No matches found in video
- Try adjusting the similarity tolerance in `backend/face_detector.py`
- Ensure video quality is sufficient
- The person may not actually appear in the footage

### Processing is slow
- This is normal for long videos
- Processing ~2 frames per second is expected
- Consider using shorter video clips for testing

### Video won't play in results
- Ensure your browser supports the video codec
- Try converting the video to MP4 format
- Check browser console for detailed errors

## Privacy and Security

- All processing happens locally on your machine
- No data is sent to external servers
- Videos and images are stored in `backend/storage/`
- Database contains only metadata, not actual images
- Delete the `storage` folder to remove all data

## Limitations

- Requires good quality video footage for accurate detection
- Performance depends on your CPU (no GPU acceleration)
- OCR accuracy depends on CCTV overlay clarity
- Memory usage scales with video length

## License

This project is for educational and academic purposes only.

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Ensure all prerequisites are properly installed
3. Verify both frontend and backend servers are running
4. Check browser and terminal console for error messages
