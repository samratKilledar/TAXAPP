import React, {useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Animated,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import FastImage from 'react-native-fast-image';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import {launchImageLibrary} from 'react-native-image-picker';
import Geolocation from 'react-native-geolocation-service';
import {API_URL} from '../../config/constants';
const MAX_IMAGES = 3;
const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  success: '#2ecc71',
  danger: '#e74c3c',
  placeholder: '#64748B', // 🔥 better corporate blue-grey
};

const VisitPlaceScreen = ({navigation}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visitDate, setVisitDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('');
  const [images, setImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [errors, setErrors] = useState({});
  const [focused, setFocused] = useState(null);

  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = useRef(new Animated.Value(-100)).current;

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    Animated.spring(slideAnim, {toValue: 50, useNativeDriver: true}).start();
    setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 3000);
  };

  const formatDate = date => new Date(date).toLocaleDateString();

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) setVisitDate(selectedDate);
  };

  const getAddressFromLatLng = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      );
      const data = await res.json();
      setAddress(data.display_name || 'Address not found');
    } catch {
      setAddress('Unable to fetch address');
    }
  };

  const handleLocationCapture = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) getGeoLocation();
      else showToast('Location permission denied', 'danger');
    } else getGeoLocation();
  };

  const getGeoLocation = () => {
    setGettingLocation(true);
    Geolocation.getCurrentPosition(
      position => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLocation({latitude: lat, longitude: lng});
        getAddressFromLatLng(lat, lng);
        setGettingLocation(false);
        showToast('Location Captured!', 'success');
      },
      () => {
        setGettingLocation(false);
        Alert.alert('GPS Error', 'Please ensure GPS is ON.');
      },
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000},
    );
  };

  const pickImage = async () => {
    if (images.length >= MAX_IMAGES) {
      showToast(`Max ${MAX_IMAGES} photos allowed`, 'danger');
      return;
    }
    launchImageLibrary(
      {mediaType: 'photo', includeBase64: true, quality: 0.6},
      res => {
        if (res.assets?.length > 0) {
          setImages([...images, res.assets[0].base64]);
        }
      },
    );
  };

  const validateAndSubmit = async () => {
    let newErrors = {};
    if (!title.trim()) newErrors.title = true;
    if (!description.trim()) newErrors.description = true;
    if (!visitDate) newErrors.visitDate = true;
    if (images.length === 0) newErrors.images = true;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      showToast('Please fill all required fields', 'danger');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          type: 'addVisitLog',
          title,
          description,
          address: address || '',
          latitude: location?.latitude || '',
          longitude: location?.longitude || '',
          visitDate: visitDate.toISOString(),
          images,
        }),
      });

      // ⭐ NEW — READ SERVER RESPONSE
      const result = await res.json();
      console.log('SERVER RESPONSE:', result);

      if (result.status === 'success') {
        showToast('Visit Submitted!', 'success');
        navigation.goBack();
      } else {
        showToast(result.message || 'Server error', 'danger');
      }
    } catch (error) {
      console.log('FETCH ERROR:', error);
      showToast('Network request failed', 'danger');
    }

    setIsSubmitting(false);
  };

  return (
    <View style={{flex: 1, backgroundColor: COLORS.background}}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      <Animated.View
        style={[
          styles.toastContainer,
          {
            transform: [{translateY: slideAnim}],
            backgroundColor:
              toastType === 'success' ? COLORS.success : COLORS.danger,
          },
        ]}>
        <Icon
          name={toastType === 'success' ? 'check-circle' : 'alert-circle'}
          size={20}
          color="#fff"
        />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      <Animatable.View animation="slideInDown" style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}>
            <Icon name="chevron-left" size={32} color="#fff" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Visit Place</Text>
            <Text style={styles.headerSubtitle}>
              Mandatory Field Visit Form
            </Text>
          </View>
        </View>
      </Animatable.View>

      <ScrollView contentContainerStyle={{padding: 16}}>
        <Animatable.View animation="fadeInUp" style={styles.card}>
          <Text style={styles.label}>Visit Date *</Text>
          <TouchableOpacity
            style={styles.inputWrapper}
            onPress={() => setShowDatePicker(true)}>
            <Text style={{padding: 15, color: '#333'}}>
              {formatDate(visitDate)}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={visitDate}
              mode="date"
              display="default"
              onChange={onDateChange}
            />
          )}

          <Text style={styles.label}>Title *</Text>
          <View
            style={[
              styles.inputWrapper,
              focused === 'title' && {borderColor: COLORS.primary},
            ]}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              style={styles.input}
              placeholder="Where are you visiting?"
              placeholderTextColor={COLORS.placeholder}
              onFocus={() => setFocused('title')}
              onBlur={() => setFocused(null)}
            />
          </View>

          <Text style={styles.label}>Description *</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              style={styles.bigInput}
              placeholder="What is the purpose/result?"
              placeholderTextColor={COLORS.placeholder}
            />
          </View>

          <Text style={styles.label}>Location (Optional)</Text>
          <TouchableOpacity
            style={[styles.locationBtn, location && styles.successBg]}
            onPress={handleLocationCapture}
            disabled={gettingLocation}>
            {gettingLocation ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <>
                <Icon
                  name={location ? 'check-decagram' : 'map-marker-plus'}
                  size={24}
                  color={location ? COLORS.success : COLORS.primary}
                />
                <Text
                  style={[
                    styles.locationBtnText,
                    location && {color: COLORS.success},
                  ]}>
                  {location ? 'Location Captured' : 'Capture Visit Location'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {location && (
            <View style={styles.latLongBox}>
              <Icon name="crosshairs-gps" size={18} color={COLORS.primary} />
              <Text style={styles.latLongText}>
                Lat: {location.latitude.toFixed(5)} | Long:{' '}
                {location.longitude.toFixed(5)}
              </Text>
            </View>
          )}

          {address !== '' && (
            <View style={styles.addressBox}>
              <Icon name="map-marker" size={18} color={COLORS.primary} />
              <Text style={styles.addressText}>{address}</Text>
            </View>
          )}

          <View style={styles.imageHeaderRow}>
            <Text style={styles.label}>
              Upload Photos * ({images.length}/3)
            </Text>
            <TouchableOpacity style={styles.addBtn} onPress={pickImage}>
              <Icon name="camera" size={24} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.imageGrid}>
            {images.map((img, i) => (
              <View key={i} style={styles.imageBox}>
                <FastImage
                  source={{uri: `data:image/jpeg;base64,${img}`}}
                  style={styles.image}
                />
                <TouchableOpacity
                  style={styles.imageDelete}
                  onPress={() =>
                    setImages(images.filter((_, idx) => idx !== i))
                  }>
                  <Icon name="close-circle" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </Animatable.View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={validateAndSubmit}
          disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Submit Visit Log</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    padding: 25,
    paddingTop: 45,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTop: {flexDirection: 'row', alignItems: 'center'},
  backBtn: {marginRight: 15},
  headerTitle: {fontSize: 22, fontWeight: 'bold', color: '#fff'},
  headerSubtitle: {color: '#c5cae9', fontSize: 13},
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
  toastText: {color: '#fff', fontWeight: 'bold', marginLeft: 10},
  card: {padding: 20, backgroundColor: '#fff', borderRadius: 25, elevation: 5},
  label: {
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 8,
    marginTop: 10,
  },
  inputWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#e1e2e7',
    marginBottom: 15,
  },
  input: {padding: 15, color: '#333'},
  bigInput: {padding: 15, minHeight: 100, color: '#333'},
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: '#f0f2ff',
    marginBottom: 15,
  },
  successBg: {
    borderColor: COLORS.success,
    backgroundColor: '#eefaf2',
    borderStyle: 'solid',
  },
  locationBtnText: {marginLeft: 10, fontWeight: 'bold', color: COLORS.primary},
  latLongBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f0fe',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  latLongText: {marginLeft: 8, fontSize: 13, color: '#333'},
  imageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  addBtn: {
    borderWidth: 1,
    borderColor: '#e1e2e7',
    padding: 10,
    borderRadius: 12,
  },
  imageGrid: {flexDirection: 'row', gap: 10},
  imageBox: {width: '30%'},
  image: {width: '100%', height: 80, borderRadius: 15},
  imageDelete: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
  footer: {padding: 20},
  submitBtn: {
    backgroundColor: COLORS.primary,
    padding: 18,
    borderRadius: 20,
    alignItems: 'center',
  },
  btnText: {color: '#fff', fontWeight: 'bold', fontSize: 16},
  addressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 15,
  },
  addressText: {flex: 1, marginLeft: 8, fontSize: 13, color: '#333'},
});

export default VisitPlaceScreen;
