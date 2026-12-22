import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from './theme';
import { dayKey } from './plan';

const shortDate = (key) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Your own prayer list: what you're praying for, and the answers, with dates.
export default function PrayerJournal({ prayers, onChange, onRead, speaking, onStop }) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [view, setView] = useState('open');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(null); // prayer being edited, with its draft text and answer
  const open = prayers.filter((p) => !p.answered);
  const answered = prayers.filter((p) => p.answered).sort((a, b) => b.answered.localeCompare(a.answered));
  const shown = view === 'open' ? open : answered;

  const add = () => {
    if (!draft.trim()) return;
    onChange([{ id: String(Date.now()), text: draft.trim(), added: dayKey() }, ...prayers]);
    setDraft('');
  };
  const save = (patch) => { onChange(prayers.map((p) => (p.id === editing.id ? { ...p, text: editing.text.trim() || p.text, ...patch } : p))); setEditing(null); };
  const remove = () => Alert.alert('Delete this prayer?', 'It will be removed from your journal.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { onChange(prayers.filter((p) => p.id !== editing.id)); setEditing(null); } },
  ]);

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.seg}>
        {[['open', `Praying (${open.length})`], ['answered', `Answered (${answered.length})`]].map(([id, label]) => (
          <Pressable key={id} onPress={() => setView(id)} style={[styles.segBtn, view === id && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: view === id }}>
            <Text style={[styles.segText, view === id && styles.segTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {view === 'open' && (
        <View style={styles.addRow}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="What are you praying for?" placeholderTextColor={c.muted} multiline
            style={styles.input} accessibilityLabel="New prayer" />
          <Pressable onPress={add} style={[styles.addBtn, !draft.trim() && { opacity: 0.4 }]} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel="Add prayer">
            <Icon name="plus" size={24} color="#fff" />
          </Pressable>
        </View>
      )}
      {view === 'open' && open.length > 0 && (
        <Pressable onPress={() => (speaking ? onStop() : onRead(['Let us pray.', ...open.map((p) => p.text), 'Amen.']))} style={styles.ghost} accessibilityRole="button">
          <Text style={styles.ghostText}><Icon name={speaking ? 'stop' : 'play'} size={16} color={c.accent} />  {speaking ? 'Stop' : 'Pray through my list'}</Text>
        </Pressable>
      )}

      {shown.length === 0 && (
        <Text style={styles.muted}>{view === 'open'
          ? 'Write down people and things you are praying for. When a prayer is answered, tap it and mark it answered, so you can look back and give thanks.'
          : 'Answered prayers show here, with the date and what happened.'}</Text>
      )}
      {shown.map((p) => (
        <Pressable key={p.id} style={styles.card} onPress={() => setEditing({ ...p, answer: p.answer ?? '' })} accessibilityRole="button">
          <Text style={styles.text}>{p.text}</Text>
          <Text style={styles.date}>
            {p.answered ? <><Icon name="check-circle" size={14} color={c.accent} /> Answered {shortDate(p.answered)} · prayed since {shortDate(p.added)}</> : `Since ${shortDate(p.added)}`}
          </Text>
          {!!p.answer && <Text style={styles.answer}>{p.answer}</Text>}
        </Pressable>
      ))}

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <Pressable style={styles.backdrop} onPress={() => setEditing(null)}>
          {editing && (
            <Pressable style={styles.sheet} onPress={() => {}}>
              <Text style={styles.title}>{editing.answered ? 'Answered prayer' : 'Prayer'}</Text>
              <TextInput value={editing.text} onChangeText={(text) => setEditing({ ...editing, text })} multiline style={styles.input} accessibilityLabel="Prayer" />
              <Text style={styles.label}>{editing.answered ? 'How it was answered' : 'If it’s been answered, how? (optional)'}</Text>
              <TextInput value={editing.answer} onChangeText={(answer) => setEditing({ ...editing, answer })} multiline placeholder="What happened" placeholderTextColor={c.muted}
                style={styles.input} accessibilityLabel="How it was answered" />
              <View style={styles.row}>
                <Pressable onPress={remove} style={styles.textBtn} accessibilityRole="button"><Text style={styles.danger}>Delete</Text></Pressable>
                <View style={{ flex: 1 }} />
                {editing.answered
                  ? <Pressable onPress={() => save({ answered: undefined, answer: editing.answer.trim() || undefined })} style={styles.textBtn} accessibilityRole="button"><Text style={styles.ghostText}>Still praying</Text></Pressable>
                  : <Pressable onPress={() => save({ answered: dayKey(), answer: editing.answer.trim() || undefined })} style={styles.textBtn} accessibilityRole="button"><Text style={styles.ghostText}>Answered</Text></Pressable>}
                <Pressable onPress={() => save({ answer: editing.answer.trim() || undefined })} style={styles.saveBtn} accessibilityRole="button"><Text style={styles.saveText}>Save</Text></Pressable>
              </View>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

const makeStyles = (c) => StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: c.soft, borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segOn: { backgroundColor: c.card },
  segText: { fontSize: 15, color: c.muted, fontWeight: '600' },
  segTextOn: { color: c.accent },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  input: { flex: 1, minHeight: 48, maxHeight: 160, borderRadius: 12, borderWidth: 1, borderColor: c.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: c.text, backgroundColor: c.bg },
  addBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  ghost: { minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, alignSelf: 'flex-start' },
  ghostText: { color: c.accent, fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 15, color: c.muted, lineHeight: 22 },
  card: { backgroundColor: c.soft, borderRadius: 16, padding: 14, gap: 6 },
  text: { fontSize: 16, color: c.text, lineHeight: 23 },
  date: { fontSize: 13, color: c.muted },
  answer: { fontSize: 15, color: c.text, fontStyle: 'italic' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: c.bg, borderRadius: 16, padding: 16, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', color: c.text },
  label: { fontSize: 14, color: c.muted, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  textBtn: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  danger: { color: '#DC2626', fontSize: 16, fontWeight: '700' },
  saveBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.accent, justifyContent: 'center' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
