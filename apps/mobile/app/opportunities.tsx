import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Enter } from '@/components/motion/entrance';
import { opportunities } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

export default function Opportunities() {
  return (
    <Screen>
      <BackHeader title="Opportunities" />
      <Text style={styles.eyebrow}>Matched to your Twin</Text>
      <Text style={styles.title}>Recommended for you</Text>
      <Text style={styles.desc}>Live matching arrives in Phase 5.</Text>
      <View style={styles.list}>
        {opportunities.map((o, i) => (
          <Enter key={o.id} delay={i * 60}>
            <Card>
              <Badge tone={o.match >= 85 ? 'success' : 'brand'} label={`${o.match}% match`} />
              <CardTitle>{o.title}</CardTitle>
              <CardDescription>{o.meta}</CardDescription>
              <Text style={styles.gap}>Gap to close: {o.gap}</Text>
              <View style={styles.cta}>
                <Button title="View details" size="sm" />
                <Button title="Save" size="sm" variant="secondary" />
              </View>
            </Card>
          </Enter>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.accent, fontSize: 11.5, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '700', marginTop: 6 },
  desc: { color: colors.muted, fontSize: 13.5, marginTop: 6, marginBottom: spacing.lg },
  list: { gap: spacing.md },
  gap: { color: colors.muted, fontSize: 12.5, marginTop: 8 },
  cta: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
});
