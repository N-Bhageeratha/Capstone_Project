import { useState, useEffect, useRef } from 'react';
import { Play, Calendar, Clock, TrendingUp, ArrowLeft, Download, FileText, Video as VideoIcon, Activity } from 'lucide-react';
import { api, Detection } from '../api/client';
import { Timeline } from './Timeline';

interface ResultsProps {
  videoId: number;
  onBack: () => void;
}

export function Results({ videoId, onBack }: ResultsProps) {
  const [detections, setDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDetection, setSelectedDetection] = useState<Detection | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [metrics, setMetrics] = useState<any>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    loadDetections();
    loadMetrics();
  }, [videoId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setVideoReady(true);
    };

    const handleError = (e: Event) => {
      console.error('Video error:', e);
      setVideoReady(false);
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('error', handleError);

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
    };
  }, [detections]);

  const loadDetections = async () => {
    try {
      const data = await api.getDetections(videoId);
      setDetections(data);
      // Calculate video duration from detections
      if (data.length > 0) {
        const maxTimestamp = Math.max(...data.map(d => d.timestamp_seconds));
        setVideoDuration(maxTimestamp + 10); // Add buffer
      }
    } catch (err) {
      console.error('Failed to load detections:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMetrics = async () => {
    try {
      const data = await api.getMetrics(videoId);
      setMetrics(data);
      if (data?.video_duration) {
        setVideoDuration(data.video_duration);
      }
    } catch (err) {
      // Metrics might not be available, that's okay
    }
  };

  const handleTimelineSeek = (timestamp: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = timestamp;
      const detection = detections.find(d => Math.abs(d.timestamp_seconds - timestamp) < 1);
      if (detection) {
        setSelectedDetection(detection);
      }
    }
  };

  const handleDetectionClick = async (detection: Detection) => {
    setSelectedDetection(detection);
    setSeeking(true);
    if (videoRef.current) {
      const video = videoRef.current;
      
      // Wait for video metadata to load if not already loaded
      if (!videoReady || video.readyState < 2) {
        // If video hasn't loaded metadata yet, wait for it
        await new Promise<void>((resolve) => {
          if (video.readyState >= 2) {
            resolve();
            return;
          }
          
          const onLoadedMetadata = () => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            setVideoReady(true);
            resolve();
          };
          
          const onCanPlay = () => {
            video.removeEventListener('canplay', onCanPlay);
            setVideoReady(true);
            resolve();
          };
          
          video.addEventListener('loadedmetadata', onLoadedMetadata);
          video.addEventListener('canplay', onCanPlay);
          
          // Trigger load if not already loading
          if (video.readyState === 0) {
            video.load();
          }
        });
      }
      
      // Set the timestamp and wait for seek to complete
      const seekToTime = (): Promise<void> => {
        return new Promise<void>((resolve) => {
          // If already at the target time (within 0.1 seconds), resolve immediately
          if (Math.abs(video.currentTime - detection.timestamp_seconds) < 0.1) {
            resolve();
            return;
          }
          
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          
          video.addEventListener('seeked', onSeeked);
          video.currentTime = detection.timestamp_seconds;
          
          // Timeout fallback in case seeked event doesn't fire
          setTimeout(() => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          }, 1000);
        });
      };
      
      // Seek to the timestamp
      await seekToTime();
      
      // Pause the video at the detection point (don't auto-play)
      // User can click play manually when ready
      video.pause();
      setSeeking(false);
    } else {
      setSeeking(false);
    }
  };

  const formatTimestamp = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleExportCSV = async () => {
    try {
      const blob = await api.exportCSV(videoId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `detections_${videoId}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export CSV');
    }
  };

  const handleExportPDF = async () => {
    try {
      const blob = await api.exportPDF(videoId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `detections_${videoId}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export PDF');
    }
  };

  const handleExportClip = async (detection: Detection) => {
    try {
      const blob = await api.exportClip(detection.video_id, detection.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `clip_${detection.video_id}_${detection.id}.mp4`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Clip export failed:', err);
      alert('Failed to export clip');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 text-center">
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (detections.length === 0) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">No Matches Found</h2>
          <p className="text-gray-600 mb-4">
            The person was not detected in this video. Try uploading a different reference image or video.
          </p>
          <button
            onClick={onBack}
            className="flex items-center text-blue-600 hover:text-blue-700 font-medium"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Upload
          </button>
        </div>
      </div>
    );
  }

  // Extract relative path from storage directory
  const getVideoStoragePath = (fullPath: string | undefined): string | null => {
    if (!fullPath) return null;
    // video_path is stored as full path like: E:\...\backend\storage\videos\filename.mp4
    // We need: videos/filename.mp4
    const pathParts = fullPath.replace(/\\/g, '/').split('/');
    const storageIndex = pathParts.indexOf('storage');
    if (storageIndex >= 0 && storageIndex < pathParts.length - 1) {
      // Get everything after 'storage'
      return pathParts.slice(storageIndex + 1).join('/');
    }
    // Fallback: try to extract just the filename and assume it's in videos/
    const filename = pathParts[pathParts.length - 1];
    return filename ? `videos/${filename}` : null;
  };

  const videoPath = getVideoStoragePath(detections[0]?.video_path);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <button
          onClick={onBack}
          className="flex items-center text-blue-600 hover:text-blue-700 font-medium"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Upload
        </button>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-600">
            Found <span className="font-semibold text-gray-800">{detections.length}</span> match
            {detections.length !== 1 ? 'es' : ''}
          </div>
          {detections.length > 0 && (
            <div className="flex gap-2">
              <button
                onClick={handleExportCSV}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium"
              >
                <Download className="w-4 h-4 mr-2" />
                CSV
              </button>
              <button
                onClick={handleExportPDF}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium"
              >
                <FileText className="w-4 h-4 mr-2" />
                PDF
              </button>
            </div>
          )}
        </div>
      </div>

      {videoPath && (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-gray-100">
          <h3 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-4">Video Playback</h3>
          <video
            ref={videoRef}
            controls
            className="w-full rounded-lg bg-black"
            src={api.getStorageUrl(videoPath)}
            preload="metadata"
          >
            Your browser does not support video playback.
          </video>
          {selectedDetection && (
            <div className="mt-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl">
              <p className="text-sm font-semibold text-blue-800">
                {seeking ? (
                  <>⏳ Seeking to {formatTimestamp(selectedDetection.timestamp_seconds)}...</>
                ) : (
                  <>⏸️ Paused at detection: {formatTimestamp(selectedDetection.timestamp_seconds)} - Click play to view</>
                )}
              </p>
            </div>
          )}
        </div>
      )}

      {detections.length > 0 && videoDuration > 0 && (
        <Timeline
          detections={detections}
          videoDuration={videoDuration}
          onSeek={handleTimelineSeek}
        />
      )}

      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Detection Results</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Frame
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Confidence
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {detections.map((detection) => (
                <tr
                  key={detection.id}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => handleDetectionClick(detection)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <img
                        src={api.getStorageUrl(detection.frame_path)}
                        alt="Detection"
                        className="h-16 w-24 object-cover rounded border border-gray-200"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                      {detection.date_detected || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-gray-900">
                      <Clock className="w-4 h-4 mr-2 text-gray-400" />
                      {detection.time_detected || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatTimestamp(detection.timestamp_seconds)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <TrendingUp className="w-4 h-4 mr-2 text-green-600" />
                      <span className="text-sm font-medium text-gray-900">
                        {(detection.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDetectionClick(detection);
                        }}
                        className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 font-semibold text-xs"
                      >
                        <Play className="w-3 h-3 mr-1" />
                        Play
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExportClip(detection);
                        }}
                        className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 font-semibold text-xs"
                        title="Export 10-second clip"
                      >
                        <VideoIcon className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
