import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { ventoColors } from '../../theme';

export default function AppButton({
  label,
  onPress,
  mode = 'contained',
  loading = false,
  disabled = false,
  icon,
  style,
  contentStyle,
  testID,
}) {
  return (
    <Button
      mode={mode}
      onPress={onPress}
      loading={loading}
      disabled={disabled || loading}
      icon={icon}
      style={[styles.button, style]}
      contentStyle={[styles.content, contentStyle]}
      labelStyle={styles.label}
      buttonColor={mode === 'contained' ? ventoColors.primary : undefined}
      testID={testID}
    >
      {label}
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 8,
  },
  content: {
    minHeight: 48,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
