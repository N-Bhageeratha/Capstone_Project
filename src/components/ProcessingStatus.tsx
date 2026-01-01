import { useState, useEffect } from 'react';
import { Loader2, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { api, ProcessingStatus as Status } from '../api/client';

interface ProcessingStatusProps {
  videoId: number;
  onComplete: () => void;
}

export function ProcessingStatus({ videoId, onComplete }: ProcessingStatusProps) {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const pollStatus = async () => {
      try {
        const result = await api.getProcessingStatus(videoId);
        setStatus(result);

        if (result.status === 'completed') {
          setTimeout(() => {
            onComplete();
          }, 2000);
        } else if (result.status === 'error') {
          setError(result.message);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to get status');
      }
    };

    pollStatus();
    const interval = setInterval(pollStatus, 2000);

    return () => clearInterval(interval);
  }, [videoId, onComplete]);

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <AlertCircle className="w-6 h-6 text-red-600 mr-2" />
            <h2 className="text-2xl font-semibold text-gray-800">Processing Error</h2>
          </div>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <span className="ml-3 text-gray-600">Loading status...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-100">
        <div className="flex items-center mb-8">
          <div className={`p-2.5 rounded-xl mr-3 shadow-lg ${
            status.status === 'completed'
              ? 'bg-gradient-to-br from-green-500 to-emerald-600'
              : status.status === 'error'
              ? 'bg-gradient-to-br from-red-500 to-rose-600'
              : 'bg-gradient-to-br from-blue-500 to-indigo-600'
          }`}>
            {status.status === 'completed' ? (
              <CheckCircle className="w-6 h-6 text-white" />
            ) : status.status === 'error' ? (
              <AlertCircle className="w-6 h-6 text-white" />
            ) : (
              <Clock className="w-6 h-6 text-white" />
            )}
          </div>
          <div>
            <h2 className={`text-2xl font-bold bg-clip-text text-transparent ${
              status.status === 'completed'
                ? 'bg-gradient-to-r from-green-600 to-emerald-600'
                : status.status === 'error'
                ? 'bg-gradient-to-r from-red-600 to-rose-600'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600'
            }`}>
              {status.status === 'completed'
                ? 'Processing Complete'
                : status.status === 'error'
                ? 'Processing Error'
                : 'Processing Video'}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Analyzing video frames for face matches</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm font-medium text-gray-700">{status.message}</span>
            <span className="text-sm font-bold text-gray-800 bg-gray-100 px-3 py-1 rounded-full">{status.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden shadow-inner">
            <div
              className={`h-4 rounded-full transition-all duration-500 ease-out shadow-lg ${
                status.status === 'completed'
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600'
                  : status.status === 'error'
                  ? 'bg-gradient-to-r from-red-500 to-rose-600'
                  : 'bg-gradient-to-r from-blue-500 to-indigo-600'
              }`}
              style={{ width: `${status.progress}%` }}
            />
          </div>
        </div>

        {status.status === 'processing' && (
          <div className="flex items-center justify-center text-gray-600">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            <span>Please wait while we analyze the video...</span>
          </div>
        )}

        {status.status === 'completed' && (
          <div className="text-center">
            <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl shadow-md">
              <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
              <span className="text-green-800 font-bold">
                Found {status.detections} match{status.detections !== 1 ? 'es' : ''}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
