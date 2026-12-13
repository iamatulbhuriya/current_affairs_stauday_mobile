import { Action, combineReducers, configureStore } from '@reduxjs/toolkit';
import { persistReducer, persistStore } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PersistGate } from 'redux-persist/integration/react';
import { Provider } from 'react-redux';
import { injectStore } from './axios/axiosInterceptor';

// ------------------------ Reducers ------------------------
import authReducer from './slices/authSlice/AuthSlice';
import profileReducer from './slices/profileSlice/profileSlice';
import exploreReducer from './slices/exploreSlice/exploreSlice';
import bookmarkReducer from './slices/bookmarkSlice/bookmarkSlice';
import reportReducer from './slices/reportSlice/reportSlice';
import signupReducer from './slices/signupSlice/signupSlice';
// ------------------------ Reducers ------------------------

export type AppDispatch = typeof store.dispatch;

const combinedReducer = combineReducers({
  auth: authReducer,
  profile: profileReducer,
  explore: exploreReducer,
  bookmark: bookmarkReducer,
  report: reportReducer,
  signup: signupReducer,
});

export type RootState = ReturnType<typeof combinedReducer>;
const rootReducer = (state: RootState | undefined, action: Action) => {
  if (action.type === 'app/logout') {
    // Preserve theme/support settings across logout
    const preservedProfile = state?.profile;
    const initialProfile = profileReducer(undefined, {
      type: 'profile/__init__',
    } as any);
    state = preservedProfile
      ? ({
          profile: {
            ...initialProfile,
            ...preservedProfile,
          },
        } as RootState)
      : undefined;
  }
  return combinedReducer(state, action);
};

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['profile'],
  // transforms: [safeTransform],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false, // Disables ImmutableStateInvariantMiddleware
    }),
});

// Lets the axios interceptor read the access token from Redux.
injectStore(store);

export const persistor = persistStore(store);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        {children}
      </PersistGate>
    </Provider>
  );
}
