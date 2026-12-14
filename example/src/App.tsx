import { useRef } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { Easing } from 'react-native-reanimated';
import {
  ReanimatedModal,
  useReanimatedModal,
  type ModalAnimation,
  type ReanimatedModalRef,
} from 'react-native-modal-with-reanimated';

function HookDemo({
  animation,
  title = `Hook: ${animation}`,
}: {
  animation: ModalAnimation;
  title?: string;
}) {
  const modal = useReanimatedModal();
  return (
    <>
      <Button title={title} onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation={animation}>
        <View style={styles.card}>
          <Text>{animation} animation</Text>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </>
  );
}

function FormDemo() {
  const modal = useReanimatedModal();
  return (
    <>
      <Button title="Form" onPress={modal.open} />
      <ReanimatedModal {...modal.props} animation="slide">
        <View style={styles.formWrap}>
          <View style={styles.card}>
            <Text>Form (keyboard avoidance)</Text>
            <TextInput placeholder="Type here" style={styles.input} />
            <Button title="Close" onPress={modal.close} />
          </View>
        </View>
      </ReanimatedModal>
    </>
  );
}

function EasingDemo() {
  const modal = useReanimatedModal();
  return (
    <>
      <Button title="Easing: linear" onPress={modal.open} />
      <ReanimatedModal
        {...modal.props}
        animation="slide"
        duration={600}
        easing={Easing.linear}
      >
        <View style={styles.card}>
          <Text>Linear easing, 600 ms</Text>
          <Button title="Close" onPress={modal.close} />
        </View>
      </ReanimatedModal>
    </>
  );
}

export default function App() {
  const ref = useRef<ReanimatedModalRef>(null);
  const custom = useReanimatedModal();

  return (
    <View style={styles.container}>
      <HookDemo animation="fade" />
      <HookDemo animation="slide" />
      <HookDemo animation="scale" />
      <HookDemo animation="bounce" title="Bounce" />
      <FormDemo />
      <EasingDemo />
      <Button title="Ref" onPress={() => ref.current?.open()} />
      <ReanimatedModal ref={ref} animation="scale">
        <View style={styles.card}>
          <Text>Opened with a ref</Text>
          <Button title="Close" onPress={() => ref.current?.close()} />
        </View>
      </ReanimatedModal>
      <Button title="Custom backdrop" onPress={custom.open} />
      <ReanimatedModal
        {...custom.props}
        renderBackdrop={() => <View style={styles.tint} />}
      >
        <View style={styles.card}>
          <Text>Tinted backdrop</Text>
          <Button title="Close" onPress={custom.close} />
        </View>
      </ReanimatedModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  card: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 12,
    gap: 12,
  },
  formWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    alignSelf: 'stretch',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 8,
  },
  tint: {
    flex: 1,
    backgroundColor: 'rgba(40,60,120,0.55)',
  },
});
