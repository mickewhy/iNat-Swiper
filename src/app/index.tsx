import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FiltersScreen from '../screens/FiltersScreen';
import LoginScreen from '../screens/LoginScreen';
import SwiperScreen from '../screens/SwiperScreen';

export default function IndexRoute() {
  // const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('login');
  const [filters, setFilters] = useState({}); // Stores the active API filters
  const [hasStartedIdentifying, setHasStartedIdentifying] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      {currentScreen === 'login' ? (
        <LoginScreen onLoginSuccess={() => setCurrentScreen('filters')} />
      ) : (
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
      )}
    </SafeAreaView>
  );
}