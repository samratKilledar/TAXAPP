import React, {useState, useEffect, useCallback} from 'react';
import {sendPushToAdmins} from '../../services/NotificationService';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ToastAndroid,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary} from 'react-native-image-picker';
import {API_URL_SCHEMADETAILS, API_URL} from '../../config/constants';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const showToast = msg => {
  if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
  else console.log(msg);
};

// ✅ MEMOIZED COMPONENTS
const Section = React.memo(({title, children}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
));

const Field = React.memo(
  ({
    label,
    value,
    onChangeText,
    required,
    placeholder = 'Enter here...',
    keyboardType = 'default',
    editable = true,
    maxLength,
  }) => (
    <View style={styles.fieldBox}>
      <Text style={styles.label}>
        {label} {required && <Text style={{color: 'red'}}>*</Text>}
      </Text>
      <TextInput
        style={[styles.input, !editable && styles.disabledInput]}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor="#999"
        keyboardType={keyboardType}
        editable={editable}
        selectTextOnFocus={editable}
        focusable={editable}
        maxLength={maxLength}
      />
    </View>
  ),
);

const DocButton = React.memo(({label, onPress, uploaded}) => (
  <TouchableOpacity style={styles.docBtn} onPress={onPress}>
    <Icon
      name={uploaded ? 'check-circle' : 'file-upload-outline'}
      size={20}
      color={uploaded ? '#2ecc71' : '#0d47a1'}
    />
    <Text style={styles.docText}>{label}</Text>
    {uploaded && <Text style={styles.uploadedTag}>Selected</Text>}
  </TouchableOpacity>
));

const ApplySchemeScreen = ({route, navigation}) => {
  const {schemeName} = route.params || {};
  const fromApply = route?.params?.fromApply || false;
  //alert(fromApply)
  //alert(JSON.stringify(route))
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    aadhar: '',
    name: '',
    agency: '',
    mobile: '',
    gender: '',
    dob: '',
    education: '',
    address: '',
    district: '',
    taluka: '',
    city: '',
    pincode: '',
    unitLocation: '',
    industry: '',
    product: '',
    activityType: '',
    edpCompleted: '',
  });

  const [documents, setDocuments] = useState({
    aadharPhoto: null,
    panPhoto: null,
    bankStatement: null,
    applicantPhoto: null,
  });

  useEffect(() => {
    const fetchMobile = async () => {
      try {
        const storedMobile = await AsyncStorage.getItem('clientMobile');
        if (storedMobile) {
          setFormData(prev => ({...prev, mobile: storedMobile}));
        }
      } catch (e) {
        console.error('Error fetching mobile', e);
      }
    };
    fetchMobile();
  }, []);

  const updateField = useCallback((key, value) => {
    setFormData(prev => ({...prev, [key]: value}));
  }, []);

  const pickDocument = useCallback(key => {
    launchImageLibrary(
      {mediaType: 'photo', includeBase64: true, quality: 0.7},
      res => {
        if (res.didCancel) return;
        if (res.assets?.length > 0) {
          setDocuments(prev => ({...prev, [key]: res.assets[0]}));
          showToast('Document selected');
        }
      },
    );
  }, []);

  //   const sendPushNotifications = async (tokens, applicantName, scheme) => {
  //     // ⚠️ For FCM V1, you need an OAuth2 Access Token.
  //     // Static 'Server Keys' are deprecated.
  //     const ACCESS_TOKEN = 'b5a8d78fe8c5aeee53927a045468188b08efa783';
  //     const PROJECT_ID = 'office-app-6dd2d';

  //     for (const token of tokens) {
  //       const message = {
  //         message: {
  //           token: token,
  //           notification: {
  //             title: 'New Application Received!',
  //             body: `${applicantName} applied for ${scheme || 'Scheme'}`,
  //           },
  //         },
  //       };

  //     try {
  //       const response = await fetch(
  //         `https://fcm.googleapis.com/v1/projects/${PROJECT_ID}/messages:send`,
  //         {
  //           method: 'POST',
  //           headers: {
  //             'Content-Type': 'application/json',
  //             'Authorization': `Bearer ${ACCESS_TOKEN}`,
  //           },
  //           body: JSON.stringify(message),
  //         }
  //       );
  // alert(1)
  //       const resJson = await response.json();
  //       alert(token+"=="+JSON.stringify(resJson))
  //       if (response.ok) {
  //         // ✅ SUCCESS: Firebase accepted the message
  //         console.log(`✅ Notification sent to ${token.substring(0, 10)}...`, resJson);
  //       } else {
  //         // ❌ API ERROR: Firebase rejected the request (e.g. 401 Unauthorized, 404 Not Found)
  //         console.error(`❌ FCM API Error (${response.status}):`, resJson);

  //         if (response.status === 401) {
  //           showToast("Push Error: Access Token expired or invalid.");
  //         } else if (response.status === 404) {
  //           console.warn("This device token is no longer valid.");
  //         }
  //       }
  //     } catch (error) {
  //       // 🌐 NETWORK ERROR: No internet or DNS failure
  //       console.error('🌐 Network Failure:', error.message);
  //       showToast('Check your internet connection');
  //     }
  //     }
  //   };
const isValidMobile = mobile => {
  return /^[6-9]\d{9}$/.test(mobile);
};

  const submitForm = async () => {
    const {aadhar, agency, mobile, name} = formData;
    if (!aadhar.trim()) {
      showToast('Aadhar is required');
      return;
    }

    if (!agency.trim()) {
      showToast('Agency is required');
      return;
    }

    if (!mobile.trim()) {
      showToast('Mobile number is required');
      return;
    }
   // alert(mobile)
    if (!isValidMobile(mobile)) {
      showToast('Enter valid 10-digit mobile number');
      return;
    }
   // alert(11)

    setLoading(true);
    try {
      const payload = {
        schemeName: schemeName || 'CMEGP',
        AadharCardNo: aadhar,
        NameofApplicant: name,
        SponsoringAgency: agency,
        SelectDistrict: formData.district,
        Gender: formData.gender,
        DateofBirth: formData.dob,
        EducationalQualification: formData.education,
        CommunicationAddress: formData.address,
        TalukaBlock1: formData.taluka,
        VillageCity1: formData.city,
        PinCode1: formData.pincode,
        MobileNo: mobile,
        UnitLocation: formData.unitLocation,
        IndustryActivityName: formData.industry,
        ProductDescription: formData.product,
        TypeofActivity: formData.activityType,
        EDPTrainingCompleted: formData.edpCompleted,
        uploadAadharCard: documents.aadharPhoto?.base64 || '',
        uploadPanCard: documents.panPhoto?.base64 || '',
        uploadBankStatement: documents.bankStatement?.base64 || '',
        uploadApplicantPhoto: documents.applicantPhoto?.base64 || '',
      };

      const res = await fetch(API_URL_SCHEMADETAILS, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (json.status === 'success') {
        try {
          const resApi = await fetch(API_URL, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              type: 'notifyAdmins',
              applicantName: name,
              schemeName: schemeName || 'Scheme',
              mobile: mobile,
            }),
          });
          if (json.status === 'success') {
            showToast('Application Submitted!');
            // const adminTokens = ["dxHQCLjjSV6ModWK863Wr9:APA91bEah0pxDgq-tutIh3AbF0g1Qii0RPSiMxaOlhrJ0OltNx3q19fU-YfsmL7ZROnqemzocqm37z2jWGK61-h0dcEfc6nc2rJ0C7rw0QkU-_GSO2rFguY", "db2ZxYjYRZqbXei7hSWHOl:APA91bG8cy5VafjkITVsL-pwOnXUOWGKTh4XJfIVqzGYamTB7C6_IvoDr47FWcumgMJMtFpo5cmBZgUnjA0COYcVIQHzPbF4hlI3GkClMhsA2_HizVuYVi0"];
            // console.log("--------------------")
            // await sendPushToAdmins(adminTokens, name, schemeName || 'CMEGP');

            try {
                              console.log('Final Token Array:');

              const res = await fetch(`${API_URL}?type=adminTokens`);
              const json = await res.json();
              console.log('Final Token Array:');

              if (json.status === 'success') {
                console.log('Admin Tokens:', json.tokens);

                // This is array like:
                // [
                //   { adminName: "Rahul", adminMobNo: "9999999999", fcmToken: "AAA..." },
                //   { adminName: "Amit", adminMobNo: "8888888888", fcmToken: "BBB..." }
                // ]
                const adminTokens = json.tokens
                  .map(item => item.fcmToken)
                  .filter(Boolean);

                console.log('Final Token Array:', adminTokens);

                await sendPushToAdmins(
                  adminTokens,
                  name,
                  schemeName || 'CMEGP',
                );

                //return json.tokens.map(t => t.fcmToken); // return only tokens
              }
            } catch (err) {
              console.log('Token Fetch Error', err);
            }
          }
        } catch (notifyErr) {
          console.log('Notification trigger failed', notifyErr);
        }

        navigation.navigate('Dashboard');
      } else {
        showToast(json.message || 'Submission failed');
      }
    } catch (e) {
      showToast('Server error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: '#eef2f7'}}>
      <StatusBar barStyle="light-content" backgroundColor="#0d47a1" />

      <View style={styles.headerWrapper}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{schemeName || 'Application'}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{flex: 1}}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled">
            <Section title="Applicant Details">
              <Field
                label="Aadhar Card No"
                value={formData.aadhar}
                onChangeText={v => updateField('aadhar', v)}
                required
                keyboardType="numeric"
                placeholder="123412341234"
              />
              <Field
                label="Name of Applicant"
                value={formData.name}
                onChangeText={v => updateField('name', v)}
                placeholder="Rahul Sharma"
              />
              <Field
                label="Sponsoring Agency"
                value={formData.agency}
                onChangeText={v => updateField('agency', v)}
                required
                placeholder="DIC Office"
              />
              <Field
                label="Mobile Number"
                value={formData.mobile}
                onChangeText={v =>
                  updateField('mobile', v.replace(/[^0-9]/g, ''))
                }
                keyboardType="phone-pad"
                editable={fromApply}
                maxLength={10}
              />

              <Field
                label="Gender"
                value={formData.gender}
                onChangeText={v => updateField('gender', v)}
                placeholder="Male/Female"
              />
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setShowDatePicker(true);
                }}
                activeOpacity={0.8}>
                <View pointerEvents="none">
                  <Field
                    label="Date of Birth"
                    value={formData.dob}
                    placeholder="DD/MM/YYYY"
                    editable={false}
                  />
                </View>
              </TouchableOpacity>
              <Field
                label="Educational Qualification"
                value={formData.education}
                onChangeText={v => updateField('education', v)}
                placeholder="Graduate"
              />
            </Section>

            <Section title="Communication Address">
              <Field
                label="Address"
                value={formData.address}
                onChangeText={v => updateField('address', v)}
              />
              <Field
                label="District"
                value={formData.district}
                onChangeText={v => updateField('district', v)}
              />
              <Field
                label="Taluka/Block"
                value={formData.taluka}
                onChangeText={v => updateField('taluka', v)}
              />
              <Field
                label="Village/City"
                value={formData.city}
                onChangeText={v => updateField('city', v)}
              />
              <Field
                label="Pin Code"
                value={formData.pincode}
                onChangeText={v => updateField('pincode', v)}
                keyboardType="numeric"
              />
            </Section>

            <Section title="Proposed Unit Details">
              <Field
                label="Unit Location"
                value={formData.unitLocation}
                onChangeText={v => updateField('unitLocation', v)}
              />
              <Field
                label="Industry / Activity"
                value={formData.industry}
                onChangeText={v => updateField('industry', v)}
              />
              <Field
                label="Product Description"
                value={formData.product}
                onChangeText={v => updateField('product', v)}
              />
              <Field
                label="Type of Activity"
                value={formData.activityType}
                onChangeText={v => updateField('activityType', v)}
              />
              <Field
                label="EDP Completed"
                value={formData.edpCompleted}
                onChangeText={v => updateField('edpCompleted', v)}
              />
            </Section>

            <Section title="Required Documents">
              <DocButton
                label="Upload Aadhar Card"
                uploaded={!!documents.aadharPhoto}
                onPress={() => pickDocument('aadharPhoto')}
              />
              <DocButton
                label="Upload PAN Card"
                uploaded={!!documents.panPhoto}
                onPress={() => pickDocument('panPhoto')}
              />
              <DocButton
                label="Upload Bank Statement"
                uploaded={!!documents.bankStatement}
                onPress={() => pickDocument('bankStatement')}
              />
              <DocButton
                label="Upload Applicant Photo"
                uploaded={!!documents.applicantPhoto}
                onPress={() => pickDocument('applicantPhoto')}
              />
            </Section>

            <TouchableOpacity
              style={[styles.submitBtn, loading && {opacity: 0.7}]}
              onPress={submitForm}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Icon name="send" size={18} color="#fff" />
                  <Text style={styles.submitText}> Submit Application</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      {showDatePicker && (
        <DateTimePicker
          value={
            formData.dob
              ? new Date(formData.dob.split('/').reverse().join('-'))
              : new Date()
          }
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={new Date()}
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              updateField('dob', selectedDate.toLocaleDateString('en-GB'));
            }
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    backgroundColor: '#0d47a1',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingBottom: 25,
    elevation: 10,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 19,
    fontWeight: 'bold',
    marginLeft: 15,
  },
  container: {padding: 16, paddingBottom: 60},
  section: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 14,
    marginBottom: 15,
    elevation: 3,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 12,
    color: '#0d47a1',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 5,
  },
  fieldBox: {marginBottom: 12},
  label: {fontSize: 13, marginBottom: 5, color: '#444', fontWeight: '500'},
  input: {
    backgroundColor: '#f8f9fb',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    color: '#000',
    fontSize: 14,
  },
  disabledInput: {backgroundColor: '#eceff1', color: '#78909c'},
  docBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#f0f7ff',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#d1e3f8',
    borderStyle: 'dashed',
  },
  docText: {marginLeft: 10, fontSize: 13, color: '#0d47a1', flex: 1},
  uploadedTag: {fontSize: 11, color: '#2ecc71', fontWeight: 'bold'},
  submitBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0d47a1',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    elevation: 4,
  },
  submitText: {color: '#fff', fontWeight: 'bold', fontSize: 16},
});

export default ApplySchemeScreen;
