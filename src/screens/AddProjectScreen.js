import React, { useState } from 'react';
import { 
  ScrollView, StyleSheet, TouchableOpacity, Text, Alert, 
  Platform, ActivityIndicator, View, KeyboardAvoidingView, StatusBar 
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import InputField from '../components/InputField';
import ImagePickerBox from '../components/ImagePickerBox';
import RNFS from 'react-native-fs';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const COLORS = {
  primary: '#1a237e',
  secondary: '#5c6bc0',
  background: '#f8f9fa',
  white: '#ffffff',
  text: '#2c3e50',
  muted: '#7f8c8d'
};

/* ---------------- MOVED OUTSIDE TO PREVENT KEYBOARD HIDING ---------------- */
const FormSection = ({ title, children }) => (
  <View style={styles.sectionCard}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionDivider} />
    {children}
  </View>
);

const AddProjectScreen = ({ navigation }) => {
  // ---------------- FORM STATES ----------------
  const [projectName, setProjectName] = useState('');
  const [aadharName, setAadharName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [aadharNo, setAadharNo] = useState('');
  const [panNo, setPanNo] = useState('');
  const [aadharMobile, setAadharMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [correspondenceAddress, setCorrespondenceAddress] = useState('');
  const [education, setEducation] = useState('');
  const [unitName, setUnitName] = useState('');
  const [businessActivity, setBusinessActivity] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [note, setNote] = useState('');

  const [documents, setDocuments] = useState({});
  const [loading, setLoading] = useState(false);

  // ---------------- IMAGE HELPERS ----------------
  const handlePickImage = (key) => {
    const options = { 
        mediaType: 'photo', 
        quality: 0.5,
        saveToPhotos: true 
    };

    Alert.alert(
      'Upload Document',
      'Select a source for your photo',
      [
        { text: 'Camera', onPress: () => launchCamera(options, (res) => handleResponse(key, res)) },
        { text: 'Gallery', onPress: () => launchImageLibrary(options, (res) => handleResponse(key, res)) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleResponse = (key, response) => {
    if (response.assets && response.assets.length > 0) {
      setDocuments(prev => ({ ...prev, [key]: response.assets[0] }));
    }
  };

  const removeImage = (key) => {
    setDocuments(prev => {
      const newDocs = { ...prev };
      delete newDocs[key]; 
      return { ...newDocs };
    });
  };

  const convertToBase64 = async (image) => {
    if (!image?.uri) return "❌";
    try {
      const path = Platform.OS === 'ios' ? image.uri.replace('file://', '') : image.uri;
      return await RNFS.readFile(path, 'base64');
    } catch (e) { return "❌"; }
  };

  // ---------------- SUBMISSION ----------------
  const submitToGoogleSheet = async () => {
    setLoading(true);
    try {
      const payload = {
        projectName, aadharName, motherName, fatherName, dob, gender,
        aadharNo, panNo, aadharMobile, alternateMobile, email, address,
        correspondenceAddress, education, unitName, businessActivity,
        businessAddress, loanAmount, bankName, note,
        aadharPhoto: await convertToBase64(documents.aadhar),
        rationPhoto: await convertToBase64(documents.ration),
        leavingCert: await convertToBase64(documents.leaving),
        incomeCert: await convertToBase64(documents.income),
        panPhoto: await convertToBase64(documents.pan),
        cheque: await convertToBase64(documents.cheque),
        sanctionLetter: await convertToBase64(documents.sanction),
        loanStatement: await convertToBase64(documents.loan),
        emiSchedule: await convertToBase64(documents.emi),
        projectReport: await convertToBase64(documents.project),
        udyam: await convertToBase64(documents.udyam),
        businessPhoto: await convertToBase64(documents.business),
      };

      const response = await fetch(
        'https://script.google.com/macros/s/AKfycbyCiwsxCzCuJCytcK6odGz5MN76sRTAh56y8fRGlhZx1Lu1QdK9D61oc6hz3PGbdU7x/exec',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();
      if (result.status === 'success') {
        Alert.alert('Success', '✅ Project Data Saved Successfully!');
        navigation.goBack();
      } else {
        Alert.alert('Error', result.message || 'Submission failed');
      }
    } catch (error) {
      Alert.alert('Error', '❌ Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />
      
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="chevron-left" size={30} color={COLORS.white} />
          </TouchableOpacity>
          <View>
            <Text style={styles.welcomeText}>New Project Application</Text>
            <Text style={styles.subtitle}>Fill in the document details below</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : null}
      >
        <ScrollView 
          contentContainerStyle={styles.container} 
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
        >
          
          <FormSection title="General Information">
            <InputField label="Project Name" value={projectName} onChangeText={setProjectName} placeholder="Enter Project Title" />
            <InputField label="Aadhar Name" value={aadharName} onChangeText={aadharName => setAadharName(aadharName)} placeholder="Full Name as per Aadhar" />
          </FormSection>

          <FormSection title="Personal Details">
            <View style={styles.row}>
              <View style={{flex:1, marginRight:10}}><InputField label="Mother Name" value={motherName} onChangeText={setMotherName} /></View>
              <View style={{flex:1}}><InputField label="Father Name" value={fatherName} onChangeText={setFatherName} /></View>
            </View>
            <InputField label="Date of Birth" value={dob} onChangeText={setDob} placeholder="DD/MM/YYYY" />
            <InputField label="Gender" value={gender} onChangeText={setGender} />
            <InputField label="Education" value={education} onChangeText={setEducation} />
          </FormSection>

          <FormSection title="Identity & Contact">
            <InputField label="Aadhar Number" value={aadharNo} onChangeText={setAadharNo} keyboardType="numeric" maxLength={12} />
            <InputField label="PAN Number" value={panNo} onChangeText={setPanNo} autoCapitalize="characters" />
            <InputField label="Aadhar Linked Mobile" value={aadharMobile} onChangeText={setAadharMobile} keyboardType="phone-pad" />
            <InputField label="Alternate Mobile" value={alternateMobile} onChangeText={setAlternateMobile} keyboardType="phone-pad" />
            <InputField label="Email ID" value={email} onChangeText={setEmail} keyboardType="email-address" />
          </FormSection>

          <FormSection title="Address Details">
            <InputField label="Permanent Address" value={address} onChangeText={setAddress} multiline />
            <InputField label="Correspondence Address" value={correspondenceAddress} onChangeText={setCorrespondenceAddress} multiline />
          </FormSection>

          <FormSection title="Business & Loan Details">
            <InputField label="Unit Name" value={unitName} onChangeText={setUnitName} />
            <InputField label="Business Activity" value={businessActivity} onChangeText={setBusinessActivity} />
            <InputField label="Business Address" value={businessAddress} onChangeText={setBusinessAddress} />
            <InputField label="Loan Amount" value={loanAmount} onChangeText={setLoanAmount} keyboardType="numeric" />
            <InputField label="Bank Name" value={bankName} onChangeText={setBankName} />
            <InputField label="Note" value={note} onChangeText={setNote} />
          </FormSection>

          <FormSection title="Required Documents">
            <Text style={styles.docInfo}>Choose Camera or Gallery. Use "X" to re-upload.</Text>
            <View style={styles.docGrid}>
              {[
                { label: 'Aadhar Card', key: 'aadhar' }, { label: 'Ration Card', key: 'ration' },
                { label: 'Leaving Cert', key: 'leaving' }, { label: 'Income Cert', key: 'income' },
                { label: 'PAN Card', key: 'pan' }, { label: 'Saving Cheque', key: 'cheque' },
                { label: 'Sanction Let.', key: 'sanction' }, { label: 'Loan Statmnt', key: 'loan' },
                { label: 'EMI Schedule', key: 'emi' }, { label: 'Proj. Report', key: 'project' },
                { label: 'UDYAM Reg.', key: 'udyam' }, { label: 'Busin. Photo', key: 'business' },
              ].map((item) => (
                <View key={item.key} style={styles.tileWrapper}>
                  <ImagePickerBox 
                    label={item.label} 
                    image={documents[item.key]} 
                    onCapture={() => handlePickImage(item.key)}
                    onRemove={() => removeImage(item.key)} 
                  />
                </View>
              ))}
            </View>
          </FormSection>

          <TouchableOpacity
            style={[styles.submitBtn, loading && { backgroundColor: COLORS.muted }]}
            onPress={submitToGoogleSheet}
            disabled={loading}
          >
            {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.submitText}>🚀 Submit Application</Text>}
          </TouchableOpacity>
          
          <View style={{height: 40}} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

/* ---------------- STYLES ---------------- */
const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 5,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center' },
  backButton: { marginRight: 10 },
  welcomeText: { fontSize: 20, fontWeight: 'bold', color: COLORS.white },
  subtitle: { fontSize: 13, color: '#bdc3c7' },
  container: { padding: 16 },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 16,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.primary, marginBottom: 8 },
  sectionDivider: { height: 2, backgroundColor: '#eee', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  docGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 10 },
  tileWrapper: { 
    width: '48%', 
    height: 120, 
    marginBottom: 12, 
    backgroundColor: '#ffffff', 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: '#d1d9e6', 
    overflow: 'hidden' 
  },
  docInfo: { 
    fontSize: 12, 
    color: COLORS.secondary, 
    textAlign: 'center', 
    marginBottom: 10, 
    backgroundColor: '#e8eaf6', 
    padding: 6, 
    borderRadius: 5 
  },
  submitBtn: { backgroundColor: COLORS.primary, padding: 18, borderRadius: 12, alignItems: 'center', elevation: 5 },
  submitText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

export default AddProjectScreen;