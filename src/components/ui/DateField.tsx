import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Formats a local Date as YYYY-MM-DD (no timezone shift). */
export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parses YYYY-MM-DD into a local Date, or null when invalid. */
export function parseIsoDate(value?: string | null): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || '').trim());
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Style applied to the outer field box (use your screen's input style). */
  style?: StyleProp<ViewStyle | TextStyle>;
  placeholderTextColor?: string;
  /** Title shown at the top of the calendar popup. */
  title?: string;
  accentColor?: string;
}

/**
 * Date input that accepts typed YYYY-MM-DD text and also opens a calendar
 * picker from the trailing calendar icon.
 */
export function DateField({
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
  style,
  placeholderTextColor = '#A3A1BF',
  title = 'Select a date',
  accentColor = '#7C3AED',
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const flat = StyleSheet.flatten(style) || {};
  const {
    color,
    fontSize,
    fontWeight,
    fontFamily,
    paddingHorizontal,
    paddingVertical,
    paddingLeft,
    paddingRight,
    paddingTop,
    paddingBottom,
    padding,
    ...boxStyle
  } = flat as TextStyle;

  const textStyle: TextStyle = {
    color: color ?? '#1E1B4B',
    fontSize,
    fontWeight,
    fontFamily,
    paddingHorizontal: paddingHorizontal ?? padding ?? 10,
    paddingVertical: paddingVertical ?? padding ?? 8,
    paddingLeft,
    paddingTop,
    paddingBottom,
  };

  return (
    <>
      <View style={[styles.box, boxStyle]}>
        <TextInput
          style={[styles.input, textStyle]}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <TouchableOpacity
          onPress={() => setOpen(true)}
          style={[styles.iconBtn, { paddingRight: paddingRight ?? 10 }]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open calendar"
        >
          <Ionicons name="calendar-outline" size={20} color={accentColor} />
        </TouchableOpacity>
      </View>

      {open ? (
        <CalendarModal
          title={title}
          value={value}
          accentColor={accentColor}
          onClose={() => setOpen(false)}
          onSelect={(iso) => {
            onChange(iso);
            setOpen(false);
          }}
          onClear={() => {
            onChange('');
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

/** Standalone calendar popup; mount it only while it should be visible. */
export function CalendarModal({
  title,
  value,
  accentColor,
  onClose,
  onSelect,
  onClear,
}: {
  title: string;
  value: string;
  accentColor: string;
  onClose: () => void;
  onSelect: (iso: string) => void;
  onClear: () => void;
}) {
  const selected = parseIsoDate(value);
  const today = new Date();
  const initial = selected ?? today;
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: (number | null)[] = Array(firstWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const isSame = (d: Date | null, day: number) =>
    !!d && d.getFullYear() === viewYear && d.getMonth() === viewMonth && d.getDate() === day;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color="#6B6A8A" />
            </TouchableOpacity>
          </View>

          <View style={styles.monthRow}>
            <TouchableOpacity onPress={() => shiftMonth(-12)} hitSlop={6}>
              <Ionicons name="play-back" size={16} color="#6B6A8A" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => shiftMonth(-1)} hitSlop={6}>
              <Ionicons name="chevron-back" size={22} color={accentColor} />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              {MONTHS[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity onPress={() => shiftMonth(1)} hitSlop={6}>
              <Ionicons name="chevron-forward" size={22} color={accentColor} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => shiftMonth(12)} hitSlop={6}>
              <Ionicons name="play-forward" size={16} color="#6B6A8A" />
            </TouchableOpacity>
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((w, i) => (
              <Text key={`w${i}`} style={styles.weekday}>
                {w}
              </Text>
            ))}
            {cells.map((day, i) => {
              if (day === null) return <View key={`e${i}`} style={styles.cell} />;
              const isSelected = isSame(selected, day);
              const isToday = isSame(today, day);
              return (
                <TouchableOpacity
                  key={`d${i}`}
                  style={styles.cell}
                  onPress={() => onSelect(toIsoDate(new Date(viewYear, viewMonth, day)))}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isToday && { borderWidth: 1, borderColor: accentColor },
                      isSelected && { backgroundColor: accentColor },
                    ]}
                  >
                    <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>
                      {day}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.footer}>
            <TouchableOpacity onPress={onClear}>
              <Text style={styles.footerMuted}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onSelect(toIsoDate(today))}>
              <Text style={[styles.footerAccent, { color: accentColor }]}>Today</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 8,
    backgroundColor: '#FAF9FF',
  },
  input: { flex: 1, minWidth: 0 },
  iconBtn: { paddingLeft: 6, paddingVertical: 6 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,12,41,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    maxWidth: 380,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '800', color: '#1E1B4B' },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#8B89A8',
    paddingVertical: 6,
  },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 14, color: '#2E2A5E', fontWeight: '600' },
  dayTextSelected: { color: '#FFFFFF', fontWeight: '800' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingHorizontal: 6,
  },
  footerMuted: { fontSize: 14, fontWeight: '700', color: '#6B6A8A' },
  footerAccent: { fontSize: 14, fontWeight: '800' },
});
