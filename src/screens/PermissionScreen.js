import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Permissions from 'expo-permissions';
import { Linking } from 'react-native';

export default function PermissionScreen({ onPermissionsGranted }) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [permissions, setPermissions] = useState({
    audio: false,
    contacts: false,
    phone: false,
  });

  const requestPermissions = async () => {
    setIsRequesting(true);
    
    try {
      const results = {};
      
      // Request audio recording permission
      const audioResult = await Permissions.askAsync(Permissions.AUDIO_RECORDING);
      results.audio = audioResult.status === 'granted';
      
      // Request contacts permission
      const contactsResult = await Permissions.askAsync(Permissions.CONTACTS);
      results.contacts = contactsResult.status === 'granted';
      
      // Request phone state permission (Android only)
      let phoneResult = { status: 'granted' };
      if (Platform.OS === 'android') {
        phoneResult = await Permissions.askAsync(Permissions.CALL_LOG);
      }
      results.phone = phoneResult.status === 'granted';
      
      setPermissions(results);
      
      const allGranted = Object.values(results).every(granted => granted);
      
      if (allGranted) {
        onPermissionsGranted();
      } else {
        const missingPermissions = [];
        if (!results.audio) missingPermissions.push('Microphone');
        if (!results.contacts) missingPermissions.push('Contacts');
        if (!results.phone && Platform.OS === 'android') missingPermissions.push('Phone State');
        
        Alert.alert(
          'Permissions Required',
          `The following permissions are required for the app to work properly:\n\n${missingPermissions.join(', ')}\n\nPlease grant these permissions in your device settings.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() }
          ]
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
      Alert.alert('Error', 'Failed to request permissions. Please try again.');
    } finally {
      setIsRequesting(false);
    }
  };

  const checkPermissionStatus = async () => {
    try {
      const results = {};
      
      const audioResult = await Permissions.getAsync(Permissions.AUDIO_RECORDING);
      results.audio = audioResult.status === 'granted';
      
      const contactsResult = await Permissions.getAsync(Permissions.CONTACTS);
      results.contacts = contactsResult.status === 'granted';
      
      let phoneResult = { status: 'granted' };
      if (Platform.OS === 'android') {
        phoneResult = await Permissions.getAsync(Permissions.CALL_LOG);
      }
      results.phone = phoneResult.status === 'granted';
      
      setPermissions(results);
      
      const allGranted = Object.values(results).every(granted => granted);
      if (allGranted) {
        onPermissionsGranted();
      }
    } catch (error) {
      console.error('Permission check error:', error);
    }
  };

  React.useEffect(() => {
    checkPermissionStatus();
  }, []);

  const renderPermissionItem = (title, description, icon, isGranted) => (
    <View style={styles.permissionItem}>
      <View style={styles.permissionIcon}>
        <Ionicons 
          name={icon} 
          size={24} 
          color={isGranted ? '#4CAF50' : '#FF9800'} 
        />
      </View>
      <View style={styles.permissionContent}>
        <Text style={styles.permissionTitle}>{title}</Text>
        <Text style={styles.permissionDescription}>{description}</Text>
      </View>
      <View style={styles.permissionStatus}>
        <Ionicons 
          name={isGranted ? 'checkmark-circle' : 'close-circle'} 
          size={24} 
          color={isGranted ? '#4CAF50' : '#F44336'} 
        />
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Ionicons name="mic" size={64} color="#007AFF" />
        <Text style={styles.title}>Call Recorder</Text>
        <Text style={styles.subtitle}>
          Record your phone calls automatically
        </Text>
      </View>

      <View style={styles.permissionsSection}>
        <Text style={styles.sectionTitle}>Required Permissions</Text>
        <Text style={styles.sectionDescription}>
          The following permissions are needed for the app to function properly:
        </Text>

        {renderPermissionItem(
          'Microphone Access',
          'Required to record audio during phone calls',
          'mic',
          permissions.audio
        )}

        {renderPermissionItem(
          'Contacts Access',
          'Used to identify callers by name',
          'people',
          permissions.contacts
        )}

        {Platform.OS === 'android' && renderPermissionItem(
          'Phone State Access',
          'Required to detect incoming and outgoing calls',
          'call',
          permissions.phone
        )}
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>How it works</Text>
        <View style={styles.infoItem}>
          <Ionicons name="call" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Detects incoming and outgoing calls</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="mic" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Starts recording when call is answered</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="stop" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Stops recording when call ends</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="folder" size={20} color="#007AFF" />
          <Text style={styles.infoText}>Saves recordings locally on your device</Text>
        </View>
      </View>

      <View style={styles.privacySection}>
        <Text style={styles.privacyTitle}>Privacy Notice</Text>
        <Text style={styles.privacyText}>
          All recordings are stored locally on your device. We do not collect, 
          transmit, or store any of your personal data or recordings.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.permissionButton, isRequesting && styles.disabledButton]}
        onPress={requestPermissions}
        disabled={isRequesting}
      >
        <Text style={styles.permissionButtonText}>
          {isRequesting ? 'Requesting...' : 'Grant Permissions'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.settingsButton}
        onPress={() => Linking.openSettings()}
      >
        <Text style={styles.settingsButtonText}>Open Device Settings</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  permissionsSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  permissionIcon: {
    width: 40,
    alignItems: 'center',
  },
  permissionContent: {
    flex: 1,
    marginLeft: 12,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  permissionDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  permissionStatus: {
    width: 30,
    alignItems: 'center',
  },
  infoSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
    flex: 1,
  },
  privacySection: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
  },
  privacyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1976D2',
    marginBottom: 8,
  },
  privacyText: {
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  settingsButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  settingsButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

