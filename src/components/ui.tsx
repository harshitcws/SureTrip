import React from 'react';
import {
  Modal,
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors, shadow} from '../theme/colors';

export function Screen({
  children,
  padded = true,
}: {
  children: React.ReactNode;
  padded?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const topPadding = insets.top + (padded ? 16 : 8);

  return (
    <View
      style={[
        styles.screen,
        padded && styles.padded,
        // Safe-area insets are device/runtime values, so this style must stay dynamic.
        // eslint-disable-next-line react-native/no-inline-styles
        {paddingTop: topPadding, paddingBottom: padded ? insets.bottom + 12 : 0},
      ]}>
      {children}
    </View>
  );
}

export function Header({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.iconButton}>
          <Text style={styles.iconText}>‹</Text>
        </Pressable>
      ) : (
        <View style={styles.iconSpace} />
      )}
      <View style={styles.headerCenter}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PrimaryButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.primaryButton}>
      <Text style={styles.primaryText}>{title}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldIcon}>{icon}</Text>
      <View>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>{value}</Text>
      </View>
    </View>
  );
}

export function Pill({
  label,
  tone = 'blue',
}: {
  label: string;
  tone?: 'blue' | 'green' | 'orange' | 'red' | 'gray';
}) {
  return (
    <View style={[styles.pill, styles[`${tone}Pill`]]}>
      <Text style={[styles.pillText, styles[`${tone}Text`]]}>{label}</Text>
    </View>
  );
}

export function SearchInput({
  placeholder,
  value,
  onChangeText,
  keyboardType = 'default',
  icon,
}: {
  placeholder: string;
  value: string;
  onChangeText?: (value: string) => void;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'number-pad';
  icon?: ImageSourcePropType;
}) {
  return (
    <View style={styles.iconInput}>
      {icon ? <Image source={icon} style={styles.inputIcon} /> : null}
      <TextInput
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        editable={Boolean(onChangeText)}
        keyboardType={keyboardType}
        style={styles.input}
        placeholderTextColor={colors.muted}
      />
    </View>
  );
}

const formatDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const parseDate = (value: string) => {
  const match = value.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) {
    return undefined;
  }

  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return Number.isNaN(date.getTime()) ? undefined : date;
};

const monthTitle = (date: Date) =>
  date.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'});

const calendarDays = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days: (number | null)[] = Array.from({length: firstDay}, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push(day);
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
};

export function DatePickerField({
  placeholder,
  value,
  onChangeText,
  icon,
}: {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  icon?: ImageSourcePropType;
}) {
  const selectedDate = parseDate(value);
  const [open, setOpen] = React.useState(false);
  const [visibleMonth, setVisibleMonth] = React.useState(
    () => selectedDate ?? new Date(),
  );
  const days = calendarDays(visibleMonth);

  React.useEffect(() => {
    if (selectedDate) {
      setVisibleMonth(selectedDate);
    }
  }, [selectedDate?.getTime()]);

  const shiftMonth = (amount: number) => {
    setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  };

  const selectDay = (day: number) => {
    onChangeText(formatDate(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day)));
    setOpen(false);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={styles.dateInput}>
        {icon ? <Image source={icon} style={styles.inputIcon} /> : null}
        <View>
          <Text style={value ? styles.dateValue : styles.datePlaceholder}>
            {value || placeholder}
          </Text>
          <Text style={styles.dateHint}>DD-MM-YYYY</Text>
        </View>
      </Pressable>
      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.calendarSheet}>
            <View style={styles.calendarHeader}>
              <Pressable accessibilityRole="button" onPress={() => shiftMonth(-1)} style={styles.monthButton}>
                <Text style={styles.monthButtonText}>{'<'}</Text>
              </Pressable>
              <Text style={styles.calendarTitle}>{monthTitle(visibleMonth)}</Text>
              <Pressable accessibilityRole="button" onPress={() => shiftMonth(1)} style={styles.monthButton}>
                <Text style={styles.monthButtonText}>{'>'}</Text>
              </Pressable>
            </View>
            <View style={styles.calendarGrid}>
            <View style={styles.weekRow}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekDay}>{day}</Text>
              ))}
            </View>
            <View style={styles.daysGrid}>
              {days.map((day, index) => {
                const active = Boolean(
                  day &&
                  selectedDate &&
                  selectedDate.getFullYear() === visibleMonth.getFullYear() &&
                  selectedDate.getMonth() === visibleMonth.getMonth() &&
                  selectedDate.getDate() === day,
                );

                return (
                  <Pressable
                    key={`${day ?? 'blank'}-${index}`}
                    accessibilityRole={day ? 'button' : undefined}
                    disabled={!day}
                    onPress={() => day && selectDay(day)}
                    style={[styles.dayCell, active && styles.activeDayCell]}>
                    <Text style={[styles.dayText, active && styles.activeDayText]}>
                      {day ?? ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            </View>
            <View style={styles.calendarActions}>
              <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChangeText(formatDate(new Date()));
                  setOpen(false);
                }}
                style={styles.todayButton}>
                <Text style={styles.todayText}>Today</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.soft},
  padded: {paddingHorizontal: 20},
  header: {
    minHeight: 64,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingHorizontal: 10,
  },
  headerCenter: {alignItems: 'center', flex: 1},
  headerTitle: {fontSize: 16, fontWeight: '800', color: colors.ink},
  headerSubtitle: {fontSize: 12, color: colors.muted, marginTop: 3},
  headerRight: {width: 44, alignItems: 'flex-end'},
  iconButton: {height: 40, width: 40, alignItems: 'center', justifyContent: 'center'},
  iconSpace: {width: 40},
  iconText: {fontSize: 28, color: colors.ink, lineHeight: 30},
  card: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow,
  },
  primaryButton: {
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {color: colors.surface, fontWeight: '800', fontSize: 14},
  field: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  fieldIcon: {fontSize: 18, color: colors.blue, width: 24, textAlign: 'center'},
  fieldLabel: {fontSize: 11, color: colors.muted},
  fieldValue: {fontSize: 14, color: colors.ink, fontWeight: '700', marginTop: 2},
  pill: {borderRadius: 7, paddingHorizontal: 10, paddingVertical: 7, alignItems: 'center'},
  pillText: {fontSize: 12, fontWeight: '800'},
  bluePill: {backgroundColor: colors.sky},
  greenPill: {backgroundColor: '#EAF9F0'},
  orangePill: {backgroundColor: '#FFF4E8'},
  redPill: {backgroundColor: '#FEEEEE'},
  grayPill: {backgroundColor: colors.soft},
  blueText: {color: colors.blue},
  greenText: {color: colors.green},
  orangeText: {color: colors.orange},
  redText: {color: colors.red},
  grayText: {color: colors.muted},
  input: {
    flex: 1,
    height: 52,
    color: colors.ink,
    fontWeight: '700',
    padding: 0,
  },
  iconInput: {
    height: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inputIcon: {
    width: 22,
    height: 22,
    resizeMode: 'contain',
    tintColor: colors.blue,
  },
  dateInput: {
    minHeight: 54,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateValue: {color: colors.ink, fontWeight: '800', fontSize: 14},
  datePlaceholder: {color: colors.muted, fontWeight: '700', fontSize: 14},
  dateHint: {color: colors.muted, fontSize: 10, marginTop: 3},
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 32, 0.35)',
    justifyContent: 'flex-end',
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  calendarSheet: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 370,
    ...shadow,
  },
  calendarHeader: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  calendarTitle: {fontSize: 16, fontWeight: '900', color: colors.ink},
  monthButton: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthButtonText: {fontSize: 18, fontWeight: '900', color: colors.blue},
  calendarGrid: {alignSelf: 'center', width: 322},
  weekRow: {flexDirection: 'row', marginBottom: 4},
  weekDay: {width: 46, textAlign: 'center', color: colors.muted, fontSize: 12, fontWeight: '800'},
  daysGrid: {flexDirection: 'row', flexWrap: 'wrap', rowGap: 4},
  dayCell: {
    width: 46,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  activeDayCell: {backgroundColor: colors.blue},
  dayText: {fontSize: 14, fontWeight: '800', color: colors.ink},
  activeDayText: {color: colors.surface},
  calendarActions: {flexDirection: 'row', gap: 10, marginTop: 14},
  cancelButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {color: colors.ink, fontWeight: '800'},
  todayButton: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayText: {color: colors.surface, fontWeight: '800'},
});
