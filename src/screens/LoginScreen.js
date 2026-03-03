import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  StatusBar,
  useWindowDimensions,
  ActivityIndicator,
  //Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {API_URL} from '../config/constants';
import messaging from '@react-native-firebase/messaging';
import COLORS from '../config/colors';
import AppToast from '../components/AppToast';


const bgImages = [
  'https://images.unsplash.com/photo-1554224155-6726b3ff858f?q=80&w=2000&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1454165833767-027ffea7028c?q=80&w=2000&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1543269865-cbf427effbad?q=80&w=2000&auto=format&fit=crop',
];
// const COLORS = {
//   success: '#2ecc71',
//   danger: '#e74c3c',
// };

const LoginScreen = ({refreshAuth}) => {
  const {width: windowWidth} = useWindowDimensions();

  // USER
const [identifier, setIdentifier] = useState('');
  const [userLoading, setUserLoading] = useState(false);

  // BG SLIDER
  const [bgIndex, setBgIndex] = useState(0);
  const [otpVisible, setOtpVisible] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');

  // ADMIN
  const [adminVisible, setAdminVisible] = useState(false);
  const [adminName, setAdminName] = useState('samratkilledar');
  const [adminMobile, setAdminMobile] = useState('7798417997');
  const [adminPassword, setAdminPassword] = useState('Password@1234');
  const [rememberAdmin, setRememberAdmin] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [otpLoading, setOtpLoading] = useState(false);

  // const [toastMsg, setToastMsg] = useState('');
  // const [toastType, setToastType] = useState('success');
  // const slideAnim = useRef(new Animated.Value(-100)).current;

  // const showToast = (title, msg, type = 'danger') => {
  //   setToastMsg(msg);
  //   setToastType(type);
  //   Animated.spring(slideAnim, {toValue: 60, useNativeDriver: true}).start();
  //   setTimeout(() => {
  //     Animated.timing(slideAnim, {
  //       toValue: -100,
  //       duration: 300,
  //       useNativeDriver: true,
  //     }).start();
  //   }, 3000);
  // };

  const toastRef = useRef(null);

  const isLargeScreen = windowWidth > 768;
  const cardWidth = isLargeScreen ? 450 : '100%';


  // Background slideshow
  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex(prev => (prev + 1) % bgImages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // 🔵 USER LOGIN
const handleUserLogin = async () => {

  if (!identifier.trim()) {
    toastRef.current?.show('Enter Mobile or PAN', 'danger');
    return;
  }

  setUserLoading(true);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        type: 'sendUserOtp',
        identifier: identifier.trim(),
      }),
    });

    const json = await response.json();

    if (json.status === 'success') {
      setOtpVisible(true);
      toastRef.current?.show('OTP sent to registered email', 'success');
    } else {
      toastRef.current?.show('User not registered', 'danger');
    }

  } catch (error) {
    toastRef.current?.show('Network Error', 'danger');
  }

  setUserLoading(false);
};


const verifyOtp = async () => {

  if (enteredOtp.length !== 6) {
    toastRef.current?.show('Enter valid 6 digit OTP', 'danger');
    return;
  }

  setOtpLoading(true);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({
        type: 'verifyUserOtp',
        identifier: identifier,
        otp: enteredOtp,
      }),
    });

    const json = await response.json();

    if (json.status === 'success') {

      // ✅ GET CLIENT FCM TOKEN
      const fcmToken = await messaging().getToken();

      // ✅ SAVE TOKEN TO SHEET2
      await fetch(API_URL, {
        method: 'POST',
        body: JSON.stringify({
          type: 'saveClientToken',
          clientMobNo: json.clientMobNo,
          fcmToken: fcmToken,
        }),
      });

      await AsyncStorage.setItem('userToken', 'active_session');
      await AsyncStorage.setItem('clientMobile', json.clientMobNo);
      await AsyncStorage.setItem('clientName', json.clientName);

      setOtpVisible(false);
      refreshAuth();

    } else if (json.status === 'expired') {
      toastRef.current?.show('OTP expired', 'danger');
    } else {
      toastRef.current?.show('Invalid OTP', 'danger');
    }

  } catch (error) {
    toastRef.current?.show('Verification failed', 'danger');
  }

  setOtpLoading(false);
};


  const getFCMToken = async () => {
    try {
      const token = await messaging().getToken();
      console.log('ADMIN FCM TOKEN:====>>>>', token);
      return token;
    } catch (e) {
      console.log('Token error:', e);
      return null;
    }
  };

  // 🔴 ADMIN LOGIN
  const handleAdminLogin = async () => {
    if (!adminName || adminMobile.length !== 10 || !adminPassword) {
      toastRef.current?.show(
        '',
        'Please fill all admin details correctly.',
        'danger',
      );
      return;
    }

    setUpdating(true);
    try {
      const response = await fetch(
        'https://docs.google.com/spreadsheets/d/1mvdmRZwBnQHbkc_3xNXDvUPE01wynnwvcjbMiZuvd84/gviz/tq?tqx=out:csv',
      );
      const text = await response.text();
      const rows = text.split('\n').slice(1);
      let isValidAdmin = false;

      rows.forEach(row => {
        const [name, mob, pass] = row.replace(/"/g, '').split(',');
        if (
          name?.trim() === adminName.trim() &&
          mob?.trim() === adminMobile.trim() &&
          pass?.trim() === adminPassword.trim()
        ) {
          isValidAdmin = true;
        }
      });

      if (isValidAdmin) {
        const fcmToken = await getFCMToken();

        // 🔥 SAVE TOKEN TO SHEET
        if (fcmToken) {
          await fetch(API_URL, {
            method: 'POST',
            body: JSON.stringify({
              type: 'saveAdminToken',
              adminName,
              adminMobNo: adminMobile,
              password: adminPassword,
              fcmToken,
            }),
          });
        }

        await AsyncStorage.setItem('adminToken', 'admin_session');
        await AsyncStorage.setItem('adminName',adminName);
        await AsyncStorage.setItem('adminMobile',adminMobile);
        await AsyncStorage.setItem(
          'rememberAdmin',
          rememberAdmin ? 'true' : 'false',
        );
        setAdminVisible(false);
        refreshAuth();
      } else {
        // Alert.alert('Access Denied', 'Invalid credentials.');
        setAdminVisible(false);
        toastRef.current?.show('Invalid credentials.', 'danger');
      }
    } catch (error) {
      //Alert.alert('Error', 'Server connection failed.');
      setAdminVisible(false);
      toastRef.current?.show('Please check internet connection', 'danger');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <ImageBackground
      source={{uri: bgImages[bgIndex]}}
      style={styles.background}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />
      <AppToast ref={toastRef} />

      {/* <Animated.View
        style={[
          styles.toastContainer,
          {
            transform: [{translateY: slideAnim}],
            backgroundColor:toastType === 'success' ? COLORS.success : COLORS.danger,

          },
        ]}>
        <Icon
          name={toastType === 'success' ? 'check-circle' : 'alert-circle'}
          size={20}
          color="#fff"
        />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View> */}

      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flexContainer}>
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            showsVerticalScrollIndicator={false}>
            <View style={[styles.responsiveWrapper, {width: cardWidth}]}>
              <View style={styles.logoSection}>
                <View style={styles.iconCircle}>
                  <Icon name="finance" size={50} color="#1a237e" />
                </View>
                <Text style={styles.brandTitle}>TaxFlow</Text>
                <Text style={styles.brandTagline}>
                  Your Finance, Simplified.
                </Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>
                  Enter mobile number to continue
                </Text>

                <View style={styles.inputWrapper}>
                  <Icon
                    name="phone-outline"
                    size={22}
                    color="#1a237e"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                  //  keyboardType="numeric"
                    maxLength={10}
placeholder="Enter Mobile or PAN"
                    placeholderTextColor="#7f8c8d"
value={identifier}
onChangeText={text => setIdentifier(text.toUpperCase())}
autoCapitalize="characters"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.button, userLoading && {opacity: 0.7}]}
                  onPress={handleUserLogin}
                  disabled={userLoading}>
                  {userLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.buttonText}>LOGIN AS USER</Text>
                      <Icon name="chevron-right" size={24} color="#fff" />
                    </>
                  )}
                </TouchableOpacity>

                <View style={styles.dividerContainer}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>SECURE ADMIN PORTAL</Text>
                  <View style={styles.dividerLine} />
                </View>

                <TouchableOpacity
                  style={styles.adminOutlineBtn}
                  onPress={() => setAdminVisible(true)}>
                  <Icon name="shield-lock-outline" size={20} color="#1a237e" />
                  <Text style={styles.adminOutlineText}>ADMIN LOGIN</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* ADMIN MODAL */}
      <Modal
        transparent
        animationType="slide"
        visible={adminVisible}
        onRequestClose={() => setAdminVisible(false)}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View
              style={[
                styles.modalCard,
                {width: isLargeScreen ? 450 : windowWidth * 0.9},
              ]}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Admin Access</Text>
                  <Text style={styles.modalSubtitle}>
                    Please verify your credentials
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setAdminVisible(false)}>
                  <Icon name="close-circle" size={30} color="#e74c3c" />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <Text style={styles.fieldLabel}>Username</Text>
                <View style={styles.modalInputWrapper}>
                  <Icon
                    name="account-outline"
                    size={20}
                    color="#1a237e"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.modalInput}
                    value={adminName}
                    onChangeText={setAdminName}
                  />
                </View>

                <Text style={styles.fieldLabel}>Mobile Number</Text>
                <View style={styles.modalInputWrapper}>
                  <Icon
                    name="phone-outline"
                    size={20}
                    color="#1a237e"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.modalInput}
                    keyboardType="numeric"
                    maxLength={10}
                    value={adminMobile}
                    onChangeText={setAdminMobile}
                  />
                </View>

                <Text style={styles.fieldLabel}>Password</Text>
                <View style={styles.modalInputWrapper}>
                  <Icon
                    name="lock-outline"
                    size={20}
                    color="#1a237e"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.modalInput}
                    secureTextEntry
                    value={adminPassword}
                    onChangeText={setAdminPassword}
                  />
                </View>

                <TouchableOpacity
                  style={styles.checkboxContainer}
                  onPress={() => setRememberAdmin(!rememberAdmin)}>
                  <Icon
                    name={
                      rememberAdmin
                        ? 'checkbox-marked'
                        : 'checkbox-blank-outline'
                    }
                    size={26}
                    color="#1a237e"
                  />
                  <Text style={styles.checkboxLabel}>
                    Remember me for one-time login
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.button}
                  onPress={handleAdminLogin}
                  disabled={updating}>
                  {updating ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Text style={styles.buttonText}>AUTHENTICATE</Text>
                      <Icon name="shield-check" size={22} color="#fff" />
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

     
<Modal
  transparent
  animationType="fade"
  visible={otpVisible}
  onRequestClose={() => {}}
>
  <View style={styles.modalOverlay}>
    <View style={styles.otpCard}>
      <Text style={styles.otpTitle}>Verify OTP</Text>
      <Text style={styles.otpSubtitle}>
        Enter the 6 digit code sent to your email
      </Text>

      <TextInput
        style={styles.otpInput}
        keyboardType="numeric"
        maxLength={6}
        value={enteredOtp}
        onChangeText={setEnteredOtp}
        placeholder="------"
        placeholderTextColor="#999"
      />

      <TouchableOpacity
        style={styles.otpButton}
        onPress={verifyOtp}
        disabled={otpLoading}
      >
        {otpLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.otpButtonText}>VERIFY OTP</Text>
        )}
      </TouchableOpacity>
    </View>
  </View>
</Modal>


    </ImageBackground>
  );
};

export default LoginScreen;
const styles = StyleSheet.create({
  background: {flex: 1},
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
  },

  flexContainer: {flex: 1},
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  responsiveWrapper: {alignItems: 'center', maxWidth: 500},
  logoSection: {alignItems: 'center', marginBottom: 30},
  iconCircle: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 50,
    marginBottom: 10,
    elevation: 5,
  },
  brandTitle: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.white,
  },
  brandTagline: {
    color: COLORS.white,
    fontSize: 14,
    opacity: 0.9,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 25,
    padding: 35,
    width: '100%',
    elevation: 15,
  },

  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textGray,
    marginBottom: 30,
    textAlign: 'center',
    fontSize: 14,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.light,
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  input: {
    flex: 1,
    height: 55,
    color: COLORS.textDark,
    fontSize: 16,
  },

  inputIcon: {marginRight: 12},
  button: {
    backgroundColor: COLORS.primary,
    height: 60,
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonText: {color: '#fff', fontWeight: 'bold', fontSize: 16, marginRight: 8},
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 30,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.divider,
  },
  dividerText: {
    marginHorizontal: 12,
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },

  adminOutlineBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#1a237e',
  },
  adminOutlineText: {color: '#1a237e', fontWeight: 'bold', marginLeft: 10},
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.modalOverlay,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  modalSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
  },

  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 25,
    padding: 25,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 15,
    marginBottom: 15,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a237e',
    marginBottom: 8,
  },
  modalInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f2f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ced4da',
  },
  modalInput: {flex: 1, height: 50, color: '#2f3640'},
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingLeft: 5,
  },
  checkboxLabel: {
    marginLeft: 10,
    color: '#444',
    fontSize: 14,
    fontWeight: '500',
  },
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
  },
  toastText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 10,
  },

  otpCard: {
  width: '85%',
  backgroundColor: '#fff',
  borderRadius: 20,
  padding: 25,
  elevation: 20,
},

otpTitle: {
  fontSize: 22,
  fontWeight: 'bold',
  color: COLORS.primary,
  textAlign: 'center',
},

otpSubtitle: {
  fontSize: 13,
  color: COLORS.textMuted,
  textAlign: 'center',
  marginVertical: 10,
},

otpInput: {
  height: 55,
  borderWidth: 2,
  borderColor: COLORS.primary,
  borderRadius: 15,
  textAlign: 'center',
  fontSize: 20,
  letterSpacing: 8,
  color: '#000',
  marginVertical: 20,
},

otpButton: {
  backgroundColor: COLORS.primary,
  height: 55,
  borderRadius: 15,
  justifyContent: 'center',
  alignItems: 'center',
},

otpButtonText: {
  color: '#fff',
  fontWeight: 'bold',
  fontSize: 16,
},

});
