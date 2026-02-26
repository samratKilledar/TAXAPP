import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ImagePickerBox = ({ label, image, onCapture, onRemove }) => {
  return (
    <View style={styles.tileContainer}>
      <Text style={styles.label}>{label}</Text>
      {image && image.uri ? (
        <View style={styles.previewWrapper}>
          <Image source={{ uri: image.uri }} style={styles.previewImage} />
          
          {/* THE RED X DELETE BUTTON */}
          <TouchableOpacity 
            style={styles.deleteBadge} 
            onPress={onRemove}
            activeOpacity={0.8}
          >
            <Icon name="close-circle" size={28} color="#d32f2f" />
          </TouchableOpacity>

          <View style={styles.overlay}>
            <Text style={styles.overlayText}>Captured</Text>
          </View>
        </View>
      ) : (
        <TouchableOpacity style={styles.placeholder} onPress={onCapture} activeOpacity={0.6}>
          <Icon name="camera-plus" size={30} color="#1a237e" />
          {/* <Text style={styles.label}>{label}</Text> */}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  tileContainer: { width: '100%', height: '100%' },
  previewWrapper: { width: '100%', height: '100%', position: 'relative' },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9f9f9' },
  label: { fontSize: 11, color: '#1a237e', textAlign: 'center', marginTop: 5, fontWeight: 'bold' },
  deleteBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#fff',
    borderRadius: 15,
    elevation: 5,
  },
  overlay: { position: 'absolute', bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', width: '100%', paddingVertical: 4 },
  overlayText: { color: '#fff', fontSize: 10, textAlign: 'center', fontWeight: 'bold' }
});

export default ImagePickerBox;