import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/tokens';

/** Tap-to-reveal helper text. Long-press equivalent for sighted touch users; content also available inline for AT via accessibilityHint. */
export function Tooltip({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPress={() => setVisible((v) => !v)}
      >
        {children}
      </Pressable>
      {visible ? (
        <View style={styles.bubble}>
          <Text style={styles.text}>{hint}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    marginTop: 6,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    maxWidth: 240,
  },
  text: { color: colors.ink, fontSize: 12, lineHeight: 17 },
});

export function Spacer({ h = spacing.lg }: { h?: number }) {
  return <View style={{ height: h }} />;
}
