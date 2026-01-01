# Quick Start Guide

Follow these steps to get the CCTV Face Detection System running on your local machine.

## Prerequisites Checklist

Before starting, ensure you have installed:

- [ ] Python 3.8+ (`python --version`)
- [ ] Node.js 18+ (`node --version`)
- [ ] Tesseract OCR (`tesseract --version`)
- [ ] CMake (`cmake --version`)
- [ ] Visual Studio Build Tools (Windows only)

## Installation Steps

### 1. Install Dependencies

**Frontend:**
```bash
npm install
```

**Backend:**
```bash
cd backend
pip install -r requirements.txt
```

*Note: Backend installation may take 10-15 minutes due to dlib compilation.*

### 2. Start the Application

**Terminal 1 - Backend Server:**
```bash
cd backend
python app.py
```

Wait for: `* Running on http://0.0.0.0:5000`

**Terminal 2 - Frontend Server:**
```bash
npm run dev
```

Wait for: `Local: http://localhost:5173`

### 3. Open Browser

Navigate to: `http://localhost:5173`

## Quick Test

1. **Upload Reference Image**
   - Use a clear photo of a person's face
   - Wait for success message

2. **Upload Video**
   - Upload a short CCTV video clip (test with 30-60 seconds)
   - Processing will start automatically

3. **View Results**
   - Wait for processing to complete
   - Click any detection to jump to that timestamp

## Common Issues

### "No module named 'face_recognition'"
```bash
cd backend
pip install face_recognition
```

### "Tesseract is not installed"
- **Windows:** Add `C:\Program Files\Tesseract-OCR` to PATH
- **macOS:** `brew install tesseract`
- **Linux:** `sudo apt-get install tesseract-ocr`

### Port 5000 already in use
Kill the process using port 5000 or change the port in `backend/app.py`:
```python
app.run(debug=True, host='0.0.0.0', port=5001)
```
Also update the port in `src/api/client.ts`.

### Build errors on Windows
Install Visual Studio Build Tools with "Desktop development with C++" workload.

## Platform-Specific Commands

### Windows
```bash
cd backend
START_BACKEND.bat
```

### macOS/Linux
```bash
cd backend
chmod +x START_BACKEND.sh
./START_BACKEND.sh
```

## Need More Help?

See the full [README.md](README.md) for detailed documentation.
