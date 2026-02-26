import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  StatusBar,
  Platform,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { launchImageLibrary } from 'react-native-image-picker';
import { API_URL } from '../config/constants';

const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  text: '#2c3e50',
  muted: '#7f8c8d',
  danger: '#e74c3c',
  success: '#2ecc71',
};

const AddSchemesScreen = ({ navigation }) => {
  const [schemeName, setSchemeName] = useState('');
  const [schemeDetails, setSchemeDetails] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  // 🍞 Toast System
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = useRef(new Animated.Value(-100)).current;

  const showToast = (msg, type = 'success') => {
    setToastMsg(msg);
    setToastType(type);
    Animated.spring(slideAnim, {
      toValue: 50,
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

  const pickImage = async () => {
    if (images.length >= 6) {
      showToast('You can upload only 6 images', 'error');
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.7,
      includeBase64: true,
    });

    if (result.assets?.length) {
      setImages([...images, result.assets[0]]);
    }
  };

  const removeImage = (index) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
  };

  const submitScheme = async () => {
    if (!schemeName || !schemeDetails) {
      showToast('Please fill all fields', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'addScheme',
          governmentschemes: schemeName,
          governmentschemesNameInDetails: schemeDetails,
          images: images.map(i => i.base64),
        }),
      });

      const text = await res.text();
      
      if (!text || text.trim().startsWith('<')) {
        throw new Error('Server returned invalid response');
      }

      const json = JSON.parse(text);

      if (json.status === 'success') {
        showToast('Scheme added successfully!', 'success');
        setTimeout(() => navigation.goBack(), 1500);
      } else {
        showToast(json.message || 'Failed to save', 'error');
      }
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      {/* 🍞 TOP TOAST */}
      <Animated.View style={[
          styles.toastContainer, 
          { transform: [{ translateY: slideAnim }], backgroundColor: toastType === 'success' ? COLORS.success : COLORS.danger }
        ]}>
        <Icon name={toastType === 'success' ? 'check-circle' : 'alert-circle'} size={20} color="#fff" />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      {/* 🔷 COMPACT HEADER */}
      <Animatable.View animation="slideInDown" duration={800} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Icon name="chevron-left" size={30} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>Add Scheme</Text>
            <Text style={styles.headerSubtitle}>New government registration</Text>
          </View>
          <Icon name="file-document-edit-outline" size={24} color="rgba(255,255,255,0.4)" />
        </View>
      </Animatable.View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animatable.View animation="fadeInUp" delay={300} duration={800}>
          
          <Text style={styles.label}>Scheme Title</Text>
          <View style={styles.inputWrapper}>
            <Icon name="tag-outline" size={20} color={COLORS.primary} style={styles.inputIcon} />
            <TextInput
              placeholder="Enter scheme name"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              value={schemeName}
              onChangeText={setSchemeName}
            />
          </View>

          <Text style={styles.label}>Scheme Description</Text>
          <View style={[styles.inputWrapper, styles.addressWrapper]}>
            <Icon name="text-box-outline" size={20} color={COLORS.primary} style={[styles.inputIcon, { marginTop: 12 }]} />
            <TextInput
              placeholder="Enter complete scheme details"
              placeholderTextColor={COLORS.muted}
              style={[styles.input, styles.addressInput]}
              multiline
              numberOfLines={4}
              value={schemeDetails}
              onChangeText={setSchemeDetails}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.imageHeader}>
             <Text style={styles.label}>Upload Images ({images.length}/6)</Text>
             {images.length > 0 && (
               <TouchableOpacity onPress={() => setImages([])}>
                 <Text style={{color: COLORS.danger, fontSize: 12, fontWeight: '700'}}>Clear All</Text>
               </TouchableOpacity>
             )}
          </View>

          <View style={styles.imageRow}>
            {images.map((img, i) => (
              <View key={i} style={styles.imageContainer}>
                <Image source={{ uri: img.uri }} style={styles.image} />
                <TouchableOpacity style={styles.removeBadge} onPress={() => removeImage(i)}>
                  <Icon name="close-circle" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            ))}

            {images.length < 6 && (
              <TouchableOpacity style={styles.addImage} onPress={pickImage} activeOpacity={0.6}>
                <Icon name="camera-plus-outline" size={30} color={COLORS.primary} />
                <Text style={styles.addText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity 
            style={[styles.button, (loading || !schemeName || !schemeDetails) && styles.disabledBtn]} 
            onPress={submitScheme}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.btnContent}>
                <Text style={styles.buttonText}>SAVE SCHEME</Text>
                <Icon name="cloud-upload" size={20} color="#fff" style={{marginLeft: 8}} />
              </View>
            )}
          </TouchableOpacity>
        </Animatable.View>
      </ScrollView>
    </View>
  );
};

export default AddSchemesScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  // Toast
  toastContainer: {
    position: 'absolute', top: 0, left: 20, right: 20, zIndex: 9999,
    flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 12,
    elevation: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5,
  },
  toastText: { color: '#fff', fontWeight: 'bold', marginLeft: 10, fontSize: 14 },

  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 25, paddingHorizontal: 20,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { marginRight: 10, marginLeft: -5 },
  headerTextGroup: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { color: '#9fa8da', fontSize: 12, fontWeight: '500' },

  formContainer: { padding: 20, paddingTop: 25 },
  label: { fontWeight: '700', color: COLORS.primary, marginBottom: 6, fontSize: 13, marginLeft: 4 },
  
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, borderWidth: 1, borderColor: '#e0e0e0',
    paddingHorizontal: 15, marginBottom: 15, elevation: 2,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, height: 50, color: COLORS.text, fontSize: 15 },
  addressWrapper: { alignItems: 'flex-start' },
  addressInput: { height: 100, paddingTop: 12 },

  imageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  imageRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 5 },
  imageContainer: { marginRight: 10, marginBottom: 10 },
  image: { width: 95, height: 95, borderRadius: 15, backgroundColor: '#eee' },
  removeBadge: { position: 'absolute', top: -5, right: -5, backgroundColor: '#fff', borderRadius: 10 },
  
  addImage: {
    width: 95, height: 95, borderRadius: 15, borderWidth: 2,
    borderColor: COLORS.primary, borderStyle: 'dashed',
    justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(26, 35, 126, 0.05)',
  },
  addText: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginTop: 4 },

  button: {
    backgroundColor: COLORS.primary, height: 55, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginTop: 20, elevation: 5,
  },
  btnContent: { flexDirection: 'row', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  disabledBtn: { backgroundColor: '#9fa8da', elevation: 0 },
});