import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Card, FAB, Chip, IconButton, Searchbar } from 'react-native-paper';
import { executeQuery, executeSelect } from '../services/database';
import { theme } from '../constants/theme';
import { Medication } from '../types';

export default function MedicationsScreen({ navigation }: any) {
  const [medications, setMedications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('active');

  const loadMedications = async () => {
  try {
    let query = `
      SELECT m.*, p.name as profile_name
      FROM medications m
      JOIN profiles p ON m.profile_id = p.id
      WHERE m.name LIKE ?
    `;
    
    const params: any[] = [`%${searchQuery}%`];
    
    if (filter !== 'all') {
      query += ' AND m.is_active = ?';
      params.push(filter === 'active' ? 1 : 0);
    }
    
    query += ' ORDER BY m.created_at DESC';
    
    const result = await executeSelect(query, params);
    setMedications(result.rows._array);
  } catch (error) {
    console.error('Error loading medications:', error);
  }
};
const [refreshing, setRefreshing] = useState(false);

const onRefresh = async () => {
  setRefreshing(true);
  await loadMedications();
  setRefreshing(false);
};
  const toggleMedicationStatus = async (id: number, currentStatus: number) => {
    try {
      await executeQuery(
        'UPDATE medications SET is_active = ? WHERE id = ?',
        [currentStatus === 1 ? 0 : 1, id]
      );
      loadMedications();
    } catch (error) {
      console.error('Error updating medication:', error);
    }
  };

  const deleteMedication = async (id: number) => {
    Alert.alert(
      'Delete Medication',
      'Are you sure you want to delete this medication?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await executeQuery('DELETE FROM medications WHERE id = ?', [id]);
              loadMedications();
            } catch (error) {
              console.error('Error deleting medication:', error);
            }
          },
        },
      ]
    );
  };

  // Remove old useEffect and add:
useFocusEffect(
  React.useCallback(() => {
    loadMedications();
  }, [searchQuery, filter])
);

  useEffect(() => {
    loadMedications();
  }, [searchQuery, filter]);

  const renderMedication = ({ item }: { item: any }) => (
    <Card style={styles.medCard}>
      <Card.Content>
        <View style={styles.medHeader}>
          <View style={styles.medInfo}>
            <Text style={styles.medName}>{item.name}</Text>
            <Text style={styles.medDosage}>{item.dosage}</Text>
            <Text style={styles.profileName}>For: {item.profile_name}</Text>
            
            {item.doctor_name && (
              <Text style={styles.doctorName}>👨‍⚕️ Dr. {item.doctor_name}</Text>
            )}
          </View>
          
          <View style={styles.actions}>
            <IconButton
              icon={item.is_active ? 'pause' : 'play'}
              size={24}
              iconColor={item.is_active ? theme.colors.warning : theme.colors.success}
              onPress={() => toggleMedicationStatus(item.id, item.is_active)}
            />
            <IconButton
              icon="delete"
              size={24}
              iconColor={theme.colors.error}
              onPress={() => deleteMedication(item.id)}
            />
          </View>
        </View>

        <View style={styles.medDetails}>
          <Chip icon="repeat" style={styles.chip}>
            {item.frequency}
          </Chip>
          <Chip 
            icon={item.is_active ? 'check-circle' : 'pause-circle'} 
            style={[styles.chip, item.is_active ? styles.activeChip : styles.inactiveChip]}
          >
            {item.is_active ? 'Active' : 'Paused'}
          </Chip>
        </View>

        {item.pharmacy_name && (
          <View style={styles.pharmacyInfo}>
            <Text style={styles.pharmacyText}>
              🏥 {item.pharmacy_name}
              {item.pharmacy_phone && ` • ${item.pharmacy_phone}`}
            </Text>
          </View>
        )}

        {item.notes && (
          <Text style={styles.notes}>📝 {item.notes}</Text>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medications</Text>
        <Text style={styles.headerSubtitle}>
          {medications.length} medication{medications.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search medications..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
      </View>

      <View style={styles.filterContainer}>
        <Chip
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
          style={styles.filterChip}
        >
          All
        </Chip>
        <Chip
          selected={filter === 'active'}
          onPress={() => setFilter('active')}
          style={styles.filterChip}
        >
          Active
        </Chip>
        <Chip
          selected={filter === 'inactive'}
          onPress={() => setFilter('inactive')}
          style={styles.filterChip}
        >
          Paused
        </Chip>
      </View>

      {medications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No medications found</Text>
        </View>
      ) : (
        <FlatList
  data={medications}
  renderItem={renderMedication}
  keyExtractor={(item) => item.id.toString()}
  contentContainerStyle={styles.listContent}
  refreshControl={
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
  }
/>
      )}

      <FAB
        style={styles.fab}
        icon="plus"
        label="Add Medication"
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
  searchContainer: {
    padding: theme.spacing.md,
  },
  searchbar: {
    elevation: 2,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  filterChip: {
    marginRight: 8,
  },
  listContent: {
    padding: theme.spacing.md,
  },
  medCard: {
    marginBottom: theme.spacing.md,
    elevation: 2,
  },
  medHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  doctorName: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
  },
  medDetails: {
    flexDirection: 'row',
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  chip: {
    height: 28,
  },
  activeChip: {
    backgroundColor: '#E8F5E9',
  },
  inactiveChip: {
    backgroundColor: '#FFF3E0',
  },
  pharmacyInfo: {
    marginTop: theme.spacing.sm,
  },
  pharmacyText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  notes: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: theme.spacing.sm,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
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