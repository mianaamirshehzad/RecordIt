# Call Recorder App

A React Native Expo app that automatically records incoming and outgoing phone calls when answered.

## Features

- **Automatic Call Recording**: Records calls when answered (both incoming and outgoing)
- **Local Storage**: All recordings are saved locally in the `CallRecordings` folder
- **Smart File Naming**: Files are named as `[ContactName]-[PhoneNumber]-[Timestamp].mp3`
- **Recording Management**: Play, delete, and share recordings
- **Contact Integration**: Uses contact names when available, falls back to phone numbers
- **Modern UI**: Clean, intuitive interface for managing recordings

## Prerequisites

- Node.js (v14 or higher)
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

## Installation

1. **Clone or download the project files**
   ```bash
   cd RecordIt
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   expo start
   ```

## Running the App

### Android
1. Install the Expo Go app on your Android device
2. Scan the QR code from the terminal/browser
3. Or run: `expo start --android`

### iOS
1. Install the Expo Go app on your iOS device
2. Scan the QR code from the terminal/browser
3. Or run: `expo start --ios`

## Permissions Required

The app requires the following permissions:

### Android
- `RECORD_AUDIO` - For recording call audio
- `READ_PHONE_STATE` - To detect call state changes
- `READ_CALL_LOG` - To access call information
- `READ_CONTACTS` - To identify callers by name
- `WRITE_EXTERNAL_STORAGE` - To save recordings
- `FOREGROUND_SERVICE` - To run recording service in background

### iOS
- `NSMicrophoneUsageDescription` - For recording call audio
- `NSContactsUsageDescription` - To access contact information

## Important Notes

### ⚠️ Legal Considerations
- **Check local laws**: Call recording laws vary by country/state
- **Two-party consent**: Many jurisdictions require consent from all parties
- **Privacy compliance**: Ensure compliance with privacy regulations
- **Use responsibly**: Only record calls where legally permitted

### 🔧 Technical Limitations
- **iOS**: iOS has strict limitations on call recording due to privacy policies
- **Android**: Works better on Android, but requires proper native module implementation
- **Background Recording**: May have limitations on some devices/battery optimization settings

### 🧪 Testing
The app includes a "Simulate Test Call" feature for testing the recording functionality without actual phone calls.

## File Structure

```
RecordIt/
├── src/
│   ├── services/
│   │   ├── CallDetectionService.js    # Handles call detection
│   │   └── RecordingService.js        # Manages audio recording
│   ├── screens/
│   │   ├── MainScreen.js              # Main recordings list
│   │   └── PermissionScreen.js        # Permission request screen
│   ├── components/
│   │   └── RecordingItem.js           # Individual recording item
│   └── utils/
│       └── FileUtils.js               # File operations utilities
├── App.js                             # Main app component
├── app.json                           # Expo configuration
└── package.json                       # Dependencies
```

## How It Works

1. **Call Detection**: Monitors incoming/outgoing calls using native modules
2. **Recording Trigger**: Starts recording when a call is answered
3. **Audio Capture**: Uses device microphone to record call audio
4. **File Storage**: Saves recordings as MP3 files in local storage
5. **Metadata**: Extracts contact name, phone number, and timestamp
6. **Management**: Provides UI for playing, sharing, and deleting recordings

## Development Notes

### Call Detection Implementation
The current implementation includes a mock call detection service for testing. For production use, you would need to:

1. **Android**: Implement native Java/Kotlin modules for call detection
2. **iOS**: Use CallKit framework (with limitations)
3. **Background Services**: Implement proper background services for call monitoring

### Recording Quality
- **Format**: MP3 with 44.1kHz sample rate, stereo, 128kbps bitrate
- **Storage**: Local device storage in `CallRecordings` folder
- **Compression**: Optimized for quality vs. file size balance

## Troubleshooting

### Common Issues

1. **Permissions Denied**
   - Go to device settings and manually grant permissions
   - Restart the app after granting permissions

2. **Recording Not Starting**
   - Ensure microphone permission is granted
   - Check if another app is using the microphone

3. **Files Not Saving**
   - Verify storage permissions are granted
   - Check available device storage space

4. **Call Detection Not Working**
   - This is expected in the current implementation
   - Use the "Simulate Test Call" feature for testing

### Debug Mode
Enable debug logging by setting `console.log` statements in the services to monitor app behavior.

## Contributing

This is a demonstration app. For production use, additional considerations include:

- Proper native module implementation for call detection
- Enhanced error handling and recovery
- Background service optimization
- Legal compliance features (consent prompts, etc.)
- Cloud storage integration (optional)

## License

This project is for educational and demonstration purposes. Please ensure compliance with local laws and regulations before using call recording features in production.

