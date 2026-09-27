import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

/** Tap-to-reveal helper text. Long-press equivalent for sighted touch users; content also available inline for AT via accessibilityHint. */
export function Tooltip({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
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

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    bubble: {
      marginTop: 6,
      backgroundColor: c.overlay,
      borderWidth: 1,
      borderColor: c.borderDefault,
      borderRadius: radius.sm,
      paddingHorizontal: 10,
      paddingVertical: 8,
      maxWidth: 240,
    },
    text: { color: c.ink, fontSize: 12, lineHeight: 17 },
  });
}
