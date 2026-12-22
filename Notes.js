import { useEffect, useState, useMemo } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from './theme';
import { parseKey, refName } from './nav';
import { normalizeNote, noteText } from './RichNote';

const when = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Every typed word appears somewhere in the text, in any order, ignoring case.
const matches = (text, words) => { const t = text.toLowerCase(); return words.every((w) => t.includes(w)); };

const ICONS = { check: 'checkbox-marked-outline', audio: 'microphone', image: 'image-outline', drawing: 'draw' };

// Notes (title, text, checklists, recordings, photos, drawings) plus every note written on a verse, newest first.
export default function Notes({ quickNotes, marks, bible, prayers = [], onNew, onEditQuick, onEditVerse, onGo }) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const verseOf = (r) => bible[r.book]?.[r.chapter - 1]?.[r.verse - 1] ?? '';
  const all = [
    ...quickNotes.map((n) => {
      const note = normalizeNote(n);
      const kinds = [...new Set(note.blocks.map((b) => ICONS[b.type]).filter(Boolean))];
      return { ...n, kind: 'quick', title: note.title, text: noteText(note), kinds, date: n.updated ?? n.date };
    }),
    ...Object.entries(marks).filter(([, m]) => m.note).map(([key, m]) => ({ id: key, text: m.note, date: m.date ?? 0, kind: 'verse', ref: parseKey(key) })),
  ].sort((a, b) => b.date - a.date);
  // Searching also looks through the prayer journal.
  const items = !words.length ? all : [
    ...all.filter((n) => matches([n.title, n.text, n.ref && refName(n.ref), n.ref && verseOf(n.ref)].filter(Boolean).join(' '), words)),
    ...prayers.filter((p) => matches(`${p.text} ${p.answer ?? ''}`, words))
      .map((p) => ({ id: p.id, kind: 'prayer', text: p.text, answer: p.answer, answered: p.answered, date: p.added })),
  ];

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={onNew} style={styles.newBtn} accessibilityRole="button">
        <Text style={styles.addText}><Icon name="plus" size={17} />  New note</Text>
      </Pressable>
      <TextInput placeholderTextColor={c.muted} value={query} onChangeText={setQuery} placeholder="Search notes and prayers"
        style={[styles.input, styles.search]} returnKeyType="search" accessibilityLabel="Search your notes and prayers" />
      <FlatList
        data={items}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(n) => `${n.kind}${n.id}`}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
        ListEmptyComponent={<Text style={styles.empty}>{words.length ? `Nothing found for “${query.trim()}”.` : 'No notes yet. Tap New note, or tap a verse while reading to write a note on it.'}</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.card} accessibilityRole="button" disabled={item.kind === 'prayer'}
            onPress={() => (item.kind === 'quick' ? onEditQuick(item) : onEditVerse(item.id))}>
            {item.kind === 'prayer' && <Text style={styles.ref}><Icon name="hands-pray" size={15} /> {item.answered ? 'Answered prayer' : 'Prayer'}</Text>}
            {item.kind === 'verse' && (
              <Pressable onPress={() => onGo({ book: item.ref.book, chapter: item.ref.chapter }, item.ref.verse - 1)} accessibilityRole="link">
                <Text style={styles.ref}>{refName(item.ref)} ›</Text>
                <Text style={styles.verse} numberOfLines={2}>{bible[item.ref.book]?.[item.ref.chapter - 1]?.[item.ref.verse - 1]}</Text>
              </Pressable>
            )}
            {item.title ? <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text> : null}
            {item.text ? <Text style={styles.text} numberOfLines={4}>{item.text}</Text> : null}
            {item.answer ? <Text style={styles.verse} numberOfLines={2}>{item.answer}</Text> : null}
            <View style={styles.footer}>
              {item.date > 0 && <Text style={styles.date}>{when(item.date)}</Text>}
              {item.kinds?.map((k) => <Icon key={k} name={k} style={styles.date} />)}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

// Edit one note. Saving empty text deletes it.
export function NoteEditor({ title, subtitle, initial, visible, onSave, onDelete, onClose }) {
  const c = useTheme();
  const styles = useMemo(() => makeStyles(c), [c]);
  const [text, setText] = useState(initial ?? '');
  useEffect(() => { if (visible) setText(initial ?? ''); }, [visible, initial]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.editor}>
        <View style={styles.editorHead}>
          <Pressable onPress={onClose} style={styles.headBtn} accessibilityRole="button"><Text style={styles.headBtnText}>Cancel</Text></Pressable>
          <Text style={styles.editorTitle} numberOfLines={1}>{title}</Text>
          <Pressable onPress={() => onSave(text.trim())} style={styles.headBtn} accessibilityRole="button"><Text style={[styles.headBtnText, { textAlign: 'right' }]}>Save</Text></Pressable>
        </View>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        <TextInput placeholderTextColor={c.muted} value={text} onChangeText={setText} multiline autoFocus placeholder="Your note…" style={styles.editorInput} textAlignVertical="top" accessibilityLabel="Note text" />
        {onDelete && initial ? (
          <Pressable onPress={onDelete} style={styles.delete} accessibilityRole="button"><Text style={styles.deleteText}>Delete note</Text></Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const makeStyles = (c) => StyleSheet.create({
  newBtn: { marginHorizontal: 16, marginTop: 4, marginBottom: 12, minHeight: 48, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' },
  search: { flex: 0, marginHorizontal: 16, marginBottom: 12, minHeight: 44, paddingVertical: 8 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: c.text, marginBottom: 4 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  compose: { flexDirection: 'row', gap: 8, padding: 16, paddingTop: 8 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: c.text },
  addBtn: { minHeight: 48, paddingHorizontal: 18, borderRadius: 12, backgroundColor: c.accent, justifyContent: 'center', alignSelf: 'flex-end' },
  addText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  empty: { margin: 24, textAlign: 'center', color: c.muted, fontSize: 16 },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: c.soft },
  ref: { fontSize: 15, fontWeight: '700', color: c.accent },
  verse: { fontSize: 14, color: c.muted, fontStyle: 'italic', marginBottom: 6 },
  text: { fontSize: 16, color: c.text, lineHeight: 23 },
  date: { fontSize: 12, color: c.muted, marginTop: 6 },
  editor: { flex: 1, backgroundColor: c.bg, paddingTop: 52, paddingHorizontal: 16 },
  editorHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  headBtn: { minHeight: 44, minWidth: 64, justifyContent: 'center' },
  headBtnText: { color: c.accent, fontSize: 17, fontWeight: '600' },
  editorTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: c.text },
  subtitle: { fontSize: 15, color: c.muted, fontStyle: 'italic', marginBottom: 10 },
  editorInput: { flex: 1, maxHeight: 360, borderRadius: 12, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, padding: 14, fontSize: 17, color: c.text },
  delete: { alignItems: 'center', padding: 16 },
  deleteText: { color: c.danger, fontSize: 16, fontWeight: '600' },
});
