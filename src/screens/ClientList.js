import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TextInput,
  Animated,
  Platform,
  Modal,
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {API_URL} from '../config/constants';
import {sendPushToClientPayment} from '../services/NotificationService';

const COLORS = {
  primary: '#1a237e',
  background: '#f4f7f6',
  white: '#ffffff',
  text: '#2c3e50',
  danger: '#e74c3c',
  success: '#2ecc71', // ✅ Matches Add Client Toast
  muted: '#7f8c8d',
};

const ClientList = ({navigation}) => {
  const [clients, setClients] = useState([]);
  const [filteredClients, setFilteredClients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // 🍞 TOAST SYSTEM (Matches previous logic exactly)
  const [toastMsg, setToastMsg] = useState('');
  const [toastType, setToastType] = useState('success');
  const slideAnim = useRef(new Animated.Value(-100)).current;

  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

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

const fetchClients = async () => {
  try {
    const res = await fetch(API_URL);
    const json = await res.json();

    if (json.status === 'success') {
      const updatedClients = json.clients || [];

      // 🔥 Important: force new reference
      setClients([...updatedClients]);
      setFilteredClients([...updatedClients]);
    } else {
      showToast('Failed to load clients', 'error');
    }
  } catch (err) {
    showToast('Network error', 'error');
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};


  useEffect(() => {
    fetchClients();
  }, []);

  const handleSearch = text => {
    setSearchQuery(text);
    if (!text.trim()) {
      setFilteredClients(clients);
      return;
    }
    const filtered = clients.filter(item => {
      const nameMatch = item.clientName
        ?.toLowerCase()
        .includes(text.toLowerCase());
      const mobMatch = item.clientMobNo?.includes(text);
      return nameMatch || mobMatch;
    });
    setFilteredClients(filtered);
  };

  const handleAddPayment = client => {
    Alert.prompt(
      'Add Payment',
      'Enter amount paid',
      async amount => {
        if (!amount) return;

        try {
          const res = await fetch(API_URL, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              type: 'updatePayment',
              clientMobNo: client.clientMobNo,
              amount: Number(amount),
            }),
          });

          const json = await res.json();

          if (json.status === 'success') {
            showToast('Payment Updated', 'success');
            fetchClients();
          } else {
            showToast('Update failed', 'error');
          }
        } catch (e) {
          showToast('Network error', 'error');
        }
      },
      'plain-text',
    );
  };
  const handleDeleteClient = clientMobNo => {
    Alert.alert(
      'Delete Client',
      'Are you sure you want to delete this client?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);
              setLoading(true);
              const res = await fetch(API_URL, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({type: 'deleteClient', clientMobNo}),
              });
              const json = await res.json();
              if (json.status === 'success') {
                showToast('Client deleted successfully', 'success');
                await fetchClients();
              } else {
                showToast(json.message || 'Delete failed', 'error');
              }
            } catch (err) {
              showToast('Network error', 'error');
            } finally {
              setDeleting(false);
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const handleSavePayment = async () => {
    if (!selectedClient || savingPayment) return;

    const amount = Number(paymentAmount);
    const total = Number(selectedClient.totalFees) || 0;
    const paid = Number(selectedClient.feesPaid) || 0;
    const remaining = total - paid;

    if (!amount || amount <= 0) {
      showToast('Enter valid amount', 'error');
      return;
    }

    if (amount > remaining) {
      showToast('Cannot exceed remaining amount', 'error');
      return;
    }

    try {
      setSavingPayment(true); // ✅ START LOADING

      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          type: 'updatePayment',
          clientMobNo: selectedClient.clientMobNo,
          amount: amount,
        }),
      });

      const json = await res.json();

      if (json.status === 'success') {
        showToast('Payment Updated', 'success');

        setPaymentModalVisible(false);
        setPaymentAmount('');
        setSelectedClient(null);

  await fetchClients();   // 🔥 Await here
      } else {
        showToast('Update failed', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    } finally {
      setSavingPayment(false); // ✅ STOP LOADING
    }
  };

  const handleSendNotification = async(client) => {
    const fcmToken = client.fcmToken;
    //alert(JSON.stringify(client))
    if (!fcmToken || fcmToken.trim() === '') {
      showToast('FCM Token not found in Sheet2', 'error');
      return;
    }
   
   // alert(client)
    await sendPushToClientPayment(fcmToken,client.clientName,client.remainingFees); 
    console.log('FCM TOKEN:', fcmToken);

    showToast('Notification Send Successfully', 'success');
  };

  const renderItem = ({item, index}) => {
    const totalFees = Number(item.totalFees) || 0;
    const paidFees = Number(item.feesPaid) || 0;
    const remaining = Number(item.remainingFees) || totalFees - paidFees;

    return (
      <Animatable.View
        animation="fadeInUp"
        delay={index * 80}
        duration={500}
        useNativeDriver>
        <View style={styles.card}>
          <View style={styles.cardAccent} />

          <View style={styles.cardContent}>
            {/* NAME + DELETE */}
            <View style={styles.row}>
              <View style={styles.nameGroup}>
                <Icon name="account-circle" size={20} color={COLORS.primary} />
                <Text style={styles.name}>{item.clientName}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteClient(item.clientMobNo)}>
                <Icon
                  name="trash-can-outline"
                  size={20}
                  color={COLORS.danger}
                />
              </TouchableOpacity>
            </View>

            {/* MOBILE */}
            <Text style={styles.detail}>📱 {item.clientMobNo}</Text>

            {/* ADDRESS */}
            <Text style={styles.detail}>📍 {item.clientAddress}</Text>

            {/* PAN */}
            <Text style={styles.detail}>🪪 PAN: {item.panCard || 'N/A'}</Text>

            {/* EMAIL */}
            <Text style={styles.detail}>📧 {item.email || 'N/A'}</Text>

            {/* DATE */}
            <Text style={styles.detail}>📅 {item.date}</Text>

            {/* FEES SECTION */}
            <View style={styles.feesBox}>
              <Text style={styles.feesText}>💰 Total: ₹{totalFees}</Text>
              <Text style={[styles.feesText, {color: COLORS.success}]}>
                ✅ Paid: ₹{paidFees}
              </Text>
              <Text style={[styles.feesText, {color: COLORS.danger}]}>
                ❌ Remaining: ₹{remaining}
              </Text>
            </View>

            {/* PAY AGAIN BUTTON */}
            {/* ACTION SECTION */}
            {remaining > 0 ? (
              <>
                {/* Add Payment Button */}
                <TouchableOpacity
                  style={styles.payButton}
                  onPress={() => {
                    setSelectedClient(item);
                    setPaymentAmount('');
                    setPaymentModalVisible(true);
                  }}>
                  <Text style={styles.payButtonText}>Add Payment</Text>
                </TouchableOpacity>

                {/* Send Reminder Button */}
                <TouchableOpacity
                  style={{
                    marginTop: 8,
                    backgroundColor: '#27ae60',
                    paddingVertical: 8,
                    borderRadius: 10,
                    alignItems: 'center',
                  }}
                  onPress={() => handleSendNotification(item)}>
                  <Text style={{color: '#fff', fontWeight: 'bold'}}>
                    Send Reminder
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text
                style={{
                  color: COLORS.success,
                  fontWeight: 'bold',
                  marginTop: 10,
                }}>
                ✅ Fully Paid
              </Text>
            )}
          </View>
        </View>
      </Animatable.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      {/* 🍞 MATCHING TOP TOAST */}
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

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}>
            <Icon name="chevron-left" size={30} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>Client List</Text>
            <Text style={styles.headerSubtitle}>
              {filteredClients.length} registered entries
            </Text>
          </View>
        </View>

        <Animatable.View
          animation="fadeIn"
          delay={300}
          style={styles.searchSection}>
          <Icon
            name="magnify"
            size={20}
            color={COLORS.muted}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or mobile..."
            placeholderTextColor="#95a5a6"
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Icon name="close-circle" size={18} color="#bdc3c7" />
            </TouchableOpacity>
          )}
        </Animatable.View>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Loading Clients...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredClients}
          keyExtractor={(item) => item.clientMobNo}
          renderItem={renderItem}
          extraData={filteredClients}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchClients();
              }}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="account-search-outline" size={80} color="#ddd" />
              <Text style={styles.empty}>No Client Found</Text>
              <Text style={styles.emptySub}>
                We couldn't find any results for "{searchQuery}"
              </Text>
            </View>
          }
          contentContainerStyle={{padding: 16, paddingBottom: 100}}
        />
      )}

      <Modal
        visible={paymentModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPaymentModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Add Payment</Text>

            <Text style={styles.modalSubText}>
              Remaining: ₹
              {selectedClient
                ? Number(selectedClient.totalFees) -
                  Number(selectedClient.feesPaid)
                : 0}
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Enter amount"
              keyboardType="numeric"
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              
            />

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={[styles.modalButton, {backgroundColor: '#ccc'}]}
                onPress={() => {
                  setPaymentModalVisible(false);
                  setPaymentAmount('');
                  setSelectedClient(null);
                }}>
                <Text>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  {
                    backgroundColor: savingPayment ? '#999' : COLORS.primary,
                  },
                ]}
                onPress={handleSavePayment}
                disabled={savingPayment}>
                {savingPayment ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{color: '#fff', fontWeight: 'bold'}}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ClientList;

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: COLORS.background},
  // Toast Styles (Matches Add Client)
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
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    elevation: 10,
  },
  headerTop: {flexDirection: 'row', alignItems: 'center', marginBottom: 15},
  backBtn: {marginLeft: -10, marginRight: 10},
  headerTextGroup: {flex: 1},
  headerTitle: {fontSize: 20, fontWeight: 'bold', color: COLORS.white},
  headerSubtitle: {fontSize: 12, color: '#c5cae9'},
  searchSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 45,
  },
  searchIcon: {marginRight: 8},
  searchInput: {flex: 1, color: COLORS.text, fontSize: 14},
  loader: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loaderText: {marginTop: 10, color: COLORS.muted, fontSize: 12},
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    marginBottom: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 3,
  },
  cardAccent: {width: 5, backgroundColor: COLORS.primary},
  cardContent: {flex: 1, padding: 15},
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nameGroup: {flexDirection: 'row', alignItems: 'center'},
  name: {fontSize: 16, fontWeight: 'bold', color: COLORS.text, marginLeft: 8},
  deleteIconBox: {padding: 5, backgroundColor: '#fff0f0', borderRadius: 8},
  infoRow: {flexDirection: 'row', alignItems: 'center', marginTop: 4},
  infoText: {marginLeft: 8, color: COLORS.muted, fontSize: 13},
  emptyContainer: {alignItems: 'center', marginTop: 100},
  empty: {fontSize: 18, fontWeight: 'bold', color: COLORS.muted, marginTop: 10},
  emptySub: {
    color: '#bdc3c7',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  detail: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 3,
  },

  feesBox: {
    marginTop: 10,
    backgroundColor: '#f1f2f6',
    padding: 10,
    borderRadius: 10,
  },

  feesText: {
    fontSize: 13,
    fontWeight: '600',
  },

  payButton: {
    marginTop: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },

  payButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modalContainer: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  modalSubText: {
    fontSize: 14,
    marginBottom: 15,
    color: '#555',
  },

  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 10,
    marginBottom: 20,
    color: '#2c3e50',
  },

  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
});
