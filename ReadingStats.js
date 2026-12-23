import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from './theme';
import { dayKey } from './plan';
import { readingStats } from './stats';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const pct = (x) => `${Math.round(x * 100)}%`;

// Reading stats: streaks, this year's totals, a calendar of days read, chapters a month and how much of the Bible is covered.
export default function ReadingStats({ visible, state, onClose }) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [shift, setShift] = useState(0); // months back from this one, for the calendar
  if (!visible) return null;
  const today = new Date();
  const s = readingStats(state, today);
  const month = new Date(today.getFullYear(), today.getMonth() - shift, 1);
  const blanks = (month.getDay() + 6) % 7; // weeks start on Monday
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array(blanks).fill(0), ...Array.from({ length }, (_, i) => i + 1)];
  const read = (d) => s.readDays.has(dayKey(new Date(month.getFullYear(), month.getMonth(), d)));
  const most = Math.max(1, ...s.months.map((m) => m.chapters));
  const tiles = [['fire', s.streak, 'day streak'], ['trophy-outline', s.best, 'best streak'],
    ['calendar-check', s.yearDays, `days in ${today.getFullYear()}`], ['book-open-page-variant-outline', s.yearChapters, `chapters in ${today.getFullYear()}`]];

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.page}>
        <View style={styles.head}>
          <Pressable onPress={onClose} style={styles.headBtn} accessibilityRole="button"><Text style={styles.headBtnText}>‹ Back</Text></Pressable>
          <Text style={styles.title}>Reading stats</Text>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.tiles}>
            {tiles.map(([icon, n, label]) => (
              <View key={label} style={styles.tile} accessible accessibilityLabel={`${n} ${label}`}>
                <Icon name={icon} size={20} color={c.accent} />
                <Text style={styles.big}>{n}</Text>
                <Text style={styles.muted}>{label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <View style={styles.monthRow}>
              <Pressable onPress={() => setShift(shift + 1)} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Previous month"><Icon name="chevron-left" size={26} color={c.accent} /></Pressable>
              <Text style={styles.cardTitle}>{month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
              <Pressable onPress={() => setShift(shift - 1)} disabled={shift === 0} style={[styles.arrow, shift === 0 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel="Next month"><Icon name="chevron-right" size={26} color={c.accent} /></Pressable>
            </View>
            <View style={styles.grid}>
              {WEEK.map((d, i) => <Text key={`h${i}`} style={[styles.cell, styles.weekday]}>{d}</Text>)}
              {cells.map((d, i) => (d ? (
                <View key={i} style={styles.cell} accessible accessibilityLabel={`${d}${read(d) ? ', read' : ''}`}>
                  <View style={[styles.dot, read(d) && styles.dotRead]}><Text style={[styles.dayNum, read(d) && styles.dayNumRead]}>{d}</Text></View>
                </View>
              ) : <View key={i} style={styles.cell} />))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chapters a month</Text>
            <View style={styles.bars}>
              {s.months.map((m) => (
                <View key={m.label} style={styles.barCol} accessible accessibilityLabel={`${m.label}: ${m.chapters} chapters`}>
                  <Text style={styles.barNum}>{m.chapters || ''}</Text>
                  <View style={[styles.bar, { height: 4 + (m.chapters / most) * 96 }]} />
                  <Text style={styles.muted}>{m.label}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>The Bible read so far</Text>
            {[['Whole Bible', s.bible], ['Old Testament', s.ot], ['New Testament', s.nt]].map(([label, x]) => (
              <View key={label} style={{ gap: 4 }}>
                <Text style={styles.label}>{label} · {pct(x)}</Text>
                <View style={styles.track}><View style={[styles.fill, { width: pct(x) }]} /></View>
              </View>
            ))}
            <Text style={styles.muted}>{s.books} of 66 books finished. Counts chapters from your reading plans.</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles = (c) => StyleSheet.create({
  page: { flex: 1, backgroundColor: c.bg, paddingTop: 44 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  headBtn: { minHeight: 44, minWidth: 64, justifyContent: 'center' },
  headBtnText: { color: c.accent, fontSize: 17, fontWeight: '600' },
  title: { fontSize: 20, fontWeight: '700', color: c.text },
  body: { padding: 16, gap: 14, paddingBottom: 40 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '45%', padding: 14, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.soft, gap: 2 },
  big: { fontSize: 28, fontWeight: '800', color: c.text },
  muted: { color: c.muted, fontSize: 13 },
  card: { padding: 14, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.soft, gap: 10 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: c.text },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  weekday: { aspectRatio: undefined, height: 24, textAlign: 'center', color: c.muted, fontSize: 12, fontWeight: '700' },
  dot: { width: '80%', aspectRatio: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  dotRead: { backgroundColor: c.accent },
  dayNum: { color: c.text, fontSize: 14 },
  dayNumRead: { color: '#fff', fontWeight: '700' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 140 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  bar: { width: '55%', borderRadius: 6, backgroundColor: c.accent },
  barNum: { fontSize: 12, color: c.text, fontWeight: '700' },
  label: { fontSize: 15, color: c.text, fontWeight: '600' },
  track: { height: 10, borderRadius: 5, backgroundColor: c.soft, overflow: 'hidden' },
  fill: { height: 10, backgroundColor: c.accent },
});
