const API_BASE_URL = 'http://localhost:5000/api';

export interface ReferenceImage {
  id: number;
  filename: string;
  image_path: string;
  uploaded_at: string;
}

export interface Video {
  id: number;
  filename: string;
  video_path: string;
  reference_id: number;
  status: string;
  uploaded_at: string;
  processed_at?: string;
  reference_filename?: string;
}

export interface Detection {
  id: number;
  video_id: number;
  frame_number: number;
  timestamp_seconds: number;
  date_detected?: string;
  time_detected?: string;
  confidence: number;
  frame_path: string;
  bbox_x: number;
  bbox_y: number;
  bbox_w: number;
  bbox_h: number;
  video_filename?: string;
  video_path?: string;
}

export interface ProcessingStatus {
  status: 'queued' | 'processing' | 'completed' | 'error';
  progress: number;
  message: string;
  detections?: number;
}

export const api = {
  uploadReference: async (file: File): Promise<{ reference_id: number; filename: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_BASE_URL}/upload-reference`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  },

  uploadVideo: async (file: File, referenceId: number): Promise<{ video_id: number; filename: string }> => {
    const formData = new FormData();
    formData.append('video', file);
    formData.append('reference_id', referenceId.toString());

    const response = await fetch(`${API_BASE_URL}/upload-video`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  },

  getProcessingStatus: async (videoId: number): Promise<ProcessingStatus> => {
    const response = await fetch(`${API_BASE_URL}/processing-status/${videoId}`);

    if (!response.ok) {
      throw new Error('Failed to get status');
    }

    return response.json();
  },

  getDetections: async (videoId: number): Promise<Detection[]> => {
    const response = await fetch(`${API_BASE_URL}/detections/${videoId}`);

    if (!response.ok) {
      throw new Error('Failed to get detections');
    }

    return response.json();
  },

  getVideos: async (): Promise<Video[]> => {
    const response = await fetch(`${API_BASE_URL}/videos`);

    if (!response.ok) {
      throw new Error('Failed to get videos');
    }

    return response.json();
  },

  getReferences: async (): Promise<ReferenceImage[]> => {
    const response = await fetch(`${API_BASE_URL}/references`);

    if (!response.ok) {
      throw new Error('Failed to get references');
    }

    return response.json();
  },

  getStorageUrl: (path: string): string => {
    return `http://localhost:5000/storage/${path}`;
  },

  exportCSV: async (videoId: number): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/export/csv/${videoId}`);
    if (!response.ok) throw new Error('Export failed');
    return response.blob();
  },

  exportPDF: async (videoId: number): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/export/pdf/${videoId}`);
    if (!response.ok) throw new Error('Export failed');
    return response.blob();
  },

  exportClip: async (videoId: number, detectionId: number): Promise<Blob> => {
    const response = await fetch(`${API_BASE_URL}/export/clip/${videoId}/${detectionId}`);
    if (!response.ok) throw new Error('Clip export failed');
    return response.blob();
  },

  getStatistics: async (): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/statistics`);
    if (!response.ok) throw new Error('Failed to get statistics');
    return response.json();
  },

  getSettings: async (): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/settings`);
    if (!response.ok) throw new Error('Failed to get settings');
    return response.json();
  },

  updateSettings: async (settings: any): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (!response.ok) throw new Error('Failed to update settings');
    return response.json();
  },

  getMetrics: async (videoId: number): Promise<any> => {
    const response = await fetch(`${API_BASE_URL}/metrics/${videoId}`);
    if (!response.ok) throw new Error('Failed to get metrics');
    return response.json();
  },

  searchDetections: async (filters: {
    video_id?: number;
    min_confidence?: number;
    date_from?: string;
    date_to?: string;
  }): Promise<Detection[]> => {
    const params = new URLSearchParams();
    if (filters.video_id) params.append('video_id', filters.video_id.toString());
    if (filters.min_confidence) params.append('min_confidence', filters.min_confidence.toString());
    if (filters.date_from) params.append('date_from', filters.date_from);
    if (filters.date_to) params.append('date_to', filters.date_to);

    const response = await fetch(`${API_BASE_URL}/search?${params}`);
    if (!response.ok) throw new Error('Search failed');
    return response.json();
  },

  deleteVideo: async (videoId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Delete failed');
  },

  deleteReference: async (referenceId: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/references/${referenceId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Delete failed');
  },

  uploadVideoBatch: async (files: File[], referenceId: number): Promise<{ video_ids: number[]; count: number }> => {
    const formData = new FormData();
    files.forEach(file => formData.append('videos', file));
    formData.append('reference_id', referenceId.toString());

    const response = await fetch(`${API_BASE_URL}/upload-video-batch`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }

    return response.json();
  },
};
