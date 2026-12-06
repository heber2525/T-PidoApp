import { StyleSheet, Text, View } from 'react-native';

export default function Facturas() {
  return (
    <View style={styles.container}>
      <Text>FACTURAS</Text>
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
