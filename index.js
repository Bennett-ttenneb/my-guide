import { registerRootComponent } from 'expo';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './widget';

import App from './App';
import ErrorScreen from './ErrorScreen';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(() => (
  <ErrorScreen>
    <App />
  </ErrorScreen>
));

registerWidgetTaskHandler(widgetTaskHandler);
