import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Card, SegmentedButtons } from 'react-native-paper';
import { executeQuery, executeSelect } from '../services/database';
import { theme } from '../constants/theme';
import { useFocusEffect } from '@react-navigation/native';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen({ navigation }: any) {
  const [period, setPeriod] = useState('week');
  const [refreshing, setRefreshing] = useState(false);
  const [adherenceData, setAdherenceData] = useState<any>({
    taken: 0,
    missed: 0,
    skipped: 0,
  });
  const [medicationStats, setMedicationStats] = useState<any>({
    total: 0,
    active: 0,
    paused: 0,
  });
  const [weeklyData, setWeeklyData] = useState<any[]>([]);

  const loadAnalytics = async () => {
    try {
      console.log('📊 Loading analytics...');
      
      // Adherence data
      const adherenceResult = await executeSelect(`
        SELECT 
          status,
          COUNT(*) as count
        FROM medication_logs
        WHERE created_at >= date('now', '-7 days')
        GROUP BY status
      `);

      const adherenceMap: any = { taken: 0, missed: 0, skipped: 0 };
      adherenceResult.rows._array.forEach((row: any) => {
        adherenceMap[row.status] = row.count;
      });
      setAdherenceData(adherenceMap);

      // Medication stats
      const statsResult = await executeSelect(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as paused
        FROM medications
      `);

      setMedicationStats(statsResult.rows._array[0] || { total: 0, active: 0, paused: 0 });

      // Weekly data
      const weeklyResult = await executeSelect(`
        SELECT 
          DATE(scheduled_time) as date,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken
        FROM medication_logs
        WHERE scheduled_time >= date('now', '-7 days')
        GROUP BY DATE(scheduled_time)
        ORDER BY date
      `);

      setWeeklyData(weeklyResult.rows._array);
      console.log('✅ Analytics loaded');
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  // Auto reload when tab is focused
  useFocusEffect(
    React.useCallback(() => {
      loadAnalytics();
    }, [period])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const total = adherenceData.taken + adherenceData.missed + adherenceData.skipped;
  const adherencePercentage = total > 0 ? Math.round((adherenceData.taken / total) * 100) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Analytics</Text>
        <Text style={styles.headerSubtitle}>Track your medication adherence</Text>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <SegmentedButtons
          value={period}
          onValueChange={(value) => {
            setPeriod(value);
            loadAnalytics();
          }}
          buttons={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' },
          ]}
          style={styles.periodSelector}
        />

        {/* Overall Stats */}
        <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
            <Card.Content style={styles.statContent}>
              <Text style={styles.statNumber}>{medicationStats.total || 0}</Text>
              <Text style={styles.statLabel}>Total Medications</Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statNumber, { color: theme.colors.success }]}>
                {medicationStats.active || 0}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </Card.Content>
          </Card>

          <Card style={styles.statCard}>
            <Card.Content style={styles.statContent}>
              <Text style={[styles.statNumber, { color: theme.colors.warning }]}>
                {medicationStats.paused || 0}
              </Text>
              <Text style={styles.statLabel}>Paused</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Adherence Card */}
        <Card style={styles.chartCard}>
          <Card.Content>
            <Text style={styles.chartTitle}>Overall Adherence</Text>
            <Text style={styles.adherencePercentage}>{adherencePercentage}%</Text>

            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${adherencePercentage}%` }]} />
            </View>

            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <View style={[styles.colorDot, { backgroundColor: '#4CAF50' }]} />
                <Text style={styles.statItemLabel}>Taken</Text>
                <Text style={styles.statItemValue}>{adherenceData.taken}</Text>
              </View>

              <View style={styles.statItem}>
                <View style={[styles.colorDot, { backgroundColor: '#F44336' }]} />
                <Text style={styles.statItemLabel}>Missed</Text>
                <Text style={styles.statItemValue}>{adherenceData.missed}</Text>
              </View>

              <View style={styles.statItem}>
                <View style={[styles.colorDot, { backgroundColor: '#FF9800' }]} />
                <Text style={styles.statItemLabel}>Skipped</Text>
                <Text style={styles.statItemValue}>{adherenceData.skipped}</Text>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Weekly Trend */}
        <Card style={styles.chartCard}>
          <Card.Content>
            <Text style={styles.chartTitle}>7-Day Trend</Text>
            
            {weeklyData.length > 0 ? (
              <View style={styles.weeklyContainer}>
                {weeklyData.map((day: any, index: number) => {
                  const adherence = day.total > 0 
                    ? Math.round((day.taken / day.total) * 100) 
                    : 0;
                  
                  return (
                    <View key={index} style={styles.dayBar}>
                      <View style={styles.barContainer}>
                        <View 
                          style={[
                            styles.bar, 
                            { 
                              height: `${adherence}%`,
                              backgroundColor: adherence >= 80 ? '#4CAF50' : adherence >= 60 ? '#FF9800' : '#F44336'
                            }
                          ]} 
                        />
                      </View>
                      <Text style={styles.dayLabel}>
                        {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </Text>
                      <Text style={styles.percentLabel}>{adherence}%</Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <Text style={styles.noDataText}>No medication logs yet</Text>
                <Text style={styles.noDataSubtext}>
                  Start tracking by marking medications as taken on the Home screen
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Insights */}
        <Card style={styles.insightCard}>
          <Card.Content>
            <Text style={styles.insightTitle}>💡 Insights</Text>
            <Text style={styles.insightText}>
              {total === 0
                ? '📝 No data yet. Start tracking medications to see insights!'
                : adherencePercentage >= 80
                ? '✅ Excellent! You\'re doing great with your medication adherence.'
                : adherencePercentage >= 60
                ? '⚠️ Good progress, but there\'s room for improvement.'
                : '❗ Your adherence needs attention. Try setting more reminders.'}
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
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
  scrollContent: {
    padding: theme.spacing.md,
  },
  periodSelector: {
    marginBottom: theme.spacing.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  statCard: {
    flex: 1,
    elevation: 2,
  },
  statContent: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  chartCard: {
    marginBottom: theme.spacing.lg,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  adherencePercentage: {
    fontSize: 48,
    fontWeight: 'bold',
    color: theme.colors.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  progressBarContainer: {
    height: 20,
    backgroundColor: '#E0E0E0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  progressBar: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: 8,
  },
  statItemLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  statItemValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 4,
  },
  weeklyContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 200,
    paddingVertical: theme.spacing.md,
  },
  dayBar: {
    alignItems: 'center',
    flex: 1,
  },
  barContainer: {
    height: 140,
    width: 30,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
  },
  dayLabel: {
    fontSize: 10,
    marginTop: 8,
  },
  percentLabel: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  noDataContainer: {
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  noDataText: {
    textAlign: 'center',
    color: theme.colors.textSecondary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  noDataSubtext: {
    textAlign: 'center',
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 8,
  },
  insightCard: {
    backgroundColor: '#E3F2FD',
    marginBottom: theme.spacing.xl,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: theme.spacing.sm,
  },
  insightText: {
    fontSize: 14,
    lineHeight: 20,
  },
});