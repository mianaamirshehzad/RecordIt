import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Permissions from 'expo-permissions';
import { Platform } from 'react-native';

class RecordingService {
  constructor() {
    this.recording = null;
    this.isRecording = false;
    this.isInitialized = false;
    this.recordingUri = null;
    this.recordingOptions = {
      android: {
        extension: '.mp3',
        outputFormat: Audio.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_MPEG_4,
        audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_AAC,
        sampleRate: 44100,
        numberOfChannels: 2,
        bitRate: 128000,
      },
      ios: {
        extension: '.mp3',
        audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
        sampleRate: 44100,
        numberOfChannels: 2,
        bitRate: 128000,
        linearPCMBitDepth: 16,
        linearPCMIsBigEndian: false,
        linearPCMIsFloat: false,
      },
    };
  }

  async initialize() {
    try {
      // Request audio recording permissions
      const { status } = await Permissions.askAsync(Permissions.AUDIO_RECORDING);
      if (status !== 'granted') {
        throw new Error('Audio recording permission not granted');
      }

      // Set audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Create recordings directory
      await this.createRecordingsDirectory();

      this.isInitialized = true;
      console.log('RecordingService initialized');
    } catch (error) {
      console.error('Failed to initialize RecordingService:', error);
      throw error;
    }
  }

  async createRecordingsDirectory() {
    const recordingsDir = `${FileSystem.documentDirectory}CallRecordings/`;
    const dirInfo = await FileSystem.getInfoAsync(recordingsDir);
    
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(recordingsDir, { intermediates: true });
      console.log('Created CallRecordings directory');
    }
  }

  async startRecording(phoneNumber, contactName = null) {
    if (!this.isInitialized) {
      throw new Error('RecordingService not initialized');
    }

    if (this.isRecording) {
      console.warn('Recording already in progress');
      return null;
    }

    try {
      // Generate filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const displayName = contactName || phoneNumber;
      const filename = `${displayName}-${phoneNumber}-${timestamp}.mp3`;
      
      // Set recording URI
      this.recordingUri = `${FileSystem.documentDirectory}CallRecordings/${filename}`;

      // Create recording instance
      this.recording = new Audio.Recording();
      
      // Configure recording options
      const recordingOptions = {
        ...this.recordingOptions[Platform.OS],
        uri: this.recordingUri,
      };

      // Prepare and start recording
      await this.recording.prepareToRecordAsync(recordingOptions);
      await this.recording.startAsync();

      this.isRecording = true;
      console.log(`Started recording: ${filename}`);

      return {
        uri: this.recordingUri,
        filename,
        phoneNumber,
        contactName,
        startTime: new Date()
      };
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }

  async stopRecording() {
    if (!this.isRecording || !this.recording) {
      console.warn('No recording in progress');
      return null;
    }

    try {
      await this.recording.stopAndUnloadAsync();
      this.isRecording = false;
      
      const recordingInfo = {
        uri: this.recordingUri,
        duration: await this.recording.getDurationAsync(),
        endTime: new Date()
      };

      this.recording = null;
      this.recordingUri = null;

      console.log('Recording stopped successfully');
      return recordingInfo;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      this.isRecording = false;
      this.recording = null;
      this.recordingUri = null;
      throw error;
    }
  }

  async pauseRecording() {
    if (!this.isRecording || !this.recording) {
      console.warn('No recording in progress');
      return false;
    }

    try {
      await this.recording.pauseAsync();
      console.log('Recording paused');
      return true;
    } catch (error) {
      console.error('Failed to pause recording:', error);
      return false;
    }
  }

  async resumeRecording() {
    if (!this.isRecording || !this.recording) {
      console.warn('No recording in progress');
      return false;
    }

    try {
      await this.recording.startAsync();
      console.log('Recording resumed');
      return true;
    } catch (error) {
      console.error('Failed to resume recording:', error);
      return false;
    }
  }

  async getAllRecordings() {
    try {
      const recordingsDir = `${FileSystem.documentDirectory}CallRecordings/`;
      const files = await FileSystem.readDirectoryAsync(recordingsDir);
      
      const recordings = [];
      
      for (const file of files) {
        if (file.endsWith('.mp3')) {
          const fileUri = `${recordingsDir}${file}`;
          const fileInfo = await FileSystem.getInfoAsync(fileUri);
          
          // Parse filename to extract metadata
          const metadata = this.parseFilename(file);
          
          recordings.push({
            uri: fileUri,
            filename: file,
            ...metadata,
            size: fileInfo.size,
            modificationTime: fileInfo.modificationTime
          });
        }
      }
      
      // Sort by modification time (newest first)
      recordings.sort((a, b) => b.modificationTime - a.modificationTime);
      
      return recordings;
    } catch (error) {
      console.error('Failed to get recordings:', error);
      return [];
    }
  }

  parseFilename(filename) {
    // Expected format: ContactName-PhoneNumber-Timestamp.mp3
    const parts = filename.replace('.mp3', '').split('-');
    
    if (parts.length >= 3) {
      const timestamp = parts.slice(-1)[0];
      const phoneNumber = parts.slice(-2, -1)[0];
      const contactName = parts.slice(0, -2).join('-');
      
      return {
        contactName: contactName || 'Unknown',
        phoneNumber,
        timestamp,
        displayName: contactName || phoneNumber
      };
    }
    
    return {
      contactName: 'Unknown',
      phoneNumber: 'Unknown',
      timestamp: new Date().toISOString(),
      displayName: filename.replace('.mp3', '')
    };
  }

  async deleteRecording(uri) {
    try {
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (fileInfo.exists) {
        await FileSystem.deleteAsync(uri);
        console.log('Recording deleted:', uri);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to delete recording:', error);
      return false;
    }
  }

  async getRecordingDuration(uri) {
    try {
      const sound = new Audio.Sound();
      await sound.loadAsync({ uri });
      const status = await sound.getStatusAsync();
      const duration = status.durationMillis;
      await sound.unloadAsync();
      return duration;
    } catch (error) {
      console.error('Failed to get recording duration:', error);
      return 0;
    }
  }

  isCurrentlyRecording() {
    return this.isRecording;
  }

  getCurrentRecordingUri() {
    return this.recordingUri;
  }
}

// Export singleton instance
export default new RecordingService();

