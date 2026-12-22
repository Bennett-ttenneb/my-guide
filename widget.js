// Home-screen widget: today's devotional verse in the reader's translation. Tapping it opens Lamp.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { getBible } from './bible';
import { loadImported } from './bibleStore';
import { dailyFor } from './daily';
import { parseRange, rangeText, refName } from './nav';

export async function verseOfTheDay(translation) {
  if (translation === undefined) translation = JSON.parse((await AsyncStorage.getItem('morning-bible')) ?? '{}').translation ?? 'web';
  if (translation.startsWith('imp-') && !(await loadImported(translation))) translation = 'web';
  const r = parseRange(dailyFor().verse);
  return { text: rangeText(getBible(translation), r).join(' '), ref: `${refName(r)}${r.to > r.verse ? `-${r.to}` : ''}` };
}

export function VerseWidget({ text, ref }) {
  return (
    <FlexWidget clickAction="OPEN_APP" style={{ height: 'match_parent', width: 'match_parent', backgroundColor: '#C2410C', borderRadius: 16, padding: 16, justifyContent: 'center' }}>
      <TextWidget text={text} maxLines={7} truncate="END" style={{ color: '#ffffff', fontSize: 16, fontFamily: 'serif' }} />
      <TextWidget text={`${ref}  ·  Lamp`} style={{ color: '#ffedd5', fontSize: 13, fontWeight: 'bold', marginTop: 8 }} />
    </FlexWidget>
  );
}

export async function widgetTaskHandler({ widgetAction, renderWidget }) {
  if (['WIDGET_ADDED', 'WIDGET_UPDATE', 'WIDGET_RESIZED'].includes(widgetAction)) renderWidget(<VerseWidget {...await verseOfTheDay()} />);
}
