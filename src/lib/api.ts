const API_BASE_URL = 'http://localhost:5000'; // or your Flask server URL

export const takeAttendance = async (cameraIp: string, duration: number) => {
  try {
    const response = await fetch(`${API_BASE_URL}/attendance?camera_ip=${cameraIp}&duration=${duration}`);
    if (!response.ok) {
      throw new Error('Failed to take attendance');
    }
    return await response.json();
  } catch (error) {
    console.error('Error taking attendance:', error);
    throw error;
  }
};

export const downloadAttendance = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/download_attendance`);
    if (!response.ok) {
      throw new Error('Failed to download attendance');
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'attendance.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (error) {
    console.error('Error downloading attendance:', error);
    throw error;
  }
};