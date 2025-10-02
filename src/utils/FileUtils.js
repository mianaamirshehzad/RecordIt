import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export class FileUtils {
  static async formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  static formatDuration(milliseconds) {
    if (!milliseconds || milliseconds === 0) return '00:00';
    
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  static formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 168) { // 7 days
      return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
    }
  }

  static async shareFile(uri, filename) {
    try {
      if (Platform.OS === 'ios') {
        await Sharing.shareAsync(uri, {
          mimeType: 'audio/mpeg',
          dialogTitle: `Share ${filename}`,
        });
      } else {
        // Android sharing
        await Sharing.shareAsync(uri, {
          mimeType: 'audio/mpeg',
          dialogTitle: `Share ${filename}`,
        });
      }
      return true;
    } catch (error) {
      console.error('Failed to share file:', error);
      return false;
    }
  }

  static async copyToDownloads(uri, filename) {
    try {
      if (Platform.OS === 'android') {
        const downloadsDir = `${FileSystem.documentDirectory}Downloads/`;
        const dirInfo = await FileSystem.getInfoAsync(downloadsDir);
        
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(downloadsDir, { intermediates: true });
        }
        
        const destinationUri = `${downloadsDir}${filename}`;
        await FileSystem.copyAsync({
          from: uri,
          to: destinationUri
        });
        
        return destinationUri;
      }
      return uri;
    } catch (error) {
      console.error('Failed to copy to downloads:', error);
      return null;
    }
  }

  static generateFilename(contactName, phoneNumber, timestamp = null) {
    const ts = timestamp || new Date().toISOString().replace(/[:.]/g, '-');
    const displayName = contactName || phoneNumber;
    const sanitizedName = displayName.replace(/[^a-zA-Z0-9\s-_]/g, '');
    
    return `${sanitizedName}-${phoneNumber}-${ts}.mp3`;
  }

  static sanitizeContactName(name) {
    if (!name) return null;
    return name.replace(/[^a-zA-Z0-9\s-_]/g, '').trim();
  }

  static async getStorageInfo() {
    try {
      const documentDir = FileSystem.documentDirectory;
      const recordingsDir = `${documentDir}CallRecordings/`;
      
      const dirInfo = await FileSystem.getInfoAsync(recordingsDir);
      if (!dirInfo.exists) {
        return {
          totalFiles: 0,
          totalSize: 0,
          availableSpace: 0
        };
      }
      
      const files = await FileSystem.readDirectoryAsync(recordingsDir);
      let totalSize = 0;
      
      for (const file of files) {
        const fileInfo = await FileSystem.getInfoAsync(`${recordingsDir}${file}`);
        if (fileInfo.exists) {
          totalSize += fileInfo.size;
        }
      }
      
      return {
        totalFiles: files.length,
        totalSize,
        availableSpace: dirInfo.size - totalSize
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        totalFiles: 0,
        totalSize: 0,
        availableSpace: 0
      };
    }
  }
}

