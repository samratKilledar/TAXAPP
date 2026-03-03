// import React from 'react';
// import { NavigationContainer } from '@react-navigation/native';
// import { createNativeStackNavigator } from '@react-navigation/native-stack';

// import LoginScreen from "../screens/LoginScreen";
// import DashboardScreen from '../screens/DashboardScreen';
// import AddEmployeeScreen from '../screens/AddEmployeeScreen';
// import AddProjectScreen from '../screens/AddProjectScreen';
// import StatusReportScreen from '../screens/StatusReportScreen';
// import ProjectListScreen from '../screens/ProjectListScreen';
// import ClientList from '../screens/ClientList';
// import AddSchemesScreen from '../screens/AddSchemesScreen';
// import TotalSchemeScreen from '../screens/TotalSchemeScreen';
// import SchemeDetailsScreen from '../screens/SchemeDetailsScreen';
// import VisitPlaceScreen from '../screens/visit/VisitPlaceScreen';
// import VisitPlaceScreenList from '../screens/visit/VisitPlaceScreenList';

// const Stack = createNativeStackNavigator();

// const AppNavigator = () => {
//   return (
//     <NavigationContainer>
//       <Stack.Navigator
//         initialRouteName="LoginScreen"
//         screenOptions={{
//           headerStyle: { backgroundColor: '#1976D2' },
//           headerTintColor: '#fff',
//           headerShown: false,
//           headerTitleStyle: { fontWeight: 'bold' },
//         }}
//       >
//          <Stack.Screen name="LoginScreen" component={LoginScreen} />
//         <Stack.Screen name="Dashboard" component={DashboardScreen} />
//         <Stack.Screen name="AddEmployee" component={AddEmployeeScreen} />
//         <Stack.Screen name="AddProject" component={AddProjectScreen} />
//         <Stack.Screen name="StatusReport" component={StatusReportScreen} />
//         <Stack.Screen name="ProjectList" component={ProjectListScreen} />
//         <Stack.Screen name="ClientList" component={ClientList} />
//           <Stack.Screen name="AddSchemesScreen" component={AddSchemesScreen} />
//           <Stack.Screen name="TotalSchemeScreen" component={TotalSchemeScreen} />
//                     <Stack.Screen name="SchemeDetailsScreen" component={SchemeDetailsScreen} />
//                     <Stack.Screen name="VisitPlaceScreen" component={VisitPlaceScreen}/>
//                     <Stack.Screen name="VisitPlaceScreenList" component={VisitPlaceScreenList} />
//       </Stack.Navigator>
//     </NavigationContainer>
//   );
// };

// export default AppNavigator;


import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from '../screens/DashboardScreen';
import AddEmployeeScreen from '../screens/AddEmployeeScreen';
import AddProjectScreen from '../screens/AddProjectScreen';
import StatusReportScreen from '../screens/StatusReportScreen';
import ProjectListScreen from '../screens/ProjectListScreen';
import ClientList from '../screens/ClientList';
import AddSchemesScreen from '../screens/AddSchemesScreen';
import TotalSchemeScreen from '../screens/TotalSchemeScreen';
import SchemeDetailsScreen from '../screens/SchemeDetailsScreen';
import VisitPlaceScreen from '../screens/visit/VisitPlaceScreen';
import VisitPlaceScreenList from '../screens/visit/VisitPlaceScreenList';
import ApplySchemeScreen from '../screens/clientApply/ApplySchemeScreen';
import ApplicationsListScreen from '../screens/clientApply/ApplyListScemeScreen';
import UserFeesScreen from '../screens/clientApply/UserFeesScreen';
import TaskScreen from '../screens/task/TaskScreen';
import ReportScreen from '../screens/task/ReportScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const [checking, setChecking] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const checkAuth = async () => {
    const userToken = await AsyncStorage.getItem("userToken");
    const adminToken = await AsyncStorage.getItem("adminToken");
    const remember = await AsyncStorage.getItem("rememberAdmin");

    if (
      userToken === "active_session" ||
      (adminToken === "admin_session" && remember === "true")
    ) {
      setIsLoggedIn(true);
    } else {
      setIsLoggedIn(false);
    }
    setChecking(false);
  };

  useEffect(() => {
    checkAuth();
  }, []);

  if (checking) {
    return (
      <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
        <ActivityIndicator size="large" color="#1a237e" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown:false }}>
        {isLoggedIn ? (
          <>
            <Stack.Screen name="Dashboard">
              {props => <DashboardScreen {...props} refreshAuth={checkAuth} />}
            </Stack.Screen>
            <Stack.Screen name="AddEmployee" component={AddEmployeeScreen} />
            <Stack.Screen name="AddProject" component={AddProjectScreen} />
            <Stack.Screen name="StatusReport" component={StatusReportScreen} />
            <Stack.Screen name="ProjectList" component={ProjectListScreen} />
            <Stack.Screen name="ClientList" component={ClientList} />
            <Stack.Screen name="AddSchemesScreen" component={AddSchemesScreen} />
            <Stack.Screen name="TotalSchemeScreen" component={TotalSchemeScreen} />
            <Stack.Screen name="SchemeDetailsScreen" component={SchemeDetailsScreen} />
            <Stack.Screen name="VisitPlaceScreen" component={VisitPlaceScreen}/>
            <Stack.Screen name="VisitPlaceScreenList" component={VisitPlaceScreenList} />
            <Stack.Screen name="ApplySchemeScreen" component={ApplySchemeScreen} />
            <Stack.Screen name="ApplicationsListScreen" component={ApplicationsListScreen}/>
            <Stack.Screen name="UserFeesScreen" component={UserFeesScreen}/>
            <Stack.Screen name="TaskScreen" component={TaskScreen}/>
            <Stack.Screen name="ReportScreen" component={ReportScreen}/>
          </>
        ) : (
          <Stack.Screen name="LoginScreen">
            {props => <LoginScreen {...props} refreshAuth={checkAuth} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
