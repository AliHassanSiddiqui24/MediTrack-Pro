import { RefreshControl } from 'react-native';

import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { Card, FAB, Avatar, IconButton } from 'react-native-paper';
import { executeQuery, executeSelect } from '../services/database';
import { theme } from '../constants/theme';
import { Profile } from '../types';

export default function ProfilesScreen({ navigation }: any) {
    const [profiles, setProfiles] = useState<Profile[]>([]);

    const loadProfiles = async () => {
        try {
            const result = await executeSelect('SELECT * FROM profiles ORDER BY created_at DESC');
            setProfiles(result.rows._array);
        } catch (error) {
            console.error('Error loading profiles:', error);
        }
    };
    const deleteProfile = async (id: number) => {
        Alert.alert(
            'Delete Profile',
            'Are you sure you want to delete this profile? All associated medications will also be deleted.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await executeQuery('DELETE FROM profiles WHERE id = ?', [id]);
                            await executeQuery('DELETE FROM medications WHERE profile_id = ?', [id]);
                            loadProfiles();
                        } catch (error) {
                            console.error('Error deleting profile:', error);
                        }
                    },
                },
            ]
        );
    };

    useFocusEffect(
        React.useCallback(() => {
            loadProfiles();
        }, [])
    );

    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadProfiles();
        setRefreshing(false);
    };
    const renderProfile = ({ item }: { item: Profile }) => (
        <Card style={styles.profileCard}>
            <Card.Content>
                <View style={styles.profileHeader}>
                    <Avatar.Text
                        size={60}
                        label={item.name.substring(0, 2).toUpperCase()}
                        style={{ backgroundColor: theme.colors.primary }}
                    />
                    <View style={styles.profileInfo}>
                        <Text style={styles.profileName}>{item.name}</Text>
                        {item.age && <Text style={styles.profileAge}>Age: {item.age}</Text>}
                        {item.relation && (
                            <Text style={styles.profileRelation}>Relation: {item.relation}</Text>
                        )}
                    </View>
                    <IconButton
                        icon="delete"
                        iconColor={theme.colors.error}
                        size={24}
                        onPress={() => deleteProfile(item.id)}
                    />
                </View>
            </Card.Content>
        </Card>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Family Profiles</Text>
                <Text style={styles.headerSubtitle}>
                    Manage medication profiles for family members
                </Text>
            </View>

            {profiles.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No profiles yet</Text>
                    <Text style={styles.emptySubtext}>
                        Add a family member to start tracking medications
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={profiles}
                    renderItem={renderProfile}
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
                label="Add Profile"
                onPress={() => navigation.navigate('AddProfile')}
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
    listContent: {
        padding: theme.spacing.md,
    },
    profileCard: {
        marginBottom: theme.spacing.md,
        elevation: 2,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
    },
    profileInfo: {
        flex: 1,
    },
    profileName: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    profileAge: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginTop: 4,
    },
    profileRelation: {
        fontSize: 14,
        color: theme.colors.secondary,
        marginTop: 2,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.xl,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.textSecondary,
    },
    emptySubtext: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginTop: 8,
        textAlign: 'center',
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 0,
        backgroundColor: theme.colors.primary,
    },
});