'use client';

import { useState } from 'react';
import { takeAttendance, downloadAttendance } from '@/lib/api';

export default function FaceRecognitionPage() {
  const [cameraIp, setCameraIp] = useState('');
  const [duration, setDuration] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  // Sync attendance data to the database
  const syncWithDatabase = async (presentStudents: string[]) => {
    try {
      const response = await fetch('/api/attendance/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          classId: 1, // TODO: Replace with actual classId from UI or context
          presentStudents,
          duration,
          cameraId: cameraIp || 'default',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to sync with database');
      }

      return await response.json();
    } catch (error) {
      console.error('Error syncing attendance:', error);
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      const data = await takeAttendance(cameraIp, duration);
      setResults(data.attendance);
      await syncWithDatabase(data.attendance); // <-- Sync here
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Face Recognition Attendance</h1>

      <form onSubmit={handleSubmit} className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block mb-2">Camera IP/Index:</label>
            <input
              type="text"
              value={cameraIp}
              onChange={(e) => setCameraIp(e.target.value)}
              placeholder="0 for default camera"
              className="w-full p-2 border rounded"
            />
          </div>
          <div>
            <label className="block mb-2">Duration (minutes):</label>
            <input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full p-2 border rounded"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isProcessing}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:bg-gray-400"
        >
          {isProcessing ? 'Processing...' : 'Start Attendance'}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Attendance Results</h2>
          <ul className="bg-white rounded-lg shadow p-4">
            {results.map((student, index) => (
              <li key={index} className="py-2 border-b last:border-b-0">
                {student}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={downloadAttendance}
        className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
      >
        Download Attendance Records
      </button>
    </div>
  );
}
