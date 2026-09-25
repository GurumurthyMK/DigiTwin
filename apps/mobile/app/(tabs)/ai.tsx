import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send, Sparkles } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Enter } from '@/components/motion/entrance';
import { colors, radius, spacing } from '@/constants/tokens';

const suggestions = [
  'Why is Core ML next?',
  'Only 45 min today?',
  'Explain gradient descent',
];

export default function AI() {
  const [draft, setDraft] = useState('');
  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Intelligence layer"
        title="AI Assistant"
        description="Live conversations arrive in later phases."
      />
      <Enter>
        <Card>
          <View style={styles.thread}>
            <View style={styles.msgRow}>
              <Avatar name="DigiTwin AI" size={30} />
              <View style={[styles.bubble, styles.ai]}>
                <Text style={styles.text}>Evening, Aarav. Continue gradient descent (55 min), or compress today into 45 minutes?</Text>
              </View>
            </View>
            <View style={[styles.msgRow, styles.mine]}>
              <View style={[styles.bubble, styles.user]}>
                <Text style={[styles.text, styles.userText]}>I only have 45 minutes today.</Text>
              </View>
            </View>
            <View style={styles.msgRow}>
              <Avatar name="DigiTwin AI" size={30} />
              <View style={[styles.bubble, styles.ai]}>
                <Text style={styles.text}>Done — practice trimmed, SQL moved to tomorrow. Streak intact.</Text>
              </View>
            </View>
          </View>
          <View style={styles.chips}>
            {suggestions.map((s) => (
              <View key={s} style={styles.chip}>
                <Sparkles size={11} color={colors.muted} />
                <Text style={styles.chipText}>{s}</Text>
              </View>
            ))}
          </View>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Ask about your plan…"
              placeholderTextColor={colors.faint}
              style={styles.input}
              accessibilityLabel="Ask DigiTwin"
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Send message" style={styles.send}>
              <Send size={16} color="#fff" />
            </Pressable>
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  thread: { gap: 12 },
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  mine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  ai: { backgroundColor: 'rgba(255,255,255,0.05)', borderTopLeftRadius: 4, borderWidth: 1, borderColor: colors.borderSubtle },
  user: { backgroundColor: colors.brand, borderTopRightRadius: 4 },
  text: { color: colors.ink, fontSize: 13.5, lineHeight: 20 },
  userText: { color: '#fff' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.borderDefault, borderRadius: radius.full, paddingHorizontal: 11, paddingVertical: 7 },
  chipText: { color: colors.muted, fontSize: 12 },
  composer: { flexDirection: 'row', gap: 8, marginTop: spacing.lg },
  input: {
    flex: 1,
    height: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderDefault,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: spacing.lg,
    color: colors.ink,
    fontSize: 14,
  },
  send: { width: 46, height: 46, borderRadius: radius.lg, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
});
