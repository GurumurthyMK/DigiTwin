import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/tokens';
import { IconButton } from './icon-button';

function Shell({
  title,
  onClose,
  children,
  anchored,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  anchored: 'center' | 'bottom';
}) {
  return (
    <Modal visible transparent animationType={anchored === 'bottom' ? 'slide' : 'fade'} onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={`Close ${title}`} />
        <SafeAreaView edges={['bottom']} style={[styles.panel, anchored === 'bottom' ? styles.bottom : styles.center]}>
          {anchored === 'bottom' ? <View style={styles.handle} /> : null}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <IconButton label={`Close ${title}`} onPress={onClose}>
              <X size={16} color={colors.muted} />
            </IconButton>
          </View>
          {children}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function ModalView({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <Shell title={title} onClose={onClose} anchored="center">{children}</Shell>;
}

export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <Shell title={title} onClose={onClose} anchored="bottom">{children}</Shell>;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(7,9,13,0.7)' },
  panel: { backgroundColor: colors.elevated, padding: spacing.xxl, maxHeight: '85%' },
  center: { marginHorizontal: spacing.lg, marginBottom: 'auto', marginTop: 'auto', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.borderDefault },
  bottom: { borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, borderTopWidth: 1, borderTopColor: colors.borderDefault },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'center', marginBottom: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  title: { color: colors.ink, fontSize: 16, fontWeight: '600' },
});
