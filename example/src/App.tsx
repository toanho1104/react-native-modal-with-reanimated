import { Text, View, StyleSheet } from 'react-native';
import { VERSION } from 'react-native-modal-with-reanimated';

const result = VERSION;

export default function App() {
  return (
    <View style={styles.container}>
      <Text>Version: {result}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
