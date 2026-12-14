import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface TaskInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onAddTask: () => void;
  loading: boolean;
}

export const TaskInput: React.FC<TaskInputProps> = ({
  value,
  onChangeText,
  onAddTask,
  loading,
}) => {
  return (
    <View style={styles.taskInputRow}>
      <TextInput
        style={styles.taskInput}
        placeholder="Add a new study note or task..."
        placeholderTextColor="#8E8E93"
        value={value}
        onChangeText={onChangeText}
      />
      <TouchableOpacity onPress={onAddTask} disabled={loading}>
        <LinearGradient
          colors={['#00C6FF', '#7F00FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.addTaskBtn}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" size="small" />
          ) : (
            <Ionicons name="add" size={24} color="#FFF" />
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  taskInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  taskInput: {
    flex: 1,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1F2937',
    marginRight: 10,
  },
  addTaskBtn: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
});