import React, { useState, useEffect } from 'react';
import { SafeAreaView, StatusBar, LogBox,View, Text, StyleSheet, Platform, PermissionsAndroid } from 'react-native';
import NetInfo from "@react-native-community/netinfo";
import AppNavigator from './src/navigation/AppNavigator';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = "FCM_TOKEN";
LogBox.ignoreAllLogs();


// 🔵 BACKGROUND HANDLER (MUST BE OUTSIDE COMPONENT)
messaging().setBackgroundMessageHandler(async remoteMessage => {
  const data = remoteMessage?.data || {};

  await notifee.displayNotification({
    title: data.title || remoteMessage?.notification?.title || 'Notification',
    body: data.body || remoteMessage?.notification?.body || '',
    android: { channelId: 'default' },
  });
});


const App = () => {
  const [isOffline, setIsOffline] = useState(false);

  async function createChannel() {
    await notifee.createChannel({
      id: 'default',
      name: 'Default Channel',
      importance: AndroidImportance.HIGH,
    });
  }

  async function requestPermission() {
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
    }
  }

  // 🔑 SAVE TOKEN
  const saveToken = async (token) => {
    const oldToken = await AsyncStorage.getItem(TOKEN_KEY);

    if (oldToken !== token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      console.log("✅ FCM token saved/updated:", token);

      // 👉 SEND TOKEN TO SERVER HERE
      // fetch("YOUR_SCRIPT_URL", { method:"POST", body: JSON.stringify({action:"saveToken", token}) })
    } else {
      console.log("ℹ️ Token unchanged");
    }
  };

  useEffect(() => {
    requestPermission();
    createChannel();

    // 🟢 GET TOKEN ON APP START
    const initToken = async () => {
      const token = await messaging().getToken();
      saveToken(token);
    };

    initToken();

    // 🔄 TOKEN REFRESH LISTENER
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(token => {
      console.log("🔄 Token refreshed:", token);
      saveToken(token);
    });

    // 🟢 FOREGROUND MESSAGE
    const unsubscribeMessage = messaging().onMessage(async remoteMessage => {
      const data = remoteMessage?.data || {};

      await notifee.displayNotification({
        title: data.title || remoteMessage?.notification?.title || "Notification",
        body: data.body || remoteMessage?.notification?.body || "",
        android: { channelId: 'default', importance: AndroidImportance.HIGH },
      });
    });

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeMessage();
    };
  }, []);

  // 🌐 Internet monitor
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });

    return () => unsubscribe();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar 
        barStyle={isOffline ? "light-content" : "dark-content"} 
        backgroundColor={isOffline ? "#a51c0dff" : "#ffffff"}
        translucent={false} 
      />

      {isOffline && (
        <SafeAreaView style={styles.offlineSafeArea}>
          <View style={styles.offlineContainer}>
            <Text style={styles.offlineText}>⚠️ No Internet Connection</Text>
          </View>
        </SafeAreaView>
      )}

      <View style={{ flex: 1 }}>
        <AppNavigator />
      </View>
    </View>
  );
};

export default App;


const styles = StyleSheet.create({
  offlineSafeArea: { backgroundColor: '#e74c3c' },
  offlineContainer: {
    backgroundColor: '#e74c3c',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    ...Platform.select({
        ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3 },
        android: { elevation: 5 }
    })
  },
  offlineText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign:"left"
  },
});
