import { StyleSheet, View } from 'react-native';

interface Props {
  /** Use "light" on gradient surfaces, "brand" on light backgrounds. */
  tone?: 'light' | 'brand';
}

/**
 * Soft decorative circles that add depth to gradient hero sections.
 * Purely visual: ignores touches and fills its parent absolutely.
 */
export function DecorBlobs({ tone = 'light' }: Props) {
  const a = tone === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(124,58,237,0.12)';
  const b = tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(236,72,153,0.10)';
  const c = tone === 'light' ? 'rgba(255,255,255,0.08)' : 'rgba(79,70,229,0.10)';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.blob, styles.one, { backgroundColor: a }]} />
      <View style={[styles.blob, styles.two, { backgroundColor: b }]} />
      <View style={[styles.blob, styles.three, { backgroundColor: c }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    borderRadius: 999,
  },
  one: {
    width: 180,
    height: 180,
    top: -70,
    right: -50,
  },
  two: {
    width: 120,
    height: 120,
    bottom: -50,
    left: -30,
  },
  three: {
    width: 64,
    height: 64,
    top: 24,
    right: 110,
  },
});
