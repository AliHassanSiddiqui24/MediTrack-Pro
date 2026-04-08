import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Card, FAB, Chip, Avatar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { executeQuery, executeSelect } from '../services/database';
import { theme } from '../constants/theme';

export default function HomeScreen({ navigation }: any) {
    const [todayMeds, setTodayMeds] = useState([]);
    const [upcomingMeds, setUpcomingMeds] = useState([]);
    const [refreshing, setRefreshing] = useState(false);

    const loadTodayMedications = async () => {
        try {
            const result = await executeSelect(`
      SELECT m.*, p.name as profile_name, ml.status, ml.taken_time
      FROM medications m
      JOIN profiles p ON m.profile_id = p.id
      LEFT JOIN medication_logs ml ON m.id = ml.medication_id 
        AND DATE(ml.scheduled_time) = DATE('now')
      WHERE m.is_active = 1
      ORDER BY m.time_slots
    `);

            setTodayMeds(result.rows._array);
        } catch (error) {
            console.error('Error loading medications:', error);
        }
    };

    const markAsTaken = async (medId: number) => {
        try {
            await executeQuery(`
        INSERT INTO medication_logs (medication_id, scheduled_time, taken_time, status)
        VALUES (?, datetime('now'), datetime('now'), 'taken')
      `, [medId]);

            loadTodayMedications();
        } catch (error) {
            console.error('Error marking as taken:', error);
        }
    };

    useFocusEffect(
  React.useCallback(() => {
    loadTodayMedications();
  }, [])
);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadTodayMedications();
        setRefreshing(false);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>MediTrack Pro</Text>
                <Text style={styles.headerSubtitle}>
                    {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </Text>
            </View>

            <ScrollView
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                <View style={styles.statsContainer}>
                    <Card style={styles.statCard}>
                        <Card.Content style={styles.statContent}>
                            <Ionicons name="checkmark-circle" size={32} color="#4CAF50" />
                            <Text style={styles.statNumber}>
                                {todayMeds.filter((m: any) => m.status === 'taken').length}
                            </Text>
                            <Text style={styles.statLabel}>Taken</Text>
                        </Card.Content>
                    </Card>

                    <Card style={styles.statCard}>
                        <Card.Content style={styles.statContent}>
                            <Ionicons name="time" size={32} color="#FF9800" />
                            <Text style={styles.statNumber}>
                                {todayMeds.filter((m: any) => !m.status).length}
                            </Text>
                            <Text style={styles.statLabel}>Pending</Text>
                        </Card.Content>
                    </Card>

                    <Card style={styles.statCard}>
                        <Card.Content style={styles.statContent}>
                            <Ionicons name="close-circle" size={32} color="#F44336" />
                            <Text style={styles.statNumber}>
                                {todayMeds.filter((m: any) => m.status === 'missed').length}
                            </Text>
                            <Text style={styles.statLabel}>Missed</Text>
                        </Card.Content>
                    </Card>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Today's Medications</Text>

                    {todayMeds.length === 0 ? (
                        <Card style={styles.emptyCard}>
                            <Card.Content>
                                <Text style={styles.emptyText}>No medications scheduled for today</Text>
                            </Card.Content>
                        </Card>
                    ) : (
                        todayMeds.map((med: any) => (
                            <Card key={med.id} style={styles.medCard}>
                                <Card.Content>
                                    <View style={styles.medHeader}>
                                        <View style={styles.medInfo}>
                                            <Text style={styles.medName}>{med.name}</Text>
                                            <Text style={styles.medDosage}>{med.dosage}</Text>
                                            <Text style={styles.profileName}>For: {med.profile_name}</Text>
                                        </View>
                                        {med.status === 'taken' ? (
                                            <Chip icon="check" mode="flat" style={styles.takenChip}>
                                                Taken
                                            </Chip>
                                        ) : (
                                            <TouchableOpacity
                                                style={styles.takeButton}
                                                onPress={() => markAsTaken(med.id)}
                                            >
                                                <Ionicons name="checkmark-circle" size={24} color="white" />
                                                <Text style={styles.takeButtonText}>Mark Taken</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    {med.doctor_name && (
                                        <View style={styles.doctorInfo}>
                                            <Ionicons name="person" size={16} color="#666" />
                                            <Text style={styles.doctorText}>Dr. {med.doctor_name}</Text>
                                        </View>
                                    )}

                                    {med.notes && (
                                        <Text style={styles.notes}>📝 {med.notes}</Text>
                                    )}
                                </Card.Content>
                            </Card>
                        ))
                    )}
                </View>
            </ScrollView>

            <FAB
                style={styles.fab}
                icon="plus"
                onPress={() => navigation.navigate('AddMedication')}
            />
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
    statsContainer: {
        flexDirection: 'row',
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
    },
    statCard: {
        flex: 1,
        elevation: 2,
    },
    statContent: {
        alignItems: 'center',
        padding: theme.spacing.sm,
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 8,
    },
    statLabel: {
        fontSize: 12,
        color: theme.colors.textSecondary,
    },
    section: {
        padding: theme.spacing.md,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: theme.spacing.md,
    },
    medCard: {
        marginBottom: theme.spacing.md,
        elevation: 2,
    },
    medHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    medInfo: {
        flex: 1,
    },
    medName: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    medDosage: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginTop: 4,
    },
    profileName: {
        fontSize: 12,
        color: theme.colors.secondary,
        marginTop: 4,
    },
    takeButton: {
        backgroundColor: theme.colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 8,
        gap: 4,
    },
    takeButtonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    takenChip: {
        backgroundColor: '#E8F5E9',
    },
    doctorInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        gap: 4,
    },
    doctorText: {
        fontSize: 12,
        color: '#666',
    },
    notes: {
        fontSize: 12,
        fontStyle: 'italic',
        marginTop: 8,
        color: '#666',
    },
    emptyCard: {
        padding: theme.spacing.lg,
    },
    emptyText: {
        textAlign: 'center',
        color: theme.colors.textSecondary,
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
        backgroundColor: theme.colors.primary,
    },
});