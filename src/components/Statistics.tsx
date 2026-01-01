import { useState, useEffect } from 'react';
import { BarChart3, Users, Video, Search, TrendingUp, Clock } from 'lucide-react';
import { api } from '../api/client';

export function Statistics() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    try {
      const data = await api.getStatistics();
      setStats(data);
    } catch (err) {
      console.error('Failed to load statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-100">
        <p className="text-center text-gray-600">Loading statistics...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-gray-100">
        <p className="text-center text-gray-600">No statistics available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-gray-100">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-6 flex items-center">
          <BarChart3 className="w-6 h-6 mr-2 text-blue-600" />
          Statistics Dashboard
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
            <div className="flex items-center justify-between mb-2">
              <Video className="w-8 h-8 text-blue-600" />
              <span className="text-3xl font-bold text-blue-600">{stats.total_videos || 0}</span>
            </div>
            <p className="text-sm text-gray-600 font-medium">Total Videos</p>
            <p className="text-xs text-gray-500 mt-1">{stats.completed_videos || 0} completed</p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
            <div className="flex items-center justify-between mb-2">
              <Users className="w-8 h-8 text-green-600" />
              <span className="text-3xl font-bold text-green-600">{stats.total_references || 0}</span>
            </div>
            <p className="text-sm text-gray-600 font-medium">Reference Images</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <Search className="w-8 h-8 text-purple-600" />
              <span className="text-3xl font-bold text-purple-600">{stats.total_detections || 0}</span>
            </div>
            <p className="text-sm text-gray-600 font-medium">Total Detections</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-xl p-5 border border-orange-200">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="w-8 h-8 text-orange-600" />
              <span className="text-3xl font-bold text-orange-600">
                {stats.avg_confidence ? (stats.avg_confidence * 100).toFixed(1) : 0}%
              </span>
            </div>
            <p className="text-sm text-gray-600 font-medium">Avg Confidence</p>
          </div>
        </div>

        {stats.detections_by_date && stats.detections_by_date.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Detections by Date</h3>
            <div className="space-y-2">
              {stats.detections_by_date.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">{item.date_detected}</span>
                  <span className="text-sm font-bold text-blue-600">{item.count} detections</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

