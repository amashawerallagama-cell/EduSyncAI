import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { displayAbbreviation, scoreName, searchNames } from '../../utils/nameSearch';

interface SearchableSelectProps {
  /** Title of the picker sheet, e.g. "Select University". */
  title: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accentColor?: string;
}

/**
 * Dropdown field with a search box. Typing a full word, part of a name or the
 * first letters of its words (e.g. "RUSL", "FMS") suggests the full name.
 */
export function SearchableSelect({
  title,
  value,
  options,
  onSelect,
  placeholder = 'Select…',
  searchPlaceholder = 'Search or type initials (e.g. RUSL)',
  disabled = false,
  style,
  accentColor = '#7C3AED',
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const isDisabled = disabled || options.length === 0;

  return (
    <>
      <View style={[styles.field, isDisabled && styles.fieldDisabled, style]}>
        <TouchableOpacity
          style={styles.fieldMain}
          onPress={() => setOpen(true)}
          disabled={isDisabled}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${value || placeholder}`}
        >
          <Text
            style={[styles.fieldText, !value && styles.fieldPlaceholder]}
            numberOfLines={2}
          >
            {value || placeholder}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#6B6A8A" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.searchBtn, { backgroundColor: accentColor }]}
          onPress={() => setOpen(true)}
          disabled={isDisabled}
          accessibilityRole="button"
          accessibilityLabel={`Search ${title}`}
        >
          <Ionicons name="search" size={17} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {open ? (
        <SearchSheet
          title={title}
          value={value}
          options={options}
          searchPlaceholder={searchPlaceholder}
          accentColor={accentColor}
          onClose={() => setOpen(false)}
          onSelect={(next) => {
            setOpen(false);
            if (next !== value) onSelect(next);
          }}
        />
      ) : null}
    </>
  );
}

function SearchSheet({
  title,
  value,
  options,
  searchPlaceholder,
  accentColor,
  onClose,
  onSelect,
}: {
  title: string;
  value: string;
  options: string[];
  searchPlaceholder: string;
  accentColor: string;
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchNames(options, query), [options, query]);
  const showAbbreviation = query.trim().length >= 2;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <TouchableOpacity onPress={onClose} hitSlop={8} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color="#6B6A8A" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color="#8B89A8" />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder={searchPlaceholder}
                placeholderTextColor="#A3A1BF"
                autoFocus
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                onSubmitEditing={() => {
                  if (results.length > 0) onSelect(results[0]);
                }}
              />
              {query ? (
                <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color="#A3A1BF" />
                </TouchableOpacity>
              ) : null}
            </View>

            {query.trim() ? (
              <Text style={styles.resultCount}>
                {results.length === 0
                  ? 'No matches. Try the full name or its initials.'
                  : `${results.length} suggestion${results.length === 1 ? '' : 's'}`}
              </Text>
            ) : null}

            <FlatList
              data={results}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              renderItem={({ item, index }) => {
                const selected = item === value;
                const abbreviation = displayAbbreviation(item);
                const matchedByInitials =
                  showAbbreviation && abbreviation && scoreName(item, query) >= 85;
                return (
                  <TouchableOpacity
                    style={[
                      styles.option,
                      selected && { borderColor: accentColor, backgroundColor: '#F3EEFF' },
                      index === 0 && query.trim() && !selected && styles.optionTop,
                    ]}
                    onPress={() => onSelect(item)}
                  >
                    <Text
                      style={[styles.optionText, selected && { color: accentColor, fontWeight: '700' }]}
                    >
                      {item}
                    </Text>
                    {matchedByInitials ? (
                      <Text style={[styles.abbrBadge, { color: accentColor }]}>{abbreviation}</Text>
                    ) : null}
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={20} color={accentColor} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9E4F7',
    borderRadius: 14,
    backgroundColor: '#FAF9FF',
    paddingLeft: 13,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 8,
    gap: 8,
  },
  fieldDisabled: { opacity: 0.55 },
  fieldMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  fieldText: { flex: 1, fontSize: 13, color: '#2E2A5E', fontWeight: '600' },
  fieldPlaceholder: { color: '#A3A1BF', fontWeight: '400' },
  searchBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,12,41,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    paddingBottom: 28,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: '#1E1B4B' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: '#FAF9FF',
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14, color: '#1E1B4B' },
  resultCount: { fontSize: 12, color: '#6B6A8A', marginTop: 8 },
  list: { marginTop: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginBottom: 8,
    backgroundColor: '#FAF9FF',
  },
  optionTop: { borderColor: '#C4B5FD' },
  optionText: { flex: 1, fontSize: 13, color: '#2E2A5E' },
  abbrBadge: {
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: '#EDE4FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
});
