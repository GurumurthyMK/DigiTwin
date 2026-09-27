import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react-native';
import { radius, spacing } from '@/constants/tokens';
import { useColors } from '@/lib/theme';

type Tone = 'success' | 'info' | 'warning' | 'danger';

interface Toast {
  id: number;
  title: string;
  description?: string;
  tone: Tone;
}

const Ctx = createContext<{ notify: (t: Omit<Toast, 'id'>) => void }>({ notify: () => {} });
export const useToast = () => useContext(Ctx);

const icons = { success: CheckCircle2, info: Info, warning: TriangleAlert, danger: TriangleAlert } as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const id = useRef(1);
  const insets = useSafeAreaInsets();

  const notify = useCallback((t: Omit<Toast, 'id'>) => {
    const toast = { ...t, id: id.current++ };
    setToasts((prev) => [...prev.slice(-2), toast]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== toast.id)), 4000);
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <View style={[styles.host, { bottom: insets.bottom + 96 }]} pointerEvents="box-none" accessibilityLiveRegion="polite">
        {toasts.map((t) => {
          const Icon = icons[t.tone];
          return (
            <Animated.View key={t.id} style={styles.toast}>
              <Icon size={16} color={c.ink} />
              <View style={styles.body}>
                <Text style={styles.title}>{t.title}</Text>
                {t.description ? <Text style={styles.desc}>{t.description}</Text> : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss notification"
                onPress={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                hitSlop={8}
              >
                <X size={14} color={c.faint} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </Ctx.Provider>
  );
}

function makeStyles(c: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    host: { position: 'absolute', left: spacing.lg, right: spacing.lg, gap: 8 },
    toast: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: c.overlay,
      borderWidth: 1,
      borderColor: c.borderDefault,
      borderRadius: radius.lg,
      padding: 14,
    },
    body: { flex: 1 },
    title: { color: c.ink, fontSize: 13, fontWeight: '600' },
    desc: { color: c.muted, fontSize: 12, marginTop: 2 },
  });
}
