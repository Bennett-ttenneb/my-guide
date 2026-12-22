// A verse as a square picture (verse, reference, Lamp logo on brand orange) to share on WhatsApp, Instagram etc.
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

// Smaller text for longer verses; adjustsFontSizeToFit shrinks the longest ones further.
const sizeFor = (len) => (len < 90 ? 26 : len < 180 ? 22 : len < 320 ? 18 : 15);

export function VerseCardSheet({ verse, onClose }) {
  const card = useRef(null);
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1080 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: verse.ref });
      onClose();
    } catch (e) {
      Alert.alert('Could not make the picture', String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  const size = verse ? sizeFor(verse.text.length) : 20;
  return (
    <Modal visible={!!verse} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        {verse && (
          <Pressable onPress={() => {}} style={s.wrap}>
            <View ref={card} collapsable={false} style={s.card}>
              <Text style={s.quote}>“</Text>
              <Text style={[s.text, { fontSize: size, lineHeight: size * 1.4 }]} adjustsFontSizeToFit numberOfLines={14}>{verse.text}</Text>
              <Text style={s.ref}>{verse.ref}{verse.short ? `  ·  ${verse.short}` : ''}</Text>
              <View style={s.brand}>
                <Image source={require('./assets/android-icon-foreground.png')} style={s.logo} />
                <Text style={s.brandText}>Lamp</Text>
              </View>
            </View>
            <View style={s.buttons}>
              <Pressable onPress={onClose} style={[s.button, s.cancel]} accessibilityRole="button">
                <Text style={s.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={share} disabled={busy} style={s.button} accessibilityRole="button" accessibilityLabel="Share picture">
                {busy ? <ActivityIndicator color="#C2410C" /> : <><Icon name="share-variant" size={18} color="#C2410C" /><Text style={s.shareText}> Share picture</Text></>}
              </Pressable>
            </View>
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  wrap: { alignItems: 'stretch' },
  card: { aspectRatio: 1, backgroundColor: '#C2410C', borderRadius: 4, padding: 28, justifyContent: 'center' },
  quote: { position: 'absolute', top: 6, left: 20, fontSize: 90, color: 'rgba(255,255,255,0.25)', fontFamily: 'serif' },
  text: { color: '#fff', fontFamily: 'serif', textAlign: 'center' },
  ref: { color: '#ffedd5', fontSize: 15, fontWeight: '700', textAlign: 'center', marginTop: 16, letterSpacing: 0.5 },
  brand: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 40, height: 40 },
  brandText: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600', marginLeft: -4 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 12 },
  button: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#fff' },
  shareText: { color: '#C2410C', fontSize: 16, fontWeight: '700' },
  cancel: { backgroundColor: 'transparent' },
  cancelText: { color: '#fff', fontSize: 16 },
});
