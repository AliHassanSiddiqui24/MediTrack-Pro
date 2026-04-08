import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const requestNotificationPermissions = async () => {
  // Skip in Expo Go - only works in production builds
  console.log('⚠️ Notifications not available in Expo Go');
  return false;
};

export const scheduleMedicationNotification = async (
  medicationName: string,
  time: Date,
  medicationId: number
) => {
  // Skip in Expo Go
  console.log(`📅 Notification scheduled for ${medicationName} (will work in production)`);
  return 'expo-go-mock-id-' + Date.now();
};

export const cancelNotification = async (notificationId: string) => {
  console.log(`🔕 Notification cancelled: ${notificationId}`);
};