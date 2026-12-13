/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { StoreProvider } from './src/store/store';
import App from './App';
import { name as appName } from './app.json';

 const Main = () => {
  return (
    <StoreProvider>
      <App />
    </StoreProvider>
  );
};

AppRegistry.registerComponent(appName, () => Main);
