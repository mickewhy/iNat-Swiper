import { useState } from 'react';
import LoginScreen from '../screens/LoginScreen';
import SwiperScreen from '../screens/SwiperScreen';

export default function IndexRoute() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // If they successfully log in, show the swiper screen
  if (isLoggedIn) {
    return <SwiperScreen />;
  }

  // Otherwise, pass a function down to the LoginScreen to let it trigger the change
  return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />;
}