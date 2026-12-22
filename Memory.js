import { useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from './theme';
import { INTERVALS, isDue, review, shownAt, startStep, STEPS } from './memorize';

const shortDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Verses being learned by heart: the list, and practice that fades the words out step by step.
export default function Memory({ memory, onChange, onRead, onStop, onGo }) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [queue, setQueue] = useState(null); // keys left to practise in this session
  const due = memory.filter((m) => isDue(m));
  const next = [...memory].sort((a, b) => a.due.localeCompare(b.due))[0];

  const practise = (keys) => { onStop(); setQueue(keys); };
  const grade = (m, knew) => {
    onStop();
    onChange(memory.map((x) => (x.key === m.key ? review(x, knew) : x)));
    setQueue((q) => q.slice(1));
  };
  const remove = (m) => Alert.alert(`Stop learning ${m.ref}?`, 'It comes off your memory verses list. The verse stays in your Bible.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => onChange(memory.filter((x) => x.key !== m.key)) },
  ]);
  const current = queue?.length ? memory.find((m) => m.key === queue[0]) : null;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={memory}
        keyExtractor={(m) => m.key}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}
        ListHeaderComponent={memory.length > 0 && (
          <View style={styles.top}>
            {due.length > 0 ? (
              <>
                <Text style={styles.topTitle}>{due.length} verse{due.length > 1 ? 's' : ''} to practise today</Text>
                <Pressable style={styles.btn} onPress={() => practise(due.map((m) => m.key))} accessibilityRole="button">
                  <Text style={styles.btnText}><Icon name="brain" size={17} color="#fff" />  Practise now</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.topTitle}><Icon name="check" size={18} color={c.accent} /> All practised</Text>
                <Text style={styles.muted}>Next practice {next ? shortDate(next.due) : ''}. You can still practise any verse by tapping it.</Text>
              </>
            )}
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="brain" size={40} color={c.accent} />
            <Text style={styles.emptyTitle}>Learn verses by heart</Text>
            <Text style={styles.muted}>Tap a verse in the Bible and choose “Learn by heart”. Lamp brings it back to practise after 1, 2, 4 and 7 days, then less often as you know it.</Text>
          </View>
        }
        renderItem={({ item: m }) => (
          <Pressable style={styles.card} onPress={() => practise([m.key])} onLongPress={() => remove(m)} accessibilityRole="button"
            accessibilityLabel={`${m.ref}. ${isDue(m) ? 'Due today' : `Next ${shortDate(m.due)}`}. Tap to practise, long-press to remove`}>
            <View style={styles.cardHead}>
              <Text style={styles.ref}>{m.ref} <Text style={styles.short}>{m.short}</Text></Text>
              <Text style={[styles.dueText, isDue(m) && { color: c.accent }]}>{isDue(m) ? 'Due today' : `Next ${shortDate(m.due)}`}</Text>
            </View>
            <Text style={styles.text} numberOfLines={2}>{m.text}</Text>
            <View style={styles.dots} accessibilityElementsHidden>
              {INTERVALS.map((_, i) => <View key={i} style={[styles.dot, i < m.box && styles.dotOn]} />)}
            </View>
          </Pressable>
        )}
      />
      {memory.length > 0 && <Text style={styles.hint}>Long-press a verse to remove it</Text>}
      {current && <Practice key={current.key} m={current} left={queue.length} styles={styles} c={c} onRead={onRead} onStop={onStop}
        onGrade={(knew) => grade(current, knew)} onClose={() => { onStop(); setQueue(null); }} onGo={() => { setQueue(null); onGo(current); }} />}
      <Modal visible={queue?.length === 0} transparent animationType="fade" onRequestClose={() => setQueue(null)}>
        <Pressable style={styles.backdrop} onPress={() => setQueue(null)}>
          <View style={[styles.done, { alignItems: 'center' }]}>
            <Icon name="check-circle" size={44} color={c.accent} />
            <Text style={styles.topTitle}>Well done</Text>
            <Text style={[styles.muted, { textAlign: 'center' }]}>That’s all for now. Lamp will bring each verse back when it’s time to practise again.</Text>
            <Pressable style={[styles.btn, { alignSelf: 'stretch' }]} onPress={() => setQueue(null)} accessibilityRole="button"><Text style={styles.btnText}>Done</Text></Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function Practice({ m, left, styles, c, onRead, onStop, onGrade, onClose, onGo }) {
  const [step, setStep] = useState(startStep(m));
  const [shown, setShown] = useState(false); // last step: verse revealed to check yourself
  const last = step === STEPS.length - 1;
  const pick = (i) => { onStop(); setStep(i); setShown(false); };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.page}>
        <View style={styles.head}>
          <Pressable onPress={onClose} style={styles.headBtn} accessibilityRole="button"><Text style={styles.headBtnText}>‹ Back</Text></Pressable>
          <Text style={styles.headTitle}>Practise{left > 1 ? ` · ${left} left` : ''}</Text>
        </View>
        <View style={styles.steps}>
          {STEPS.map((label, i) => (
            <Pressable key={label} onPress={() => pick(i)} style={[styles.step, i === step && styles.stepOn]} accessibilityRole="tab" accessibilityState={{ selected: i === step }}>
              <Text style={[styles.stepText, i === step && styles.stepTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
          <Pressable onPress={onGo} accessibilityRole="link" accessibilityLabel={`${m.ref}. Open in the Bible`}>
            <Text style={styles.bigRef}>{m.ref} <Text style={styles.short}>{m.short} ›</Text></Text>
          </Pressable>
          {last && !shown
            ? <Text style={styles.muted}>Say the verse out loud or in your head, then check yourself.</Text>
            : <Text style={styles.practiceText} accessibilityLabel={last || step === 0 ? m.text : `${STEPS[step]} version of the verse`}>{last ? m.text : shownAt(m.text, step)}</Text>}
          <Pressable onPress={() => onRead([m.ref.replace(':', ', verse ') + '.', m.text])} style={styles.ghost} accessibilityRole="button">
            <Text style={styles.ghostText}><Icon name="volume-high" size={17} color={c.accent} />  Listen</Text>
          </Pressable>
        </ScrollView>
        <View style={styles.bottom}>
          {!last ? (
            <Pressable style={styles.btn} onPress={() => pick(step + 1)} accessibilityRole="button">
              <Text style={styles.btnText}>Next: {STEPS[step + 1]} ›</Text>
            </Pressable>
          ) : !shown ? (
            <Pressable style={styles.btn} onPress={() => setShown(true)} accessibilityRole="button"><Text style={styles.btnText}>Show the verse</Text></Pressable>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={[styles.ghost, { flex: 1, minHeight: 52 }]} onPress={() => onGrade(false)} accessibilityRole="button"><Text style={styles.ghostText}>Not yet</Text></Pressable>
              <Pressable style={[styles.btn, { flex: 1 }]} onPress={() => onGrade(true)} accessibilityRole="button"><Text style={styles.btnText}>I knew it</Text></Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c) => StyleSheet.create({
  top: { backgroundColor: c.accentSoft, borderRadius: 16, padding: 16, gap: 10, marginBottom: 4 },
  topTitle: { fontSize: 18, fontWeight: '700', color: c.text },
  muted: { fontSize: 15, color: c.muted, lineHeight: 22 },
  btn: { minHeight: 52, borderRadius: 26, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  ghost: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, alignSelf: 'flex-start' },
  ghostText: { color: c.accent, fontSize: 16, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 10, padding: 24, marginTop: 24 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: c.text },
  card: { backgroundColor: c.soft, borderRadius: 16, padding: 14, gap: 6 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  ref: { fontSize: 17, fontWeight: '700', color: c.text, flexShrink: 1 },
  short: { fontSize: 13, fontWeight: '600', color: c.muted },
  dueText: { fontSize: 13, fontWeight: '700', color: c.muted },
  text: { fontSize: 15, color: c.muted, lineHeight: 22 },
  dots: { flexDirection: 'row', gap: 5, marginTop: 2 },
  dot: { width: 18, height: 6, borderRadius: 3, backgroundColor: c.border },
  dotOn: { backgroundColor: c.accent },
  hint: { textAlign: 'center', fontSize: 13, color: c.muted, paddingBottom: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 24 },
  done: { backgroundColor: c.bg, borderRadius: 16, padding: 20, gap: 12 },
  page: { flex: 1, backgroundColor: c.bg, paddingTop: 44 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginBottom: 8 },
  headBtn: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  headBtnText: { fontSize: 17, color: c.accent, fontWeight: '700' },
  headTitle: { fontSize: 20, fontWeight: '700', color: c.text, marginLeft: 4 },
  steps: { flexDirection: 'row', marginHorizontal: 16, backgroundColor: c.soft, borderRadius: 12, padding: 4 },
  step: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9, paddingHorizontal: 2 },
  stepOn: { backgroundColor: c.card },
  stepText: { fontSize: 13, color: c.muted, fontWeight: '600', textAlign: 'center' },
  stepTextOn: { color: c.accent },
  bigRef: { fontSize: 22, fontWeight: '800', color: c.text },
  practiceText: { fontSize: 24, lineHeight: 38, color: c.text, fontFamily: 'serif' },
  bottom: { padding: 16, paddingBottom: 36, borderTopWidth: 1, borderTopColor: c.soft },
});
