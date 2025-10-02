import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Alert, Platform } from 'react-native';
import * as Permissions from 'expo-permissions';

import CallDetectionService from './src/services/CallDetectionService';
import RecordingService from './src/services/RecordingService';
import MainScreen from './src/screens/MainScreen';
import PermissionScreen from './src/screens/PermissionScreen';

const Stack = createStackNavigator();

export default function App() {
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize services
      await CallDetectionService.initialize();
      await RecordingService.initialize();
      
      // Check permissions
      const hasPermissions = await checkPermissions();
      setPermissionsGranted(hasPermissions);
      
      setIsLoading(false);
    } catch (error) {
      console.error('App initialization error:', error);
      Alert.alert('Error', 'Failed to initialize the app. Please restart.');
      setIsLoading(false);
    }
  };

  const checkPermissions = async () => {
    try {
      // Request audio recording permission
      const audioPermission = await Permissions.askAsync(Permissions.AUDIO_RECORDING);
      
      // Request contacts permission
      const contactsPermission = await Permissions.askAsync(Permissions.CONTACTS);
      
      // Request phone state permission (Android only)
      let phonePermission = { status: 'granted' };
      if (Platform.OS === 'android') {
        phonePermission = await Permissions.askAsync(Permissions.CALL_LOG);
      }
      
      return (
        audioPermission.status === 'granted' &&
        contactsPermission.status === 'granted' &&
        phonePermission.status === 'granted'
      );
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  };

  const handlePermissionsGranted = () => {
    setPermissionsGranted(true);
  };

  if (isLoading) {
    return <View style={styles.container} />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#007AFF',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >
        {!permissionsGranted ? (
          <Stack.Screen 
            name="Permissions" 
            options={{ headerShown: false }}
          >
            {() => <PermissionScreen onPermissionsGranted={handlePermissionsGranted} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen 
            name="Main" 
            component={MainScreen}
            options={{ title: 'Call Recorder' }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
