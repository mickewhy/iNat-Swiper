import { useState } from 'react';
import { View } from 'react-native';
import FiltersScreen from '../screens/FiltersScreen';
import LoginScreen from '../screens/LoginScreen';
import SwiperScreen from '../screens/SwiperScreen';

export default function IndexRoute() {
  // const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('login');
  const [filters, setFilters] = useState({}); // Stores the active API filters
  const [hasStartedIdentifying, setHasStartedIdentifying] = useState(false);

  // If they successfully log in, show the swiper screen
  // if (isLoggedIn) {
  // return <SwiperScreen />;
  // }
  if (currentScreen === 'login') {
    return <LoginScreen onLoginSuccess={() => setCurrentScreen('filters')} />;
  }

  return (
    <View style={{ flex: 1 }}>
      {hasStartedIdentifying && (
        <View style={{ flex: 1, display: currentScreen === 'swiper' ? 'flex' : 'none' }}>
          <SwiperScreen
            filters={filters}
            onOpenFilters={() => setCurrentScreen('filters')}
          />
        </View>
      )}
      {currentScreen === 'filters' && (
        <FiltersScreen
          initialFilters={filters}
          onCancel={() => setCurrentScreen(hasStartedIdentifying ? 'swiper' : 'login')}
          onApply={(newFilters: any) => {
            setFilters(newFilters);
            setHasStartedIdentifying(true);
            setCurrentScreen('swiper');
          }}
        />
      )}
    </View>
  );

  // Otherwise, pass a function down to the LoginScreen to let it trigger the change
  // return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />;
}