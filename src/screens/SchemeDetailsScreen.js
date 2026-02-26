import React, { useState, useEffect, useRef } from 'react';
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
import FastImage from 'react-native-fast-image';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import ImageView from 'react-native-image-viewing';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { API_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MAX_IMAGES = 6;
const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  success: '#2ecc71',
  danger: '#e74c3c',
  muted: '#7f8c8d',
};

const SchemeDetailsScreen = ({ route, navigation }) => {
  const { scheme, fromApply } = route.params;
  //alert("fromApply0"+fromApply)

  const [description, setDescription] = useState(
    scheme.governmentschemesNameInDetails,
  );
  const [images, setImages] = useState(scheme.images || []);
  const [newImages, setNewImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false); // ✅ Added deleting state

  const [visible, setIsVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const [isAdmin, setIsAdmin] = useState(false);
  const [localImages, setLocalImages] = useState([]); // images not yet from server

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

  const fetchLatestScheme = async () => {
    try {
      const res = await fetch(API_URL);
      const json = await res.json();
      if (json.schemes) {
        const updated = json.schemes.find(
          s => s.governmentschemes === scheme.governmentschemes,
        );
        if (updated) {
          setImages([...updated.images]);
          setDescription(updated.governmentschemesNameInDetails);
        }
      }
    } catch (e) {
      console.log(e);
    }
  };

  useEffect(() => {
    fetchLatestScheme();
  }, []);

  useEffect(() => {
    const loadUserData = async () => {
      const name = await AsyncStorage.getItem('adminName');
      const mobile = await AsyncStorage.getItem('adminMobile');
      const token = await AsyncStorage.getItem('adminToken');
        
      if (token === 'admin_session') {
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    };
    loadUserData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', async () => {
      const token = await AsyncStorage.getItem('adminToken');
      setIsAdmin(token === 'admin_session');
    });

    return unsubscribe;
  }, [navigation]);

  const chooseImageSource = () => {
    if (images.length + localImages.length >= MAX_IMAGES) {
      showToast(`Max ${MAX_IMAGES} images allowed`, 'error');
      return;
    }

    Alert.alert('Select Image', 'Choose image source', [
      { text: 'Camera', onPress: openCamera },
      { text: 'Gallery', onPress: openGallery },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const openCamera = async () => {
    if (Platform.OS === 'android') {
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    }

    launchCamera(
      { mediaType: 'photo', includeBase64: true, quality: 0.7 },
      res => handleImageResponse(res),
    );
  };

  const openGallery = () => {
    launchImageLibrary(
      { mediaType: 'photo', includeBase64: true, quality: 0.7 },
      res => handleImageResponse(res),
    );
  };

  const handleImageResponse = async res => {
    if (!res.assets || res.didCancel) return;

    const asset = res.assets[0];

    // 👉 Show immediately
    setLocalImages(prev => [...prev, asset.uri]);

    // 👉 Upload in background
    uploadImagesToServer(asset.base64);
  };

  const getDirectDriveUrl = url => {
    if (!url) return '';
    const match = url.match(/[-\w]{25,}/);
    return match
      ? `https://drive.google.com/uc?export=view&id=${match[0]}`
      : url;
  };

  const downloadImage = async url => {
    const directUrl = getDirectDriveUrl(url);
    if (Platform.OS === 'android' && Platform.Version < 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        showToast('Storage permission denied', 'error');
        return;
      }
    }
    showToast('Starting download...', 'success');
    const { config, fs } = ReactNativeBlobUtil;
    let PictureDir = fs.dirs.PictureDir;
    let filePath = `${PictureDir}/scheme_${Math.floor(Date.now())}.png`;

    config({
      fileCache: true,
      addAndroidDownloads: {
        useDownloadManager: true,
        notification: true,
        path: filePath,
        description: 'Downloading Image',
        mime: 'image/png',
        mediaScannable: true,
      },
    })
      .fetch('GET', directUrl)
      .then(res => {
        showToast('Image Saved to Gallery!', 'success');
        ReactNativeBlobUtil.fs.scanFile([
          { path: res.path(), mime: 'image/png' },
        ]);
      })
      .catch(err => {
        showToast('Download Failed', 'error');
        console.log(err);
      });
  };

  const pickImage = () => {
    if (images.length >= MAX_IMAGES) {
      showToast(`Max ${MAX_IMAGES} images allowed`, 'error');
      return;
    }
    launchImageLibrary({ mediaType: 'photo', includeBase64: true }, res => {
      if (res.assets?.length > 0) {
        setNewImages([res.assets[0].base64]);
        uploadImagesToServer(res.assets[0].base64);
      }
    });
  };

  const uploadImagesToServer = async base64Img => {
    setUploading(true);
    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'updateScheme',
          governmentschemes: scheme.governmentschemes,
          description,
          newImages: [base64Img],
        }),
      });

      await fetchLatestScheme(); // refresh from server
      setLocalImages([]); // remove temporary preview
      showToast('Image uploaded!', 'success');
    } catch (e) {
      showToast('Upload failed', 'error');
    }
    setUploading(false);
  };

  const deleteImage = imgUrl => {
    Alert.alert('Delete Image?', 'This action cannot be undone.', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'deleteImage',
              governmentschemes: scheme.governmentschemes,
              imageUrl: imgUrl,
            }),
          });
          setImages(prev => prev.filter(img => img !== imgUrl));
          showToast('Image deleted', 'success');
          fetchLatestScheme();
        },
      },
    ]);
  };

  const updateScheme = async () => {
    setUpdating(true); // ✅ Start Loading
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'updateScheme',
          governmentschemes: scheme.governmentschemes,
          description,
          newImages: [],
        }),
      });
      const json = await res.json();
      // alert(JSON.stringify(json));
      if (json.status === 'success') {
        showToast('Details updated successfully', 'success');
        // Small delay to let user see toast before going back
        setTimeout(() => navigation.goBack(), 1200);
      }
    } catch (e) {
      showToast('Update failed', 'error');
      setUpdating(false);
    }
  };

  const handleDeleteScheme = async () => {
    Alert.alert('Delete Scheme', 'Everything will be removed permanently!', [
      { text: 'Cancel' },
      {
        text: 'Delete All',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true); // ✅ Start Loading
          try {
            await fetch(API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'deleteScheme',
                governmentschemes: scheme.governmentschemes,
              }),
            });
            showToast('Scheme deleted successfully', 'success');
            setTimeout(() => navigation.goBack(), 1200);
          } catch (e) {
            showToast('Delete failed', 'error');
            setDeleting(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* 🍞 TOP TOAST */}
      <Animated.View
        style={[
          styles.toastContainer,
          {
            transform: [{ translateY: slideAnim }],
            backgroundColor:
              toastType === 'success' ? COLORS.success : COLORS.danger,
          },
        ]}
      >
        <Icon
          name={toastType === 'success' ? 'check-circle' : 'alert-circle'}
          size={20}
          color="#fff"
        />
        <Text style={styles.toastText}>{toastMsg}</Text>
      </Animated.View>

      {/* 🔷 COMPACT HEADER */}
      <Animatable.View
        animation="slideInDown"
        duration={600}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          >
            <Icon name="chevron-left" size={30} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {scheme.governmentschemes}
            </Text>
            <Text style={styles.headerSubtitle}>Scheme Management</Text>
          </View>
        </View>
      </Animatable.View>

      <ImageView
        images={images.map(img => ({ uri: getDirectDriveUrl(img) }))}
        imageIndex={currentIndex}
        visible={visible}
        onRequestClose={() => setIsVisible(false)}
        FooterComponent={({ imageIndex }) => (
          <View style={styles.viewFooter}>
            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={() => downloadImage(images[imageIndex])}
            >
              <Icon name="download" size={24} color="#fff" />
              <Text
                style={{ color: '#fff', marginLeft: 10, fontWeight: 'bold' }}
              >
                Save to Gallery
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <Animatable.View animation="fadeInUp" delay={300} style={styles.card}>
          <Text style={styles.sectionTitle}>Description</Text>
          <View style={styles.inputWrapper}>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              style={styles.bigInput}
              placeholder="Enter scheme details..."
            />
          </View>

          {isAdmin && (
            <View style={styles.imageHeaderRow}>
              <Text style={styles.sectionTitle}>
                Images ({images.length}/{MAX_IMAGES})
              </Text>
              <TouchableOpacity
                style={styles.addSmallBtn}
                onPress={chooseImageSource}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Icon name="camera-plus" size={22} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.imageGrid}>
            {[...images, ...localImages].map((img, i) => {
              const isLocal = i >= images.length;
              const uri = isLocal ? img : getDirectDriveUrl(img);

              return (
                <TouchableOpacity
                  key={i}
                  style={styles.imageBox}
                  onPress={() => {
                    setCurrentIndex(i);
                    setIsVisible(true);
                  }}
                >
                  <FastImage source={{ uri }} style={styles.image} />

                  {/* Delete only server images */}
                  {isAdmin && !isLocal && (
                    <TouchableOpacity
                      style={styles.imageDelete}
                      onPress={() => deleteImage(img)}
                    >
                      <Icon name="close" size={14} color="#fff" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

        </Animatable.View>
      </ScrollView>

      {/* 🔘 BOTTOM ACTION BAR */}
      {/* 🔘 BOTTOM ACTION BAR */}
{/* 🔘 BOTTOM ACTION BAR */}

{/* 🛠 ADMIN CONTROLS */}
{isAdmin && !fromApply && (
  <Animatable.View animation="fadeInUp" style={styles.bottomBar}>
    <TouchableOpacity
      style={[
        styles.updateBtn,
        (updating || deleting) && { opacity: 0.7 },
      ]}
      onPress={updateScheme}
      disabled={updating || deleting}
    >
      {updating ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <>
          <Icon name="content-save-check" size={22} color="#fff" />
          <Text style={styles.btnText}>Update Info</Text>
        </>
      )}
    </TouchableOpacity>

    <TouchableOpacity
      style={[
        styles.deleteBtn,
        (updating || deleting) && { opacity: 0.7 },
      ]}
      onPress={handleDeleteScheme}
      disabled={updating || deleting}
    >
      {deleting ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Icon name="trash-can-outline" size={22} color="#fff" />
      )}
    </TouchableOpacity>
  </Animatable.View>
)}

{/* 👤 APPLY BUTTON (FROM APPLY MENU) */}
{/* {fromApply && ( */}
  <Animatable.View animation="fadeInUp" style={styles.applyBar}>
    <TouchableOpacity
      style={styles.applyBtn}
      onPress={() =>
        navigation.navigate('ApplySchemeScreen', {
          schemeName: scheme.governmentschemes,
          schemeDetails: description,
          fromApply: fromApply,
        })
      }
    >
      <Icon name="file-document-edit-outline" size={22} color="#fff" />
      <Text style={styles.btnText}>Apply for Scheme</Text>
    </TouchableOpacity>
  </Animatable.View>
{/* )} */}

    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { marginRight: 10, marginLeft: -5 },
  headerTextGroup: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  headerSubtitle: { color: '#c5cae9', fontSize: 12 },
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
  },
  toastText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 10,
    fontSize: 13,
  },
  card: {
    margin: 16,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 20,
    elevation: 4,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 15,
    color: COLORS.primary,
    marginBottom: 10,
  },
  inputWrapper: {
    backgroundColor: '#f8f9fa',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 20,
  },
  bigInput: { padding: 15, minHeight: 120, fontSize: 14, color: '#333' },
  imageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  addSmallBtn: { backgroundColor: '#e8eaf6', padding: 8, borderRadius: 10 },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  imageBox: { width: '48%', marginBottom: 15 },
  image: { height: 130, borderRadius: 15, backgroundColor: '#eee' },
  imageDelete: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(231, 76, 60, 0.9)',
    borderRadius: 10,
    padding: 5,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
  },
  updateBtn: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.2)',
  },
  deleteBtn: {
    paddingHorizontal: 25,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: { color: '#fff', marginLeft: 10, fontSize: 15, fontWeight: 'bold' },
  viewFooter: { height: 100, justifyContent: 'center', alignItems: 'center' },
  downloadBtn: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#fff',
  },
  applyBar: {
  position: 'absolute',
  bottom: 20,
  left: 16,
  right: 16,
  backgroundColor: COLORS.primary,
  borderRadius: 20,
  elevation: 10,
},

applyBtn: {
  paddingVertical: 18,
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
},

});

export default SchemeDetailsScreen;
