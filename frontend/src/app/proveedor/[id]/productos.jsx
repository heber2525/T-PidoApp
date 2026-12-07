import { StyleSheet, Text, View } from 'react-native';

export default function Productos() {
  return (
    <View style={styles.container}>
      <Text>PRODUCTOS</Text>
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
