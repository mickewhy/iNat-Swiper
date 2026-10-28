import { useState } from 'react';
import FiltersScreen from '../screens/FiltersScreen';
import LoginScreen from '../screens/LoginScreen';
import SwiperScreen from '../screens/SwiperScreen';

export default function IndexRoute() {
  // const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('login');
  const [filters, setFilters] = useState({}); // Stores the active API filters

  // If they successfully log in, show the swiper screen
  // if (isLoggedIn) {
  // return <SwiperScreen />;
  // }
  if (currentScreen === 'login') {
    return <LoginScreen onLoginSuccess={() => setCurrentScreen('filters')} />;
  }

  if (currentScreen === 'filters') {
    return (
      <FiltersScreen
        initialFilters={filters}
        onApply={(newFilters: any) => {
          setFilters(newFilters);
          setCurrentScreen('swiper');
        }}
      />
    );
  }

  if (currentScreen === 'swiper') {
    return (
      <SwiperScreen
        filters={filters}
        onOpenFilters={() => setCurrentScreen('filters')}
      />
    );
  }

  // Otherwise, pass a function down to the LoginScreen to let it trigger the change
  // return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />;
}