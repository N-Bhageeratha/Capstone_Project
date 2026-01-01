import { useState } from 'react';
import { Upload, CheckCircle, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { api } from '../api/client';

interface UploadReferenceProps {
  onUploadSuccess: (referenceId: number, filename: string) => void;
}

export function UploadReference({ onUploadSuccess }: UploadReferenceProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
      setSuccess(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);

    try {
      const result = await api.uploadReference(selectedFile);
      setSuccess(true);
      setTimeout(() => {
        onUploadSuccess(result.reference_id, result.filename);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-100">
        <div className="flex items-center mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-xl mr-3 shadow-lg">
            <ImageIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Upload Reference Image
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Select a clear photo of the person to detect</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-200 cursor-pointer group">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              id="reference-upload"
            />
            <label htmlFor="reference-upload" className="cursor-pointer">
              <div className="bg-gradient-to-br from-blue-100 to-indigo-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                <Upload className="w-10 h-10 text-blue-600" />
              </div>
              <p className="text-gray-700 font-medium mb-1">Click to select image</p>
              <p className="text-sm text-gray-500">PNG, JPG, JPEG up to 10MB</p>
            </label>
          </div>
        </div>

        {previewUrl && (
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
            <div className="flex justify-center">
              <img
                src={previewUrl}
                alt="Preview"
                className="max-h-64 rounded-lg border-2 border-gray-200"
              />
            </div>
            <p className="text-sm text-gray-600 mt-2 text-center">{selectedFile?.name}</p>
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
            <p className="text-green-800 text-sm">Reference image uploaded successfully!</p>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={!selectedFile || uploading || success}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
        >
          {uploading ? 'Uploading...' : success ? '✓ Uploaded Successfully!' : 'Upload Reference Image'}
        </button>
      </div>
    </div>
  );
}
