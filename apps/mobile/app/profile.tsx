import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Briefcase, ChevronRight, Settings as SettingsIcon } from 'lucide-react-native';
import { Screen } from '@/components/shell/screen';
import { BackHeader } from '@/components/shell/back-header';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Enter } from '@/components/motion/entrance';
import { student } from '@/constants/placeholders';
import { colors, spacing } from '@/constants/tokens';

const rows: [string, string][] = [
  ['University', 'IIT Delhi'],
  ['Degree', 'B.Tech · Computer Science'],
  ['Goal', 'AI Engineer · 10 months'],
  ['Availability', '2h weekdays · evenings'],
];

const links = [
  { href: '/opportunities', label: 'Opportunities', icon: Briefcase },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
] as const;

export default function Profile() {
  return (
    <Screen>
      <BackHeader title="Profile" />
      <Enter>
        <Card>
          <View style={styles.head}>
            <Avatar name={student.name} size={52} />
            <View style={styles.headBody}>
              <Text style={styles.name}>{student.name}</Text>
              <Text style={styles.sub}>CS · Year 2 · Aspiring AI Engineer</Text>
            </View>
          </View>
          <View style={styles.badges}>
            <Badge tone="brand" label="On track" />
            <Badge tone="neutral" label="12-day streak" />
          </View>
          <View style={styles.rows}>
            {rows.map(([k, v]) => (
              <View key={k} style={styles.row}>
                <Text style={styles.k}>{k}</Text>
                <Text style={styles.v}>{v}</Text>
              </View>
            ))}
          </View>
        </Card>
      </Enter>
      <Enter delay={80}>
        <View style={styles.links}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} asChild>
              <Pressable accessibilityRole="button" accessibilityLabel={l.label} style={styles.link}>
                <l.icon size={17} color={colors.muted} />
                <Text style={styles.linkLabel}>{l.label}</Text>
                <ChevronRight size={16} color={colors.faint} />
              </Pressable>
            </Link>
          ))}
        </View>
      </Enter>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  headBody: { flex: 1 },
  name: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  badges: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
  rows: { marginTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.borderSubtle },
  row: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  k: { color: colors.faint, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6 },
  v: { color: colors.ink, fontSize: 13.5, marginTop: 2 },
  links: { marginTop: spacing.lg, gap: 8 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 14,
    padding: spacing.lg,
  },
  linkLabel: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '500' },
});
