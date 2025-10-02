import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

import CallDetectionService from '../services/CallDetectionService';
import RecordingService from '../services/RecordingService';
import { FileUtils } from '../utils/FileUtils';
import RecordingItem from '../components/RecordingItem';

const { width } = Dimensions.get('window');

export default function MainScreen() {
  const [recordings, setRecordings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
  const [sound, setSound] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [currentCall, setCurrentCall] = useState(null);

  useEffect(() => {
    initializeScreen();
    return () => {
      // Cleanup
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  const initializeScreen = async () => {
    try {
      // Load existing recordings
      await loadRecordings();
      
      // Set up call detection listener
      const listenerId = CallDetectionService.addCallListener(handleCallEvent);
      
      // Cleanup listener on unmount
      return () => {
        CallDetectionService.removeCallListener(listenerId);
      };
    } catch (error) {
      console.error('Failed to initialize main screen:', error);
      Alert.alert('Error', 'Failed to initialize the app');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCallEvent = useCallback(async (event) => {
    console.log('Call event received:', event);
    
    switch (event.type) {
      case 'incoming':
        setCurrentCall(event);
        break;
        
      case 'outgoing':
        setCurrentCall(event);
        break;
        
      case 'answered':
        // Start recording when call is answered
        if (event.phoneNumber && !isRecording) {
          try {
            await startCallRecording(event.phoneNumber, event.contactName);
          } catch (error) {
            console.error('Failed to start recording:', error);
            Alert.alert('Error', 'Failed to start recording');
          }
        }
        break;
        
      case 'ended':
        // Stop recording when call ends
        if (isRecording) {
          try {
            await stopCallRecording();
            await loadRecordings(); // Refresh the list
          } catch (error) {
            console.error('Failed to stop recording:', error);
            Alert.alert('Error', 'Failed to stop recording');
          }
        }
        setCurrentCall(null);
        break;
        
      default:
        break;
    }
  }, [isRecording]);

  const startCallRecording = async (phoneNumber, contactName) => {
    try {
      const recordingInfo = await RecordingService.startRecording(phoneNumber, contactName);
      setIsRecording(true);
      setCurrentCall(prev => ({ ...prev, recordingInfo }));
      console.log('Call recording started:', recordingInfo);
    } catch (error) {
      console.error('Failed to start call recording:', error);
      throw error;
    }
  };

  const stopCallRecording = async () => {
    try {
      const recordingInfo = await RecordingService.stopRecording();
      setIsRecording(false);
      setCurrentCall(prev => ({ ...prev, recordingInfo: null }));
      console.log('Call recording stopped:', recordingInfo);
    } catch (error) {
      console.error('Failed to stop call recording:', error);
      throw error;
    }
  };

  const loadRecordings = async () => {
    try {
      const allRecordings = await RecordingService.getAllRecordings();
      setRecordings(allRecordings);
    } catch (error) {
      console.error('Failed to load recordings:', error);
      Alert.alert('Error', 'Failed to load recordings');
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadRecordings();
    setIsRefreshing(false);
  };

  const handlePlayRecording = async (recording) => {
    try {
      // Stop current playback if any
      if (sound) {
        await sound.unloadAsync();
        setSound(null);
      }

      // Stop current recording if playing the same file
      if (currentlyPlaying === recording.uri) {
        setCurrentlyPlaying(null);
        return;
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: recording.uri },
        { shouldPlay: true },
        onPlaybackStatusUpdate
      );

      setSound(newSound);
      setCurrentlyPlaying(recording.uri);
    } catch (error) {
      console.error('Failed to play recording:', error);
      Alert.alert('Error', 'Failed to play recording');
    }
  };

  const onPlaybackStatusUpdate = (status) => {
    if (status.didJustFinish) {
      setCurrentlyPlaying(null);
      if (sound) {
        sound.unloadAsync();
        setSound(null);
      }
    }
  };

  const handleDeleteRecording = async (recording) => {
    Alert.alert(
      'Delete Recording',
      `Are you sure you want to delete "${recording.displayName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await RecordingService.deleteRecording(recording.uri);
              if (success) {
                await loadRecordings();
                Alert.alert('Success', 'Recording deleted successfully');
              } else {
                Alert.alert('Error', 'Failed to delete recording');
              }
            } catch (error) {
              console.error('Failed to delete recording:', error);
              Alert.alert('Error', 'Failed to delete recording');
            }
          }
        }
      ]
    );
  };

  const handleShareRecording = async (recording) => {
    try {
      const success = await FileUtils.shareFile(recording.uri, recording.filename);
      if (!success) {
        Alert.alert('Error', 'Failed to share recording');
      }
    } catch (error) {
      console.error('Failed to share recording:', error);
      Alert.alert('Error', 'Failed to share recording');
    }
  };

  const simulateTestCall = () => {
    CallDetectionService.simulateTestCall();
  };

  const renderRecordingItem = ({ item }) => (
    <RecordingItem
      recording={item}
      isPlaying={currentlyPlaying === item.uri}
      onPlay={() => handlePlayRecording(item)}
      onDelete={() => handleDeleteRecording(item)}
      onShare={() => handleShareRecording(item)}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="mic-off-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateText}>No recordings yet</Text>
      <Text style={styles.emptyStateSubtext}>
        Recordings will appear here when you make or receive calls
      </Text>
      <TouchableOpacity style={styles.testButton} onPress={simulateTestCall}>
        <Text style={styles.testButtonText}>Simulate Test Call</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>Call Recordings</Text>
      <Text style={styles.headerSubtitle}>
        {recordings.length} recording{recordings.length !== 1 ? 's' : ''}
      </Text>
      
      {isRecording && currentCall && (
        <View style={styles.recordingIndicator}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingText}>
            Recording: {currentCall.contactName || currentCall.phoneNumber}
          </Text>
        </View>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={recordings}
        keyExtractor={(item) => item.uri}
        renderItem={renderRecordingItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
          />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#ff4444',
    borderRadius: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  recordingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 60,
  },
  emptyStateText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  testButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

