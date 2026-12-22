// A verse as a square picture (verse, reference, Lamp logo on brand orange, a built-in nature photo or one from the gallery) to share on WhatsApp, Instagram etc.
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

// Smaller text for longer verses; adjustsFontSizeToFit shrinks the longest ones further.
// Built-in backgrounds: free photos from Unsplash (unsplash.com/license), cropped square.
const STOCK = [
  ['Mountains', require('./assets/cards/mountains.jpg')], ['Sunset sea', require('./assets/cards/sea.jpg')],
  ['Shore', require('./assets/cards/shore.jpg')], ['Hills', require('./assets/cards/hills.jpg')],
  ['Forest', require('./assets/cards/forest.jpg')], ['Wheat', require('./assets/cards/wheat.jpg')],
  ['Lake', require('./assets/cards/lake.jpg')], ['Clouds', require('./assets/cards/clouds.jpg')],
  ['Waterfall', require('./assets/cards/waterfall.jpg')], ['Wildflowers', require('./assets/cards/flowers.jpg')],
  ['Stars', require('./assets/cards/stars.jpg')], ['Dunes', require('./assets/cards/dunes.jpg')],
];

const sizeFor = (len) => (len < 90 ? 26 : len < 180 ? 22 : len < 320 ? 18 : 15);

export function VerseCardSheet({ verse, onClose }) {
  const card = useRef(null);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null); // image source: a built-in photo, { uri } from the gallery, or null for plain orange

  async function choosePhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
    if (!res.canceled && res.assets?.[0]) setPhoto({ uri: res.assets[0].uri });
  }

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
              {photo && <><Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" /><View style={s.haze} /><View style={s.shade} /></>}
              <Text style={s.quote}>“</Text>
              <Text style={[s.text, { fontSize: size, lineHeight: size * 1.4 }]} adjustsFontSizeToFit numberOfLines={14}>{verse.text}</Text>
              <Text style={s.ref}>{verse.ref}{verse.short ? `  ·  ${verse.short}` : ''}</Text>
              <View style={s.brand}>
                <Image source={require('./assets/android-icon-foreground.png')} style={s.logo} />
                <Text style={s.brandText}>Lamp</Text>
              </View>
            </View>
            <View style={s.backgrounds}>
              <Pressable onPress={() => setPhoto(null)} style={[s.bgChoice, !photo && s.bgOn]} accessibilityRole="button" accessibilityLabel="Orange background">
                <View style={s.orangeDot} /><Text style={s.bgText}>Orange</Text>
              </Pressable>
              <Pressable onPress={choosePhoto} style={[s.bgChoice, !!photo?.uri && s.bgOn]} accessibilityRole="button" accessibilityLabel="Choose one of your photos">
                <Icon name="image-outline" size={18} color="#fff" /><Text style={s.bgText}>{photo?.uri ? 'Change my photo' : 'My photo'}</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.stock}>
              {STOCK.map(([name, src]) => (
                <Pressable key={name} onPress={() => setPhoto(src)} accessibilityRole="button" accessibilityLabel={`${name} background`} accessibilityState={{ selected: photo === src }}>
                  <Image source={src} style={[s.thumb, photo === src && s.thumbOn]} />
                </Pressable>
              ))}
            </ScrollView>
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
  card: { aspectRatio: 1, backgroundColor: '#C2410C', borderRadius: 4, padding: 28, justifyContent: 'center', overflow: 'hidden' },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' }, // keeps white text readable on bright photos
  haze: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(150,150,150,0.25)' }, // grey film flattens busy photos
  quote: { position: 'absolute', top: 6, left: 20, fontSize: 90, color: 'rgba(255,255,255,0.25)', fontFamily: 'serif' },
  text: { color: '#fff', fontFamily: 'serif', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 },
  ref: { color: '#ffedd5', fontSize: 15, fontWeight: '700', textAlign: 'center', marginTop: 16, letterSpacing: 0.5 },
  brand: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  logo: { width: 40, height: 40 },
  brandText: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600', marginLeft: -4 },
  backgrounds: { flexDirection: 'row', gap: 10, marginTop: 14 },
  bgChoice: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  bgOn: { borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.15)' },
  orangeDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#C2410C', borderWidth: 1, borderColor: '#fff' },
  bgText: { color: '#fff', fontSize: 15 },
  stock: { gap: 8, paddingTop: 12 },
  thumb: { width: 56, height: 56, borderRadius: 8, borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: '#fff' },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 12 },
  button: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: '#fff' },
  shareText: { color: '#C2410C', fontSize: 16, fontWeight: '700' },
  cancel: { backgroundColor: 'transparent' },
  cancelText: { color: '#fff', fontSize: 16 },
});
