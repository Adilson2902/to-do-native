import React from 'react';
import { SafeAreaView, StatusBar } from 'react-native';
import TaskBoard from './TaskBoard';

export default function App() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#101114' }}>
      <StatusBar backgroundColor="#101114" barStyle="light-content" />
      <TaskBoard />
    </SafeAreaView>
  );
}
