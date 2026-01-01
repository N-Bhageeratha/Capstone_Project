import { Detection } from '../api/client';

interface TimelineProps {
  detections: Detection[];
  videoDuration: number;
  onSeek: (timestamp: number) => void;
}

export function Timeline({ detections, videoDuration, onSeek }: TimelineProps) {
  if (!detections.length || !videoDuration) return null;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-gray-100">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Detection Timeline</h3>
      <div className="relative">
        {/* Timeline bar */}
        <div className="relative h-8 bg-gray-200 rounded-full overflow-hidden">
          {detections.map((detection, idx) => {
            const position = (detection.timestamp_seconds / videoDuration) * 100;
            return (
              <div
                key={detection.id}
                className="absolute top-0 h-full bg-gradient-to-r from-blue-500 to-indigo-600 cursor-pointer hover:from-blue-600 hover:to-indigo-700 transition-all"
                style={{
                  left: `${position}%`,
                  width: '2px',
                }}
                title={`${formatTime(detection.timestamp_seconds)} - ${(detection.confidence * 100).toFixed(1)}%`}
                onClick={() => onSeek(detection.timestamp_seconds)}
              />
            );
          })}
        </div>

        {/* Time markers */}
        <div className="flex justify-between mt-2 text-xs text-gray-500">
          <span>0:00</span>
          <span>{formatTime(videoDuration / 2)}</span>
          <span>{formatTime(videoDuration)}</span>
        </div>

        {/* Detection points */}
        <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
          {detections.map((detection) => (
            <div
              key={detection.id}
              onClick={() => onSeek(detection.timestamp_seconds)}
              className="flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer transition border border-blue-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {formatTime(detection.timestamp_seconds)}
                  </p>
                  {detection.date_detected && (
                    <p className="text-xs text-gray-500">
                      {detection.date_detected} {detection.time_detected}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-blue-600">
                  {(detection.confidence * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

