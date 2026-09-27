import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/lib/theme';

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[styles.base, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[styles.text, { fontSize: size * 0.34 }]}>{initials}</Text>
    </View>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    base: { backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' },
    text: { color: c.onBrand, fontWeight: '700' },
  });
}
