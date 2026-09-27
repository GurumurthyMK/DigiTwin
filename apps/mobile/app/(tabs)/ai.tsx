import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Sparkles } from 'lucide-react-native';
import { UtilityBar } from '@/components/shell/utility-bar';
import { Screen, ScreenHeader } from '@/components/shell/screen';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Enter } from '@/components/motion/entrance';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { radius, spacing, type ThemeColors } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

interface ApiMessage {
  id: number;
  role: 'user' | 'assistant';
  title: string;
  body: string | null;
  bullets: string[];
}

interface Conversation {
  id: number;
  messages: ApiMessage[];
}

const QUICK = [
  { label: 'Explain today', match: ['today', 'plan', 'do'], action: 'explain_plan' },
  { label: 'What should I focus on?', match: ['focus', 'next', 'priority'], action: 'focus_now' },
  { label: 'Explain progress', match: ['progress', 'doing'], action: 'explain_progress' },
  { label: 'Catch me up', match: ['miss', 'catch', 'yesterday'], action: 'catch_up' },
  { label: 'Compress my day', match: ['short', 'compress', 'busy', '45'], action: 'shorten_plan' },
] as const;

function routeQuestion(text: string): (typeof QUICK)[number] | null {
  const lower = text.toLowerCase();
  return QUICK.find((a) => a.match.some((m) => lower.includes(m))) ?? null;
}

const GREETING: ApiMessage = {
  id: 0,
  role: 'assistant',
  title: 'Grounded in your Twin — ask about today, progress, or catching up.',
  body: null,
  bullets: [],
};

export default function AI() {
  const c = useColors();
  const styles = useMemo(() => getStyles(c), [c]);
  const token = useAuth((s) => s.token);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [extras, setExtras] = useState<ApiMessage[]>([]);

  const bootstrap = useQuery({
    queryKey: ['ai-bootstrap'],
    queryFn: async () => {
      const list = await api.get<{ id: number }[]>('/api/v1/ai/conversations', token);
      if (list.length > 0) {
        const full = await api.get<Conversation>(`/api/v1/ai/conversations/${list[0].id}`, token);
        setConversationId(full.id);
        return full;
      }
      const created = await api.post<Conversation>('/api/v1/ai/conversations', { context: 'home', title: 'Mobile session' }, token);
      setConversationId(created.id);
      return { ...created, messages: [] };
    },
  });

  const ask = useMutation({
    mutationFn: async ({ action, minutes }: { action: string; minutes?: number }) => {
      let cid = conversationId;
      if (cid === null) {
        const created = await api.post<Conversation>('/api/v1/ai/conversations', { context: 'home', title: 'Mobile session' }, token);
        cid = created.id;
        setConversationId(cid);
      }
      return api.post(`/api/v1/ai/conversations/${cid}/messages`, { action, ...(minutes ? { minutes } : {}) }, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['ai-bootstrap'] });
      if (conversationId !== null) void queryClient.invalidateQueries({ queryKey: ['ai-conversation', conversationId] });
    },
    onError: (e) => notify({ title: 'Assist failed', description: e instanceof ApiError ? e.message : 'Try again.', tone: 'danger' }),
  });

  const live = useQuery({
    queryKey: ['ai-conversation', conversationId],
    queryFn: () => api.get<Conversation>(`/api/v1/ai/conversations/${conversationId}`, token),
    enabled: conversationId !== null && !ask.isPending,
  });

  const serverMessages = live.data?.messages ?? bootstrap.data?.messages ?? [];
  const shown = [...(serverMessages.length > 0 ? serverMessages : [GREETING]), ...extras];

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || ask.isPending) return;
    setDraft('');
    const routed = routeQuestion(trimmed);
    if (routed) {
      ask.mutate(routed.action === 'shorten_plan' ? { action: 'shorten_plan', minutes: 45 } : { action: routed.action });
    } else {
      const stamp = Date.now();
      setExtras((prev) => [
        ...prev.slice(-5),
        { id: stamp, role: 'user', title: trimmed, body: null, bullets: [] },
        {
          id: stamp + 1,
          role: 'assistant',
          title: 'I work from your state, not open chat',
          body: 'Try: explain today, explain progress, catch me up, or compress my day.',
          bullets: [],
        },
      ]);
    }
  }

  return (
    <Screen>
      <UtilityBar />
      <ScreenHeader
        eyebrow="Intelligence layer"
        title="AI Assistant"
        description="Grounded answers from your plan and Twin. Sessions persist."
      />
      <Enter>
        <Card>
          <View style={styles.thread} accessibilityRole="list" accessibilityLabel="Conversation">
            {bootstrap.isLoading && <Text style={styles.meta}>Opening session…</Text>}
            {shown.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={[styles.msgRow, styles.mine]}>
                  <View style={[styles.bubble, styles.user]}>
                    <Text style={[styles.text, styles.userText]}>{m.title}</Text>
                  </View>
                </View>
              ) : (
                <View key={m.id} style={styles.msgRow}>
                  <Avatar name="DigiTwin AI" size={30} />
                  <View style={[styles.bubble, styles.ai]}>
                    <Text style={[styles.text, styles.strong]}>{m.title}</Text>
                    {m.body ? <Text style={styles.text}>{m.body}</Text> : null}
                    {m.bullets.map((b, i) => (
                      <Text key={i} style={styles.text}>· {b}</Text>
                    ))}
                  </View>
                </View>
              ),
            )}
            {bootstrap.isError && (
              <Text style={styles.meta}>
                Couldn’t open the session.{' '}
                <Text style={styles.retry} onPress={() => bootstrap.refetch()}>Try again</Text>
              </Text>
            )}
            {ask.isPending && (
              <View style={styles.msgRow}>
                <Avatar name="DigiTwin AI" size={30} />
                <ActivityIndicator color={c.brand} />
              </View>
            )}
          </View>
          <View style={styles.chips}>
            {QUICK.map((s) => (
              <Pressable
                key={s.label}
                accessibilityRole="button"
                accessibilityLabel={s.label}
                onPress={() => send(s.label)}
                style={styles.chip}
              >
                <Sparkles size={11} color={c.muted} />
                <Text style={styles.chipText}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={() => send(draft)}
              placeholder="Ask about today, progress, catching up…"
              placeholderTextColor={c.faint}
              style={styles.input}
              accessibilityLabel="Ask DigiTwin"
              returnKeyType="send"
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Send message" onPress={() => send(draft)} style={styles.send}>
              <Send size={16} color="#fff" />
            </Pressable>
          </View>
        </Card>
      </Enter>
    </Screen>
  );
}

const getStyles = (c: ThemeColors) => StyleSheet.create({
  thread: { gap: 12 },
  meta: { color: c.faint, fontSize: 12 },
  retry: { color: c.brandText, fontWeight: '600' },
  msgRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  mine: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
  ai: { backgroundColor: c.wash, borderTopLeftRadius: 4, borderWidth: 1, borderColor: c.borderSubtle },
  user: { backgroundColor: c.brand, borderTopRightRadius: 4 },
  text: { color: c.ink, fontSize: 13.5, lineHeight: 20 },
  strong: { fontWeight: '600' },
  userText: { color: '#fff' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.lg },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: c.borderDefault, borderRadius: radius.full, paddingHorizontal: 11, paddingVertical: 7 },
  chipText: { color: c.muted, fontSize: 12 },
  composer: { flexDirection: 'row', gap: 8, marginTop: spacing.lg },
  input: {
    flex: 1,
    height: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.borderDefault,
    backgroundColor: c.wash,
    paddingHorizontal: spacing.lg,
    color: c.ink,
    fontSize: 14,
  },
  send: { width: 46, height: 46, borderRadius: radius.lg, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' },
});
