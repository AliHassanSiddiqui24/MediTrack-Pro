import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { List, Divider, Button, Dialog, Portal } from 'react-native-paper';
import { executeQuery } from '../services/database';
import { theme } from '../constants/theme';

export default function SettingsScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [clearDataDialog, setClearDataDialog] = useState(false);

  const handleClearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'Are you sure? This will delete ALL medications, profiles, and logs. This action cannot be undone!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            try {
              await executeQuery('DELETE FROM medication_logs');
              await executeQuery('DELETE FROM reminders');
              await executeQuery('DELETE FROM medications');
              await executeQuery('DELETE FROM profiles');
              
              Alert.alert('Success', 'All data has been cleared');
              setClearDataDialog(false);
            } catch (error) {
              console.error('Error clearing data:', error);
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  const exportData = async () => {
    Alert.alert('Export Data', 'Data export feature coming soon!');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
        <Text style={styles.headerSubtitle}>Manage app preferences</Text>
      </View>

      <ScrollView>
        <List.Section>
          <List.Subheader>Notifications</List.Subheader>
          
          <List.Item
            title="Enable Notifications"
            description="Receive medication reminders"
            right={() => (
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
              />
            )}
          />

          <List.Item
            title="Sound"
            description="Play sound with notifications"
            right={() => (
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                disabled={!notificationsEnabled}
              />
            )}
          />

          <List.Item
            title="Vibration"
            description="Vibrate on notifications"
            right={() => (
              <Switch
                value={vibrationEnabled}
                onValueChange={setVibrationEnabled}
                disabled={!notificationsEnabled}
              />
            )}
          />
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>Data Management</List.Subheader>
          
          <List.Item
            title="Export Data"
            description="Export your medication data"
            left={props => <List.Icon {...props} icon="download" />}
            onPress={exportData}
          />

          <List.Item
            title="Clear All Data"
            description="Delete all medications and logs"
            left={props => <List.Icon {...props} icon="delete" color={theme.colors.error} />}
            onPress={() => setClearDataDialog(true)}
            titleStyle={{ color: theme.colors.error }}
          />
        </List.Section>

        <Divider />

        <List.Section>
          <List.Subheader>About</List.Subheader>
          
          <List.Item
            title="Version"
            description="1.0.0"
            left={props => <List.Icon {...props} icon="information" />}
          />

          <List.Item
            title="Developer"
            description="MediTrack Pro Team"
            left={props => <List.Icon {...props} icon="code-braces" />}
          />
        </List.Section>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Made with ❤️ for better health management
          </Text>
        </View>
      </ScrollView>

      <Portal>
        <Dialog visible={clearDataDialog} onDismiss={() => setClearDataDialog(false)}>
          <Dialog.Title>Clear All Data?</Dialog.Title>
          <Dialog.Content>
            <Text>This will permanently delete all your medications, profiles, and history. This action cannot be undone.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setClearDataDialog(false)}>Cancel</Button>
            <Button onPress={handleClearAllData} textColor={theme.colors.error}>
              Delete Everything
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.lg,
    paddingTop: 50,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  footer: {
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  footerText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
});