import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { TextInput, Button, Menu, Chip } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import { executeQuery, executeSelect } from '../services/database';
import { scheduleMedicationNotification, requestNotificationPermissions } from '../services/notifications';
import { theme } from '../constants/theme';

export default function AddMedicationScreen({ navigation }: any) {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('Daily');
  const [times, setTimes] = useState<Date[]>([new Date()]);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentTimeIndex, setCurrentTimeIndex] = useState(0);
  
  const [doctorName, setDoctorName] = useState('');
  const [pharmacyName, setPharmacyName] = useState('');
  const [pharmacyPhone, setPharmacyPhone] = useState('');
  const [notes, setNotes] = useState('');
  
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  
  const [loading, setLoading] = useState(false);

  const frequencies = ['Daily', 'Twice Daily', 'Three Times Daily', 'Weekly', 'As Needed'];

  useEffect(() => {
  loadProfiles();
  // Skip notification permissions in Expo Go
  console.log('⚠️ Notification permissions skipped in Expo Go');
}, []);

  const loadProfiles = async () => {
  try {
    const result = await executeSelect('SELECT * FROM profiles ORDER BY name');
    setProfiles(result.rows._array);
    if (result.rows._array.length > 0) {
      setSelectedProfile(result.rows._array[0]);
    }
  } catch (error) {
    console.error('Error loading profiles:', error);
  }
};

  const addTimeSlot = () => {
    setTimes([...times, new Date()]);
  };

  const removeTimeSlot = (index: number) => {
    setTimes(times.filter((_, i) => i !== index));
  };

  const updateTime = (index: number, selectedTime: Date) => {
    const newTimes = [...times];
    newTimes[index] = selectedTime;
    setTimes(newTimes);
  };

  const handleSave = async () => {
    if (!selectedProfile) {
      Alert.alert('Error', 'Please select a profile');
      return;
    }
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter medication name');
      return;
    }
    if (!dosage.trim()) {
      Alert.alert('Error', 'Please enter dosage');
      return;
    }

    setLoading(true);
    try {
      const timeSlots = JSON.stringify(
        times.map(t => `${t.getHours()}:${t.getMinutes()}`)
      );

      const result = await executeQuery(
        `INSERT INTO medications 
        (profile_id, name, dosage, frequency, time_slots, start_date, end_date, 
         doctor_name, pharmacy_name, pharmacy_phone, notes) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          selectedProfile.id,
          name.trim(),
          dosage.trim(),
          frequency,
          timeSlots,
          startDate.toISOString().split('T')[0],
          endDate ? endDate.toISOString().split('T')[0] : null,
          doctorName.trim() || null,
          pharmacyName.trim() || null,
          pharmacyPhone.trim() || null,
          notes.trim() || null,
        ]
      );

      const medicationId = result.insertId;

      // Schedule notifications
      for (const time of times) {
        const notificationId = await scheduleMedicationNotification(
          name,
          time,
          medicationId
        );
        
        await executeQuery(
          'INSERT INTO reminders (medication_id, notification_id, time) VALUES (?, ?, ?)',
          [medicationId, notificationId, `${time.getHours()}:${time.getMinutes()}`]
        );
      }

      Alert.alert('Success', 'Medication added successfully', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Error adding medication:', error);
      Alert.alert('Error', 'Failed to add medication');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Information</Text>

        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <TouchableOpacity
              style={styles.profileSelector}
              onPress={() => setMenuVisible(true)}
            >
              <Text style={styles.profileSelectorLabel}>Profile</Text>
              <Text style={styles.profileSelectorValue}>
                {selectedProfile ? selectedProfile.name : 'Select Profile'}
              </Text>
            </TouchableOpacity>
          }
        >
          {profiles.map(profile => (
            <Menu.Item
              key={profile.id}
              onPress={() => {
                setSelectedProfile(profile);
                setMenuVisible(false);
              }}
              title={profile.name}
            />
          ))}
        </Menu>

        <TextInput
          label="Medication Name *"
          value={name}
          onChangeText={setName}
          mode="outlined"
          style={styles.input}
          placeholder="e.g., Aspirin"
        />

        <TextInput
          label="Dosage *"
          value={dosage}
          onChangeText={setDosage}
          mode="outlined"
          style={styles.input}
          placeholder="e.g., 100mg, 2 tablets"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Frequency & Timing</Text>

        <View style={styles.frequencyContainer}>
          {frequencies.map(freq => (
            <Chip
              key={freq}
              selected={frequency === freq}
              onPress={() => setFrequency(freq)}
              style={styles.frequencyChip}
            >
              {freq}
            </Chip>
          ))}
        </View>

        <Text style={styles.subsectionTitle}>Reminder Times</Text>
        {times.map((time, index) => (
          <View key={index} style={styles.timeSlot}>
            <TouchableOpacity
              style={styles.timeButton}
              onPress={() => {
                setCurrentTimeIndex(index);
                setShowTimePicker(true);
              }}
            >
              <Text style={styles.timeButtonText}>
                {time.toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </Text>
            </TouchableOpacity>
            {times.length > 1 && (
              <Button
                mode="text"
                onPress={() => removeTimeSlot(index)}
                textColor={theme.colors.error}
              >
                Remove
              </Button>
            )}
          </View>
        ))}

        <Button
          mode="outlined"
          onPress={addTimeSlot}
          style={styles.addTimeButton}
          icon="plus"
        >
          Add Time Slot
        </Button>

        {showTimePicker && (
          <DateTimePicker
            value={times[currentTimeIndex]}
            mode="time"
            is24Hour={false}
            onChange={(event, selectedTime) => {
              setShowTimePicker(Platform.OS === 'ios');
              if (selectedTime) {
                updateTime(currentTimeIndex, selectedTime);
              }
            }}
          />
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Duration</Text>

        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowStartDatePicker(true)}
        >
          <Text style={styles.dateLabel}>Start Date</Text>
          <Text style={styles.dateValue}>
            {startDate.toLocaleDateString()}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowEndDatePicker(true)}
        >
          <Text style={styles.dateLabel}>End Date (Optional)</Text>
          <Text style={styles.dateValue}>
            {endDate ? endDate.toLocaleDateString() : 'No end date'}
          </Text>
        </TouchableOpacity>

        {showStartDatePicker && (
          <DateTimePicker
            value={startDate}
            mode="date"
            onChange={(event, selectedDate) => {
              setShowStartDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setStartDate(selectedDate);
              }
            }}
          />
        )}

        {showEndDatePicker && (
          <DateTimePicker
            value={endDate || new Date()}
            mode="date"
            onChange={(event, selectedDate) => {
              setShowEndDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setEndDate(selectedDate);
              }
            }}
          />
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Doctor & Pharmacy</Text>

        <TextInput
          label="Doctor Name"
          value={doctorName}
          onChangeText={setDoctorName}
          mode="outlined"
          style={styles.input}
          placeholder="Prescribing doctor"
        />

        <TextInput
          label="Pharmacy Name"
          value={pharmacyName}
          onChangeText={setPharmacyName}
          mode="outlined"
          style={styles.input}
          placeholder="Pharmacy name"
        />

        <TextInput
          label="Pharmacy Phone"
          value={pharmacyPhone}
          onChangeText={setPharmacyPhone}
          mode="outlined"
          style={styles.input}
          keyboardType="phone-pad"
          placeholder="Pharmacy contact number"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Additional Notes</Text>

        <TextInput
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          mode="outlined"
          style={styles.input}
          multiline
          numberOfLines={4}
          placeholder="Special instructions, side effects, etc."
        />
      </View>

      <View style={styles.buttonContainer}>
        <Button
          mode="contained"
          onPress={handleSave}
          loading={loading}
          disabled={loading}
          style={styles.saveButton}
          buttonColor={theme.colors.primary}
        >
          Save Medication
        </Button>

        <Button
          mode="outlined"
          onPress={() => navigation.goBack()}
          disabled={loading}
          style={styles.cancelButton}
        >
          Cancel
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    padding: theme.spacing.md,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  input: {
    marginBottom: theme.spacing.md,
  },
  profileSelector: {
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 4,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  profileSelectorLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  profileSelectorValue: {
    fontSize: 16,
    marginTop: 4,
  },
  frequencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  frequencyChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  timeSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  timeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 8,
    padding: theme.spacing.md,
    backgroundColor: 'white',
  },
  timeButtonText: {
    fontSize: 16,
    textAlign: 'center',
  },
  addTimeButton: {
    marginTop: theme.spacing.sm,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 4,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  dateLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  dateValue: {
    fontSize: 16,
    marginTop: 4,
  },
  buttonContainer: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  saveButton: {
    paddingVertical: 8,
  },
  cancelButton: {
    borderColor: theme.colors.textSecondary,
  },
});