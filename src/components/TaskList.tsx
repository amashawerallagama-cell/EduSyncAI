import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export interface Task {
  id: string;
  title: string;
  createdAt?: any;
}

interface TaskListProps {
  tasks: Task[];
  onDeleteTask: (id: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({ tasks, onDeleteTask }) => {
  if (tasks.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="document-text-outline" size={48} color="#D1D5DB" />
        <Text style={styles.emptyText}>No tasks yet. Create your first task!</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={tasks}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      renderItem={({ item }) => (
        <View style={styles.taskCard}>
          <View style={styles.taskCardContent}>
            <Ionicons name="checkmark-circle-outline" size={20} color="#007AFF" style={{ marginRight: 10 }} />
            <Text style={styles.taskTitle}>{item.title}</Text>
          </View>
          <TouchableOpacity onPress={() => onDeleteTask(item.id)}>
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  taskCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  taskCardContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  taskTitle: { fontSize: 15, color: '#374151', flex: 1, fontWeight: '500' },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyText: { marginTop: 12, fontSize: 15, color: '#9CA3AF' },
});