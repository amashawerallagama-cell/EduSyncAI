import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ComponentProps, ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientButton } from '@/components/ui/GradientButton';
import { Brand, Gradients } from '@/constants/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

interface SignupStepLayoutProps {
  step: number;
  totalSteps: number;
  icon: IconName;
  title: string;
  /** Friendly instruction shown under the title, e.g. "Please select…". */
  guide: string;
  onBack: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  primaryLoading?: boolean;
  primaryDisabled?: boolean;
  /** Optional hint shown above the button when it is disabled. */
  disabledHint?: string;
  /** Selections made in earlier steps, shown as small chips. */
  summary?: string[];
  /** Animated style for the step content (fade / slide between steps). */
  contentStyle?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  children: ReactNode;
}

/** Full-screen sign-up step: gradient header with progress + guide, content, sticky button. */
export function SignupStepLayout({
  step,
  totalSteps,
  icon,
  title,
  guide,
  onBack,
  primaryLabel,
  onPrimary,
  primaryLoading = false,
  primaryDisabled = false,
  disabledHint,
  summary,
  contentStyle,
  children,
}: SignupStepLayoutProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // While typing, shrink the header and scroll the focused field into view so
  // the keyboard never covers what the student is typing.
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardOpen(true);
      clearTimeout(scrollTimer);
      // Wait for the header to collapse and the view to resize, then scroll.
      scrollTimer = setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput() as any;
        const inner = (scrollRef.current as any)?.getInnerViewRef?.();
        if (!input || !inner) return;
        try {
          input.measureLayout(
            inner,
            (_x: number, y: number) => {
              scrollRef.current?.scrollTo({ y: Math.max(0, y - 70), animated: true });
            },
            () => undefined
          );
        } catch {
          // measuring can fail if the field unmounted; nothing to scroll then
        }
      }, 250);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      clearTimeout(scrollTimer);
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      // Android apps are edge-to-edge in this SDK, so the window no longer resizes
      // for the keyboard by itself: pad on both platforms.
      behavior="padding"
    >
      <LinearGradient
        colors={Gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 10 }]}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.stepCount}>
            Step {step} of {totalSteps}
          </Text>
          <View style={styles.backBtnSpacer} />
        </View>

        <View style={styles.progressRow}>
          {Array.from({ length: totalSteps }, (_, i) => (
            <View
              key={i}
              style={[styles.progressSegment, i < step && styles.progressSegmentDone]}
            />
          ))}
        </View>

        {keyboardOpen ? (
          <Text style={styles.titleCompact} numberOfLines={1}>
            {title}
          </Text>
        ) : (
          <>
            <View style={styles.titleRow}>
              <View style={styles.titleIcon}>
                <Ionicons name={icon} size={22} color="#FFFFFF" />
              </View>
              <Text style={styles.title}>{title}</Text>
            </View>

            <View style={styles.guideBubble}>
              <Ionicons name="sparkles" size={15} color="#FDE68A" />
              <Text style={styles.guideText}>{guide}</Text>
            </View>
          </>
        )}
      </LinearGradient>

      <View style={styles.sheet}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {summary && summary.filter(Boolean).length > 0 ? (
            <View style={styles.summaryRow}>
              {summary.filter(Boolean).map((item) => (
                <View key={item} style={styles.summaryChip}>
                  <Ionicons name="checkmark-circle" size={13} color={Brand.primary} />
                  <Text style={styles.summaryText} numberOfLines={1}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <Animated.View style={contentStyle}>{children}</Animated.View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            // The home-indicator gap is not needed while the keyboard covers it.
            { paddingBottom: keyboardOpen ? 10 : Math.max(insets.bottom, 12) + 8 },
          ]}
        >
          {primaryDisabled && disabledHint ? (
            <Text style={styles.disabledHint}>{disabledHint}</Text>
          ) : null}
          <GradientButton
            title={primaryLabel}
            onPress={onPrimary}
            loading={primaryLoading}
            disabled={primaryDisabled}
            right={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

interface FieldBlockProps {
  icon: IconName;
  label: string;
  /** Guide line for this field, e.g. "Please select the university you are studying at." */
  hint?: string;
  children: ReactNode;
}

/** A labelled section inside a sign-up step, with its own guide line. */
export function FieldBlock({ icon, label, hint, children }: FieldBlockProps) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldHeader}>
        <View style={styles.fieldIcon}>
          <Ionicons name={icon} size={16} color={Brand.primary} />
        </View>
        <Text style={styles.fieldLabel}>{label}</Text>
      </View>
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 34,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnSpacer: { width: 38 },
  stepCount: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  progressRow: { flexDirection: 'row', gap: 6, marginTop: 16 },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  progressSegmentDone: { backgroundColor: '#FFFFFF' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 },
  titleCompact: { marginTop: 12, fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  titleIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  guideBubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  guideText: { flex: 1, color: '#FFFFFF', fontSize: 13.5, lineHeight: 19, fontWeight: '500' },
  sheet: {
    flex: 1,
    marginTop: -22,
    backgroundColor: Brand.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  sheetContent: { padding: 20, paddingTop: 22, paddingBottom: 28 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    backgroundColor: Brand.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  summaryText: { fontSize: 11.5, fontWeight: '700', color: Brand.primaryDark, flexShrink: 1 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Brand.border,
    backgroundColor: Brand.surface,
  },
  disabledHint: {
    textAlign: 'center',
    fontSize: 12,
    color: Brand.muted,
    marginBottom: 8,
  },
  field: { marginBottom: 22 },
  fieldHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: Brand.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: { fontSize: 15, fontWeight: '800', color: Brand.ink },
  fieldHint: {
    fontSize: 12.5,
    color: Brand.muted,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 10,
  },
});
