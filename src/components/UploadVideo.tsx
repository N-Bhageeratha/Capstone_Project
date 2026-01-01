import { useState } from 'react';
import { Upload, CheckCircle, AlertCircle, Video as VideoIcon } from 'lucide-react';
import { api } from '../api/client';

interface UploadVideoProps {
  referenceId: number;
  referenceFilename: string;
  onUploadSuccess: (videoId: number) => void;
}

export function UploadVideo({ referenceId, referenceFilename, onUploadSuccess }: UploadVideoProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadMode, setUploadMode] = useState<'single' | 'batch'>('single');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      if (uploadMode === 'batch') {
        setSelectedFiles(Array.from(files));
      } else {
        setSelectedFile(files[0] || null);
      }
      setError(null);
      setSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (uploadMode === 'batch') {
      if (selectedFiles.length === 0) return;
      setUploading(true);
      setError(null);
      try {
        const result = await api.uploadVideoBatch(selectedFiles, referenceId);
        setSuccess(true);
        setTimeout(() => {
          onUploadSuccess(result.video_ids[0]); // Use first video ID
        }, 1000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Batch upload failed');
      } finally {
        setUploading(false);
      }
    } else {
      if (!selectedFile) return;
      setUploading(true);
      setError(null);
      try {
        const result = await api.uploadVideo(selectedFile, referenceId);
        setSuccess(true);
        setTimeout(() => {
          onUploadSuccess(result.video_id);
        }, 1000);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-100">
        <div className="flex items-center mb-8">
          <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl mr-3 shadow-lg">
            <VideoIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Upload CCTV Video
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Select video file to analyze</p>
          </div>
        </div>

        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl">
          <p className="text-sm text-blue-800 font-medium">
            <span className="font-semibold">Reference Image:</span> {referenceFilename}
          </p>
        </div>

        <div className="mb-6">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                setUploadMode('single');
                setSelectedFile(null);
                setSelectedFiles([]);
              }}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                uploadMode === 'single'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Single Video
            </button>
            <button
              onClick={() => {
                setUploadMode('batch');
                setSelectedFile(null);
                setSelectedFiles([]);
              }}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                uploadMode === 'batch'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Batch Upload
            </button>
          </div>
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-indigo-400 hover:bg-indigo-50/50 transition-all duration-200 cursor-pointer group">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileSelect}
              className="hidden"
              id="video-upload"
              multiple={uploadMode === 'batch'}
            />
            <label htmlFor="video-upload" className="cursor-pointer">
              <div className="bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Upload className="w-10 h-10 text-indigo-600" />
              </div>
              <p className="text-gray-700 font-medium mb-1">Click to select video</p>
              <p className="text-sm text-gray-500">MP4, AVI, MOV, MKV</p>
            </label>
          </div>
        </div>

        {uploadMode === 'single' && selectedFile && (
          <div className="mb-6 p-4 bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-xl">
            <p className="text-sm text-gray-700 font-medium">
              <span className="font-semibold">Selected:</span> {selectedFile.name}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
            </p>
          </div>
        )}
        {uploadMode === 'batch' && selectedFiles.length > 0 && (
          <div className="mb-6 p-4 bg-gradient-to-r from-gray-50 to-gray-100 border border-gray-200 rounded-xl">
            <p className="text-sm text-gray-700 font-medium mb-2">
              <span className="font-semibold">Selected {selectedFiles.length} video(s):</span>
            </p>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {selectedFiles.map((file, idx) => (
                <p key={idx} className="text-xs text-gray-600">
                  • {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center">
            <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
            <p className="text-green-800 text-sm">Video uploaded! Processing started...</p>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={(uploadMode === 'single' ? !selectedFile : selectedFiles.length === 0) || uploading || success}
          className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
        >
          {uploading ? 'Uploading...' : success ? '✓ Uploaded! Processing started...' : uploadMode === 'batch' ? `Upload ${selectedFiles.length} Videos` : 'Upload Video'}
        </button>
      </div>
    </div>
  );
}
