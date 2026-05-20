import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LanguageScreen from '../screens/LanguageScreen';
import PermissionScreen from '../screens/PermissionScreen';
import LoginScreen from '../screens/LoginScreen';
import OTPScreen from '../screens/OTPScreen';
import ProfileScreen from '../screens/ProfileScreen';
import Dashboard from '../screens/Dashboard';
import TrackCycle from '../screens/TrackCycle';
import LogSymptoms from '../screens/LogSymptoms';
import VoiceAssistant from '../screens/VoiceAssistant';
import EmergencyHelp from '../screens/EmergencyHelp';
import CareComfort from '../screens/CareComfort';
import Wellness from '../screens/Wellness';
import HowToGuide from '../screens/HowToGuide';
import AshaLogin from '../screens/asha/AshaLogin';
import AshaDashboard from '../screens/asha/AshaDashboard';
import AshaUserProfile from '../screens/asha/AshaUserProfile';
import AnalyticsScreen from '../features/analytics/AnalyticsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#FAFAF8' }, animation: 'slide_from_right' }}>
                <Stack.Screen name="Language" component={LanguageScreen} />
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="OTP" component={OTPScreen} />
                <Stack.Screen name="Permissions" component={PermissionScreen} />
                <Stack.Screen name="Dashboard" component={Dashboard} />
                <Stack.Screen name="Profile" component={ProfileScreen} />
                <Stack.Screen name="TrackCycle" component={TrackCycle} />
                <Stack.Screen name="LogSymptoms" component={LogSymptoms} />
                <Stack.Screen name="VoiceAssistant" component={VoiceAssistant} />
                <Stack.Screen name="Emergency" component={EmergencyHelp} />
                <Stack.Screen name="CareComfort" component={CareComfort} />
                <Stack.Screen name="Wellness" component={Wellness} />
                <Stack.Screen name="HowToGuide" component={HowToGuide} />
                <Stack.Screen name="AshaLogin" component={AshaLogin} />
                <Stack.Screen name="AshaDashboard" component={AshaDashboard} />
                <Stack.Screen name="AshaUserProfile" component={AshaUserProfile} />
                <Stack.Screen name="Analytics" component={AnalyticsScreen} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

