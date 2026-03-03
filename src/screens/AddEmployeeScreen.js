import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {API_URL} from '../config/constants';

const AddEmployeeScreen = ({navigation}) => {
  const [clientName, setClientName] = useState('');
  const [clientMobNo, setClientMobNo] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [existingMobiles, setExistingMobiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const [panCard, setPanCard] = useState('');
  const [existingPANs, setExistingPANs] = useState([]);
  const [email, setEmail] = useState('');
  const [existingEmails, setExistingEmails] = useState([]);
  // 🍞 Toast States
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = useRef(new Animated.Value(-100)).current;

  const [totalFees, setTotalFees] = useState('');
  const [feesPaid, setFeesPaid] = useState('');
  const [months, setMonths] = useState('');

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    Animated.spring(slideAnim, {
      toValue: 50, // Position from top
      useNativeDriver: true,
      tension: 20,
      friction: 5,
    }).start();

    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 3000);
  };

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const response = await fetch(API_URL);
        const result = await response.json();
        if (result.status === 'success') {
          setExistingMobiles(result.clients.map(c => String(c.clientMobNo)));
          setExistingPANs(result.clients.map(c => String(c.panCard)));
          setExistingEmails(
            result.clients.map(c => String(c.email).toLowerCase()),
          );
        }
      } catch (err) {
        showToast('Unable to connect to server', 'error');
      }
    };
    fetchClients();
  }, []);

  const validateForm = () => {
    if (!clientName.trim()) {
      showToast('Client name is required', 'error');
      return false;
    }

    if (!clientMobNo.trim()) {
      showToast('Mobile number is required', 'error');
      return false;
    }

    if (!/^[0-9]{10}$/.test(clientMobNo)) {
      showToast('Enter valid 10-digit number', 'error');
      return false;
    }

    if (existingMobiles.includes(clientMobNo.trim())) {
      showToast('Mobile already exists', 'error');
      return false;
    }

    if (!panCard.trim()) {
      showToast('PAN Card is required', 'error');
      return false;
    }

    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panCard.toUpperCase())) {
      showToast('Invalid PAN format (ABCDE1234F)', 'error');
      return false;
    }

    if (existingPANs.includes(panCard.toUpperCase())) {
      showToast('PAN already exists', 'error');
      return false;
    }

    if (!clientAddress.trim()) {
      showToast('Address is required', 'error');
      return false;
    }

    if (!email.trim()) {
      showToast('Email is required', 'error');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim().toLowerCase())) {
      showToast('Invalid email format', 'error');
      return false;
    }

    if (existingEmails.includes(email.trim().toLowerCase())) {
      showToast('Email already exists', 'error');
      return false;
    }

    if (!totalFees.trim()) {
      showToast('Total Fees required', 'error');
      return false;
    }

    if (isNaN(totalFees)) {
      showToast('Total Fees must be number', 'error');
      return false;
    }

    if (feesPaid && isNaN(feesPaid)) {
      showToast('Fees Paid must be number', 'error');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const remainingFees = Number(totalFees || 0) - Number(feesPaid || 0);

      const payload = {
        type: 'addClient',
        clientName: clientName.trim(),
        clientMobNo: clientMobNo.trim(),
        clientAddress: clientAddress.trim(),
        panCard: panCard.toUpperCase(),
        email: email.trim().toLowerCase(),
        totalFees,
        feesPaid: feesPaid || 0,
        remainingFees,
        months: months || 0,
      };
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (result.status === 'success') {
        showToast('Client added successfully!', 'success');
        setTimeout(() => navigation.replace('Dashboard'), 1500);
      } else {
        showToast(result.message || 'Submission failed', 'error');
      }
    } catch (err) {
      showToast('Network error', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a237e" />

      {/* 🍞 ANIMATED TOP TOAST */}
      <Animated.View
        style={[
          styles.toastContainer,
          {
            transform: [{translateY: slideAnim}],
            backgroundColor: toastType === 'success' ? '#2ecc71' : '#e74c3c',
          },
        ]}>
        <Icon
          name={toastType === 'success' ? 'check-circle' : 'alert-circle'}
          size={20}
          color="#fff"
        />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      <Animatable.View
        animation="slideInDown"
        duration={800}
        style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}>
            <Icon name="chevron-left" size={28} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>Add Client</Text>
            <Text style={styles.headerSubtitle}>Create new registration</Text>
          </View>
          <Icon
            name="account-plus-outline"
            size={24}
            color="rgba(255,255,255,0.5)"
          />
        </View>
      </Animatable.View>

      <ScrollView
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Animatable.View animation="fadeInUp" delay={300} duration={800}>
          <Text style={styles.label}>Full Name</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="account-outline"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={clientName}
              onChangeText={setClientName}
              placeholder="Enter client name"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="phone-outline"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              maxLength={10}
              value={clientMobNo}
              onChangeText={setClientMobNo}
              placeholder="10-digit mobile number"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <Text style={styles.label}>Residential Address</Text>
          <View style={[styles.inputWrapper, styles.addressWrapper]}>
            <Icon
              name="map-marker-outline"
              size={20}
              color="#1a237e"
              style={[styles.inputIcon, {marginTop: 12}]}
            />
            <TextInput
              style={[styles.input, styles.addressInput]}
              multiline
              value={clientAddress}
              onChangeText={setClientAddress}
              placeholder="Enter full address"
              placeholderTextColor="#95a5a6"
              textAlignVertical="top"
            />
          </View>

          <Text style={styles.label}>PAN Card Number</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="card-account-details-outline"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={panCard}
              onChangeText={text => setPanCard(text.toUpperCase())}
              placeholder="ABCDE1234F"
              placeholderTextColor="#95a5a6"
              maxLength={10}
              autoCapitalize="characters"
            />
          </View>

          <Text style={styles.label}>Email</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="email-outline"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={text => setEmail(text.toLowerCase())}
              placeholder="example@gmail.com"
              placeholderTextColor="#95a5a6"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.label}>Total Fees</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="currency-inr"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={totalFees}
              onChangeText={setTotalFees}
              placeholder="Enter total fees"
              keyboardType="numeric"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <Text style={styles.label}>Fees Paid</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="cash"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={feesPaid}
              onChangeText={setFeesPaid}
              placeholder="Enter paid amount"
              keyboardType="numeric"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <Text style={styles.label}>Months</Text>
          <View style={styles.inputWrapper}>
            <Icon
              name="calendar-month"
              size={20}
              color="#1a237e"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={months}
              onChangeText={setMonths}
              placeholder="Installment months"
              keyboardType="numeric"
              placeholderTextColor="#95a5a6"
            />
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              (loading || !clientName || !clientMobNo || !clientAddress) &&
                styles.disabledBtn,
            ]}
            onPress={handleSubmit}
            disabled={
              loading ||
              !clientName ||
              !clientMobNo ||
              !clientAddress ||
              !panCard ||
              !email
            }
            activeOpacity={0.8}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.btnContent}>
                <Text style={styles.buttonText}>SAVE CLIENT</Text>
                <Icon name="check-circle" size={20} color="#fff" />
              </View>
            )}
          </TouchableOpacity>
        </Animatable.View>
      </ScrollView>
    </View>
  );
};

export default AddEmployeeScreen;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f4f7f6'},
  // Toast Styles
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  toastText: {color: '#fff', fontWeight: 'bold', marginLeft: 10, fontSize: 14},

  header: {
    backgroundColor: '#1a237e',
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {marginRight: 10, marginLeft: -5},
  headerTextGroup: {flex: 1},
  headerTitle: {fontSize: 20, fontWeight: 'bold', color: '#fff'},
  headerSubtitle: {color: '#9fa8da', fontSize: 12, fontWeight: '500'},
  formContainer: {padding: 20, paddingTop: 25},
  label: {
    fontWeight: '700',
    color: '#1a237e',
    marginBottom: 6,
    fontSize: 13,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 15,
    marginBottom: 15,
    elevation: 2,
  },
  inputIcon: {marginRight: 10},
  input: {flex: 1, height: 50, color: '#2c3e50', fontSize: 15},
  addressWrapper: {alignItems: 'flex-start'},
  addressInput: {height: 90, paddingTop: 12},
  button: {
    backgroundColor: '#1a237e',
    height: 55,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    elevation: 5,
  },
  btnContent: {flexDirection: 'row', alignItems: 'center'},
  disabledBtn: {backgroundColor: '#9fa8da', elevation: 0},
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginRight: 10,
  },
});
