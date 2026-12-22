// One verse in every translation on the phone, one under the other. Tap a translation to switch to it.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getBible, TRANSLATIONS } from './bible';
import { loadImported } from './bibleStore';
import { refName } from './nav';
import { useTheme } from './theme';

export function CompareSheet({ verse, current, imported, onPick, onClose }) {
  const c = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const [rows, setRows] = useState([]);
  const all = useMemo(() => [...imported, ...TRANSLATIONS], [imported]);

  // Each Bible is parsed the first time it is used, so fill the list one at a time and let it draw in between.
  useEffect(() => {
    if (!verse) return setRows([]);
    let live = true;
    setRows([]);
    (async () => {
      for (const t of all) {
        await new Promise((r) => setTimeout(r, 0));
        if (!live) return;
        if (t.id.startsWith('imp-') && !(await loadImported(t.id))) continue;
        const text = getBible(t.id)[verse.book]?.[verse.chapter - 1]?.[verse.i];
        if (live && text) setRows((r) => [...r, { t, text }]);
      }
      if (live) setRows((r) => [...r, null]); // null marks the end
    })();
    return () => { live = false; };
  }, [verse, all]);

  const done = rows.at(-1) === null;
  return (
    <Modal visible={!!verse} animationType="slide" onRequestClose={onClose}>
      <View style={s.page}>
        <View style={s.head}>
          <Text style={s.title}>{verse?.ref}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" style={s.close}><Text style={s.closeText}>Done</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {rows.filter(Boolean).map(({ t, text }) => (
            <Pressable key={t.id} onPress={() => onPick(t.id)} style={[s.row, t.id === current && s.rowOn]} accessibilityRole="button" accessibilityHint={`Switch to ${t.name}`}>
              <Text style={s.short}>{t.short}<Text style={s.name}>  {t.name}</Text></Text>
              <Text style={s.text}>{text}</Text>
            </Pressable>
          ))}
          {!done && <ActivityIndicator color={c.accent} style={{ marginTop: 20 }} />}
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles = (c) => StyleSheet.create({
  page: { flex: 1, backgroundColor: c.bg, paddingTop: 40, paddingHorizontal: 20 },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { flex: 1, fontSize: 22, fontWeight: '700', color: c.text },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  closeText: { color: c.accent, fontSize: 16, fontWeight: '700' },
  row: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, marginBottom: 6, backgroundColor: c.card },
  rowOn: { borderWidth: 1, borderColor: c.accent },
  short: { color: c.accent, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  name: { color: c.muted, fontWeight: '400' },
  text: { color: c.text, fontSize: 17, lineHeight: 25 },
});

// Related verses from OpenBible.info (data/xrefs.json, built by scripts/build-xrefs.mjs), in the current translation.
let XREFS;
export const xrefsFor = (book, chapter, verse) => ((XREFS ??= require('./data/xrefs.json'))[`${book}.${chapter}.${verse}`] ?? '')
  .split(';').filter(Boolean).map((t) => { const [k, end] = t.split('-'); const [b, c, v] = k.split('.').map(Number); return { book: b, chapter: c, verse: v, end: end ? +end : null }; });

export function RefsSheet({ verse, translation, onGo, onClose }) {
  const c = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const list = useMemo(() => (verse ? xrefsFor(verse.book, verse.chapter, verse.i + 1) : []), [verse]);
  const bible = verse ? getBible(translation) : null;
  return (
    <Modal visible={!!verse} animationType="slide" onRequestClose={onClose}>
      <View style={s.page}>
        <View style={s.head}>
          <Text style={s.title}>Related to {verse?.ref}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" style={s.close}><Text style={s.closeText}>Done</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          {list.length === 0 && <Text style={s.name}>No cross-references for this verse.</Text>}
          {list.map((r) => {
            const ch = bible[r.book]?.[r.chapter - 1] ?? [];
            const text = ch.slice(r.verse - 1, r.end ?? r.verse).filter(Boolean).join(' ');
            return (
              <Pressable key={`${r.book}.${r.chapter}.${r.verse}`} onPress={() => onGo(r)} style={s.row} accessibilityRole="button">
                <Text style={s.short}>{refName(r)}{r.end ? `–${r.end}` : ''}</Text>
                {!!text && <Text style={s.text}>{text}</Text>}
              </Pressable>
            );
          })}
          <Text style={[s.name, { marginTop: 12, fontSize: 13 }]}>Cross-references: OpenBible.info (CC BY)</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}
