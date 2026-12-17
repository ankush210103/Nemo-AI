import { Tabs } from 'expo-router/tabs';
import { NemoTabBar } from '@/components/NemoTabBar';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <NemoTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="money" />
      <Tabs.Screen name="nemo" />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
