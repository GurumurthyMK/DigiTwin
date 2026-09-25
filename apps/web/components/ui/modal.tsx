'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { IconButton } from './icon-button';

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal forceMount>
        <AnimatePresence>
          {open && (
            <Dialog.Overlay key="overlay" asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[rgba(7,9,13,0.72)] backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.2 }}
              />
            </Dialog.Overlay>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {open && (
            <Dialog.Content key="content" asChild forceMount onOpenAutoFocus={(e) => e.preventDefault()}>
              <motion.div
                role="dialog"
                aria-modal="true"
                className={cn(
                  'fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-[#171B24] p-6 shadow-[0_16px_48px_rgba(0,0,0,0.5)]',
                  wide ? 'max-w-2xl' : 'max-w-md',
                )}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <Dialog.Title className="text-[16px] font-semibold text-[#F2F4F8]">{title}</Dialog.Title>
                    {description && <Dialog.Description className="mt-1 text-[13px] text-[#9AA3B2]">{description}</Dialog.Description>}
                  </div>
                  <Dialog.Close asChild>
                    <IconButton label="Close dialog" size="sm">
                      <X />
                    </IconButton>
                  </Dialog.Close>
                </div>
                {children}
              </motion.div>
            </Dialog.Content>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** BottomSheet: bottom-anchored dialog on small screens, centered modal on desktop. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal forceMount>
        <AnimatePresence>
          {open && (
            <Dialog.Overlay key="ov" asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[rgba(7,9,13,0.72)] backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.2 }}
              />
            </Dialog.Overlay>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {open && (
            <Dialog.Content key="ct" asChild forceMount>
              <motion.div
                role="dialog"
                aria-modal="true"
                className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-white/10 bg-[#171B24] p-6 sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100vw-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 48 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: 32 }}
                transition={{ duration: reduce ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 sm:hidden" aria-hidden />
                <div className="mb-4 flex items-start justify-between gap-4">
                  <Dialog.Title className="text-[16px] font-semibold text-[#F2F4F8]">{title}</Dialog.Title>
                  <Dialog.Close asChild>
                    <IconButton label="Close sheet" size="sm">
                      <X />
                    </IconButton>
                  </Dialog.Close>
                </div>
                {children}
              </motion.div>
            </Dialog.Content>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Demo trigger used by the design-system showcase. Not business logic. */
export function ModalDemoButton({ sheet = false }: { sheet?: boolean }) {
  const [open, setOpen] = useState(false);
  const Trigger = sheet ? BottomSheet : Modal;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-[13px] font-medium text-[#B9B0FF] hover:text-white"
      >
        Preview {sheet ? 'sheet' : 'modal'}
      </button>
      <Trigger open={open} onOpenChange={setOpen} title={sheet ? 'Example sheet' : 'Example modal'} description="Motion, focus and safe-area behavior placeholder.">
        <p className="text-sm text-[#9AA3B2]">This is a structural placeholder for Phase 1. No business logic lives here.</p>
      </Trigger>
    </>
  );
}
