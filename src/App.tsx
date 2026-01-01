import { useState } from 'react';
import { Search, Eye, BarChart3, Settings, Database, Home } from 'lucide-react';
import { UploadReference } from './components/UploadReference';
import { UploadVideo } from './components/UploadVideo';
import { ProcessingStatus } from './components/ProcessingStatus';
import { Results } from './components/Results';
import { Statistics } from './components/Statistics';
import { Settings as SettingsPanel } from './components/Settings';
import { DatabaseManagement } from './components/DatabaseManagement';

type Step = 'reference' | 'video' | 'processing' | 'results' | 'statistics' | 'settings' | 'database';

function App() {
  const [step, setStep] = useState<Step>('reference');
  const [referenceId, setReferenceId] = useState<number | null>(null);
  const [referenceFilename, setReferenceFilename] = useState<string>('');
  const [videoId, setVideoId] = useState<number | null>(null);

  const handleReferenceUpload = (id: number, filename: string) => {
    setReferenceId(id);
    setReferenceFilename(filename);
    setStep('video');
  };

  const handleVideoUpload = (id: number) => {
    setVideoId(id);
    setStep('processing');
  };

  const handleProcessingComplete = () => {
    setStep('results');
  };

  const handleReset = () => {
    setStep('reference');
    setReferenceId(null);
    setReferenceFilename('');
    setVideoId(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <header className="bg-white/80 backdrop-blur-md shadow-lg border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl blur opacity-75"></div>
                <div className="relative bg-gradient-to-br from-blue-600 to-indigo-700 p-2.5 rounded-xl shadow-lg">
                  <Eye className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  WatchTower
                </h1>
                <p className="text-xs text-gray-500 font-medium">AI-Powered Person Detection</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {step !== 'reference' && step !== 'statistics' && step !== 'settings' && step !== 'database' && (
                <button
                  onClick={handleReset}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                >
                  <Search className="w-4 h-4 inline mr-2" />
                  New Search
                </button>
              )}
              {(step === 'statistics' || step === 'settings' || step === 'database') && (
                <button
                  onClick={() => setStep('reference')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                >
                  <Home className="w-4 h-4 inline mr-2" />
                  Home
                </button>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setStep('statistics')}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                    step === 'statistics'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 inline mr-2" />
                  Stats
                </button>
                <button
                  onClick={() => setStep('settings')}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                    step === 'settings'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <Settings className="w-4 h-4 inline mr-2" />
                  Settings
                </button>
                <button
                  onClick={() => setStep('database')}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                    step === 'database'
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  <Database className="w-4 h-4 inline mr-2" />
                  Database
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-10">
          <div className="flex items-center justify-center space-x-2 sm:space-x-4">
            <StepIndicator number={1} label="Reference" active={step === 'reference'} completed={step !== 'reference'} />
            <div className="w-8 sm:w-16 h-1 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full" />
            <StepIndicator number={2} label="Video" active={step === 'video'} completed={step === 'processing' || step === 'results'} />
            <div className="w-8 sm:w-16 h-1 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full" />
            <StepIndicator number={3} label="Processing" active={step === 'processing'} completed={step === 'results'} />
            <div className="w-8 sm:w-16 h-1 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full" />
            <StepIndicator number={4} label="Results" active={step === 'results'} completed={false} />
          </div>
        </div>

        {step === 'reference' && <UploadReference onUploadSuccess={handleReferenceUpload} />}
        {step === 'video' && referenceId && (
          <UploadVideo
            referenceId={referenceId}
            referenceFilename={referenceFilename}
            onUploadSuccess={handleVideoUpload}
          />
        )}
        {step === 'processing' && videoId && (
          <ProcessingStatus videoId={videoId} onComplete={handleProcessingComplete} />
        )}
        {step === 'results' && videoId && <Results videoId={videoId} onBack={handleReset} />}
        {step === 'statistics' && <Statistics />}
        {step === 'settings' && <SettingsPanel />}
        {step === 'database' && <DatabaseManagement />}
      </main>

      <footer className="bg-white/60 backdrop-blur-sm border-t border-gray-200/50 mt-16">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600 font-medium">
            🔒 All processing is done locally. No data is sent to external servers.
          </p>
        </div>
      </footer>
    </div>
  );
}

interface StepIndicatorProps {
  number: number;
  label: string;
  active: boolean;
  completed: boolean;
}

function StepIndicator({ number, label, active, completed }: StepIndicatorProps) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm border-2 transition-all duration-300 shadow-lg ${
          completed
            ? 'bg-gradient-to-br from-green-500 to-emerald-600 border-green-500 text-white scale-110'
            : active
            ? 'bg-gradient-to-br from-blue-500 to-indigo-600 border-blue-500 text-white scale-110 shadow-blue-200'
            : 'bg-white border-gray-300 text-gray-400 shadow-sm'
        }`}
      >
        {completed ? '✓' : number}
      </div>
      <span
        className={`mt-3 text-xs font-semibold transition-colors ${
          active 
            ? 'text-blue-600' 
            : completed 
            ? 'text-green-600' 
            : 'text-gray-500'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

export default App;
