import React, { useCallback, useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, Input, Text } from '../common';
import { fonts, spacing, useTheme } from '../../theme';
import { strings } from '../../constants/strings';

export type ReportSheetProps = {
  visible: boolean;
  /** Bold name in "Tell us what is wrong with …", e.g. "this post", "Q5". */
  label: string;
  placeholder?: string;
  onClose: () => void;
  /** Send the report; resolve to close the sheet, reject to keep it open. */
  onSubmit: (reason: string) => Promise<unknown>;
};

/**
 * Report form on a bottom sheet — same content as the web ReportModal:
 * Cancel · "Report" header, a hint, a free-text reason and "Submit report"
 * (enabled once something is typed).
 */
export function ReportSheet({
  visible,
  label,
  placeholder = strings.report.placeholder,
  onClose,
  onSubmit,
}: ReportSheetProps) {
  const { colors } = useTheme();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fresh form each time it opens.
  useEffect(() => {
    if (visible) {
      setReason('');
      setSubmitting(false);
    }
  }, [visible]);

  const close = useCallback(() => {
    if (submitting) {
      return;
    }
    Keyboard.dismiss();
    onClose();
  }, [submitting, onClose]);

  const submit = useCallback(async () => {
    const text = reason.trim();
    if (!text || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(text);
      Keyboard.dismiss();
      onClose();
    } catch {
      // The caller shows the error; keep the form so the user can retry.
    } finally {
      setSubmitting(false);
    }
  }, [reason, submitting, onSubmit, onClose]);

  return (
    <BottomSheet visible={visible} onClose={close}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          disabled={submitting}
          hitSlop={8}
          style={styles.headerSide}
        >
          <Text style={[styles.cancel, { color: colors.foreground }]}>
            {strings.common.cancel}
          </Text>
        </Pressable>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.foreground }]}
        >
          {strings.report.title}
        </Text>
        <View style={styles.headerSide} />
      </View>

      <Text style={[styles.hint, { color: colors.muted }]}>
        {strings.report.hint}
        <Text style={[styles.hintStrong, { color: colors.foreground }]}>
          {label}
        </Text>
        .
      </Text>

      <Input
        value={reason}
        onChangeText={setReason}
        placeholder={placeholder}
        accessibilityLabel={strings.report.details}
        multiline
        autoFocus
        editable={!submitting}
        textAlignVertical="top"
        style={styles.input}
      />

      <Button
        title={strings.report.submit}
        onPress={submit}
        loading={submitting}
        disabled={submitting || !reason.trim()}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSide: { minWidth: 64 },
  cancel: { fontFamily: fonts.body.semibold, fontSize: 16 },
  title: { fontFamily: fonts.body.bold, fontSize: 16 },
  hint: { fontFamily: fonts.body.regular, fontSize: 14, lineHeight: 20 },
  hintStrong: { fontFamily: fonts.body.bold },
  input: { minHeight: 120, paddingTop: spacing.md },
});
