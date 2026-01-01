# Testing Guide

This guide helps you test the CCTV Face Detection System to ensure everything is working correctly.

## Pre-Testing Checklist

Before running tests, verify:

- [ ] Backend server is running on `http://localhost:5000`
- [ ] Frontend server is running on `http://localhost:5173`
- [ ] Browser console shows no errors
- [ ] Backend terminal shows "Running on http://0.0.0.0:5000"

## Test 1: Backend Health Check

### Steps:
1. Open a new terminal
2. Run:
   ```bash
   curl http://localhost:5000/api/health
   ```

### Expected Result:
```json
{"status":"ok"}
```

### Troubleshooting:
- If connection refused: Backend is not running
- If timeout: Check firewall settings

## Test 2: Reference Image Upload

### Steps:
1. Open `http://localhost:5173` in browser
2. Prepare a clear photo of a person's face
3. Click the upload area
4. Select your reference image
5. Click "Upload Reference Image"

### Expected Results:
- ✓ Image preview appears
- ✓ Green success message: "Reference image uploaded successfully!"
- ✓ Automatically advances to Video Upload step
- ✓ Reference filename displayed at top

### Common Issues:

**"No face detected in reference image"**
- Use a clearer photo
- Ensure face is not obscured
- Try a different photo with better lighting

**Upload fails with network error**
- Check backend is running
- Verify CORS is working (check browser console)
- Ensure port 5000 is not blocked

## Test 3: Video Upload

### Steps:
1. After successful reference upload
2. Select a CCTV video file
3. Click "Upload Video"

### Expected Results:
- ✓ Video filename and size displayed
- ✓ Green success message appears
- ✓ Automatically advances to Processing step
- ✓ Progress bar starts showing activity

### Test Videos:
For testing, use short videos (30-60 seconds) to verify functionality before processing longer footage.

## Test 4: Video Processing

### Steps:
1. Wait for processing to complete
2. Monitor progress bar and messages

### Expected Results:
- ✓ Progress increases from 0% to 100%
- ✓ Status messages update regularly
- ✓ "Processing frame X/Y" messages appear
- ✓ Completion message shows number of matches
- ✓ Automatically advances to Results step

### Performance Expectations:
- Processing speed: ~2 frames per second
- 30-second video: ~1 minute processing time
- 5-minute video: ~10 minutes processing time

### Monitoring:
Check backend terminal for:
```
Processing frame 123/456
Found face match at 12.5 seconds
Confidence: 0.87
```

## Test 5: Results Display

### Steps:
1. After processing completes
2. View results table
3. Click on different detections

### Expected Results:
- ✓ Table shows all detections
- ✓ Each row has: frame preview, date, time, timestamp, confidence
- ✓ Video player loads correctly
- ✓ Clicking a row jumps video to that timestamp
- ✓ Video plays from detection point

### Validation:
Check that:
- Frame images load properly
- Bounding boxes visible around detected faces
- Confidence scores are between 0% and 100%
- Timestamps are in HH:MM:SS format
- Video playback controls work

## Test 6: Multiple References

### Steps:
1. Click "New Analysis"
2. Upload a different reference image
3. Upload the same video
4. Compare results

### Expected Results:
- ✓ Different person detected
- ✓ Previous data still accessible
- ✓ No conflicts between analyses

## Test 7: Edge Cases

### Test 7.1: No Match Found

Upload a reference image of someone NOT in the video.

**Expected:**
- Processing completes successfully
- "No Matches Found" message
- Option to upload new video/reference

### Test 7.2: Multiple Faces in Frame

Use video with multiple people where only one matches.

**Expected:**
- Only matching face is detected
- Non-matching faces ignored
- Correct person highlighted

### Test 7.3: Poor Quality Video

Test with low-resolution or dark video.

**Expected:**
- System attempts processing
- May find fewer matches
- Lower confidence scores
- No crashes or errors

### Test 7.4: Large Video File

Test with a 100MB+ video file.

**Expected:**
- Upload completes (may take time)
- Processing progresses steadily
- Memory usage stable
- System remains responsive

## Test 8: Database Integrity

### Steps:
1. Process multiple videos
2. Check database:
   ```bash
   cd backend
   sqlite3 storage/database.db
   ```
3. Run queries:
   ```sql
   SELECT COUNT(*) FROM reference_images;
   SELECT COUNT(*) FROM videos;
   SELECT COUNT(*) FROM detections;
   ```

### Expected Results:
- Counts match uploaded items
- No NULL values where not expected
- Foreign keys properly linked

## Test 9: File Storage

### Steps:
1. Navigate to `backend/storage/`
2. Check directories:
   ```bash
   ls -R storage/
   ```

### Expected Structure:
```
storage/
├── database.db
├── videos/
│   └── [uploaded_videos]
├── images/
│   └── [reference_images]
└── frames/
    └── [video_id]/
        └── [detection_frames]
```

### Validation:
- All uploaded files present
- Frame images have bounding boxes
- No corrupted files
- Reasonable file sizes

## Test 10: Error Handling

### Test 10.1: Invalid File Types

Try uploading:
- Text file as image
- Image as video
- Corrupted files

**Expected:** Clear error messages, no crashes

### Test 10.2: Backend Crash Recovery

1. Stop backend during processing
2. Restart backend
3. Check system state

**Expected:**
- Database remains intact
- Partial uploads cleaned up
- Can start new analysis

### Test 10.3: Network Interruption

1. Start upload
2. Disconnect network
3. Reconnect

**Expected:**
- Error message displayed
- User can retry
- No data corruption

## Performance Benchmarks

Expected processing times (approximate):

| Video Length | Frames | Processing Time |
|-------------|--------|-----------------|
| 30 seconds  | ~900   | 1-2 minutes     |
| 1 minute    | ~1800  | 2-3 minutes     |
| 5 minutes   | ~9000  | 10-15 minutes   |
| 30 minutes  | ~54000 | 60-90 minutes   |

*Times vary based on CPU, video resolution, and detection frequency*

## Browser Compatibility Testing

Test on:
- [ ] Chrome/Chromium
- [ ] Firefox
- [ ] Safari (macOS)
- [ ] Edge

All should work, but Chrome recommended for best performance.

## Memory Usage Monitoring

### Monitor Backend:
```bash
ps aux | grep python
```

Expected: 200-500 MB during processing

### Monitor Frontend:
Open Chrome DevTools → Performance → Memory

Expected: 50-150 MB

## API Testing with curl

### Upload Reference:
```bash
curl -X POST http://localhost:5000/api/upload-reference \
  -F "image=@/path/to/photo.jpg"
```

### Check Videos:
```bash
curl http://localhost:5000/api/videos
```

### Check Detections:
```bash
curl http://localhost:5000/api/detections/1
```

## Automated Testing (Future)

To add automated tests:

**Frontend:**
```bash
npm install --save-dev @testing-library/react vitest
```

**Backend:**
```bash
pip install pytest pytest-flask
```

## Reporting Issues

When reporting bugs, include:
1. Operating system and version
2. Python version
3. Node.js version
4. Browser and version
5. Error messages (frontend console + backend terminal)
6. Steps to reproduce
7. Screenshot/video if applicable

## Test Results Template

Use this template to document your test results:

```
Date: ___________
System: ___________
Python: ___________
Node.js: ___________

Test 1 - Backend Health: [ ] Pass [ ] Fail
Test 2 - Reference Upload: [ ] Pass [ ] Fail
Test 3 - Video Upload: [ ] Pass [ ] Fail
Test 4 - Processing: [ ] Pass [ ] Fail
Test 5 - Results Display: [ ] Pass [ ] Fail
Test 6 - Multiple References: [ ] Pass [ ] Fail
Test 7 - Edge Cases: [ ] Pass [ ] Fail
Test 8 - Database: [ ] Pass [ ] Fail
Test 9 - File Storage: [ ] Pass [ ] Fail
Test 10 - Error Handling: [ ] Pass [ ] Fail

Notes:
___________________________________
___________________________________
___________________________________
```

## Success Criteria

The system is working correctly if:
- ✓ All 10 tests pass
- ✓ No console errors
- ✓ Processing completes without crashes
- ✓ Results are accurate and display correctly
- ✓ Video playback and navigation work
- ✓ Can run multiple analyses consecutively
- ✓ Memory usage stays reasonable
- ✓ Database grows but doesn't corrupt

## Next Steps

After successful testing:
1. Try with real CCTV footage
2. Test with different reference images
3. Experiment with longer videos
4. Monitor system performance
5. Optimize settings if needed
