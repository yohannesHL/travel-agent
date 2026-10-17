import { ApiError } from '@travel/api-client';
import { colors } from '@travel/design-tokens';
import { errorKeys } from '@travel/i18n';
import type { ReactNode, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function Screen({
  children,
  scrollRef,
}: {
  children: ReactNode;
  scrollRef?: Ref<ScrollView>;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right']}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.screen}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Title({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.title}>
      {children}
    </Text>
  );
}
export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}
export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.buttonText, secondary && { color: colors.ink }]}>{title}</Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, props.multiline && { minHeight: 120, textAlignVertical: 'top' }]}
        {...props}
      />
    </View>
  );
}
export function ErrorMessage({ error }: { error: unknown }) {
  const { t } = useTranslation();
  return error ? (
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
      {t(error instanceof ApiError ? (errorKeys[error.code] ?? 'genericError') : 'genericError')}
    </Text>
  ) : null;
}
export function Loading() {
  const { t } = useTranslation();
  return (
    <ActivityIndicator
      accessibilityLabel={t('loading')}
      size="large"
      color={colors.primary}
      style={{ padding: 30 }}
    />
  );
}
export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  screen: {
    padding: 24,
    paddingBottom: 48,
    gap: 20,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  title: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '500',
    letterSpacing: -1.2,
    color: colors.ink,
  },
  subtitle: { fontSize: 23, fontWeight: '500', color: colors.ink },
  body: { fontSize: 16, lineHeight: 25, color: colors.muted },
  eyebrow: { fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: colors.primary },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 6,
    paddingHorizontal: 20,
    paddingVertical: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  field: { gap: 8 },
  label: { fontSize: 14, color: colors.ink, fontWeight: '500' },
  input: {
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    minHeight: 52,
    fontSize: 16,
    color: colors.ink,
  },
  error: {
    backgroundColor: '#fff0ec',
    color: colors.danger,
    padding: 16,
    fontSize: 15,
    lineHeight: 23,
  },
  card: {
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardBody: { padding: 20, gap: 10 },
  image: { width: '100%', height: 260 },
  row: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  divider: { height: 1, backgroundColor: colors.border },
  small: { fontSize: 12, lineHeight: 19, color: colors.muted },
});
