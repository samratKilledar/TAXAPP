import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Animatable from 'react-native-animatable';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { API_URL } from '../../config/constants';
import COLORS from '../../config/colors';
import { CommonActions } from '@react-navigation/native';

const UserFeesScreen = ({ navigation, refreshAuth }) => {
  const [feesData, setFeesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [clientName, setClientName] = useState('');

  useEffect(() => {
    loadUser();
    fetchFees();
  }, []);

  const loadUser = async () => {
    const name = await AsyncStorage.getItem('clientName');
    if (name) setClientName(name);
  };

  const fetchFees = async () => {
    try {
      setRefreshing(true);
      const clientMobile = await AsyncStorage.getItem('clientMobile');

      const res = await fetch(
        `${API_URL}?type=clientFees&mobile=${clientMobile}`
      );
      const json = await res.json();

      if (json.status === 'success') {
        setFeesData(json.data);
      } else {
        setFeesData(null);
        Alert.alert('No Data', 'Fees details not found');
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to fetch fees');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
// const handleLogout = () => {
//   Alert.alert('Logout', 'Are you sure you want to logout?', [
//     { text: 'Cancel', style: 'cancel' },
//     {
//       text: 'Logout',
//       style: 'destructive',
//       onPress: async () => {
//         await AsyncStorage.clear();   // 🔥 clear everything
//         if (refreshAuth) {
//           refreshAuth();              // 🔥 re-check auth in AppNavigator
//         }
//       },
//     },
//   ]);
// };

const renderItem = ({ item }) => {

  const total = item?.TotalFees || 0;
  const paid = item?.FeesPaid || 0;
  const remaining = item?.RemainingFees || 0;

  const percentage =
    total > 0 ? ((paid / total) * 100).toFixed(0) : 0;

  return (
    <Animatable.View animation="fadeInUp" style={styles.card}>

      {/* Name */}
      <View style={styles.nameRow}>
        <Icon name="account-circle" size={30} color={COLORS.primary} />
        <Text style={styles.title}>
          {item?.clientName || clientName}
        </Text>
      </View>

      {/* Email */}
      <View style={styles.infoRow}>
        <Icon name="email-outline" size={22} color={COLORS.primary} />
        <Text style={styles.infoText}>
          {item?.Email || 'N/A'}
        </Text>
      </View>

      {/* PAN */}
      <View style={styles.infoRow}>
        <Icon
          name="card-account-details-outline"
          size={22}
          color={COLORS.primary}
        />
        <Text style={styles.infoText}>
          {item?.PANCard || 'N/A'}
        </Text>
      </View>

      {/* Mobile */}
      <View style={styles.infoRow}>
        <Icon name="phone-outline" size={22} color={COLORS.primary} />
        <Text style={styles.infoText}>
          {item?.clientMobNo || 'N/A'}
        </Text>
      </View>

      {/* Address */}
      <View style={styles.infoRow}>
        <Icon name="map-marker-outline" size={22} color={COLORS.primary} />
        <Text style={styles.infoText}>
          {item?.clientAddress || 'N/A'}
        </Text>
      </View>

      {/* Date */}
      <View style={styles.infoRow}>
        <Icon name="calendar-check-outline" size={22} color={COLORS.primary} />
        <Text style={styles.infoText}>
          {item?.Date
            ? new Date(item.Date).toLocaleDateString('en-IN')
            : 'N/A'}
        </Text>
      </View>

      {/* Months */}
      <View style={styles.infoRow}>
        <Icon name="calendar-month-outline" size={22} color={COLORS.primary} />
        <Text style={styles.infoText}>
          Duration: {item?.months || 0} Months
        </Text>
      </View>

      <View style={styles.divider} />

      {/* Total Fees */}
      <View style={styles.amountRow}>
        <Icon name="currency-inr" size={24} color={COLORS.primary} />
        <Text style={styles.total}>
          Total Fees: ₹{total}
        </Text>
      </View>

      {/* Paid */}
      <View style={styles.amountRow}>
        <Icon name="check-circle" size={22} color={COLORS.success} />
        <Text style={styles.paid}>
          Paid: ₹{paid}
        </Text>
      </View>

      {/* Remaining */}
      <View style={styles.amountRow}>
        <Icon name="alert-circle" size={22} color={COLORS.danger} />
        <Text style={styles.remaining}>
          Remaining: ₹{remaining}
        </Text>
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <View
          style={[
            styles.progressBar,
            { width: `${percentage}%` },
          ]}
        />
      </View>

      <Text style={styles.percentText}>
        {percentage}% Paid
      </Text>

    </Animatable.View>
  );
};

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor={COLORS.primary}
        barStyle="light-content"
      />

      {/* Header */}
      {/* Header */}
<View style={styles.header}>
  <View style={styles.headerTop}>
    
    {/* Back Button */}
    <TouchableOpacity
      onPress={() => navigation.goBack()}
      style={styles.backBtn}>
      <Icon name="chevron-left" size={30} color={COLORS.white} />
    </TouchableOpacity>

    {/* Heading */}
    <View style={{ flex: 1 }}>
      <Text style={styles.headingTitle}>My Fees</Text>
      <Text style={styles.headingSub}>{clientName}</Text>
    </View>

    {/* Logout */}
    {/* <TouchableOpacity onPress={handleLogout}>
      <View style={styles.logoutBtn}>
        <Icon name="power" size={22} color={COLORS.white} />
      </View>
    </TouchableOpacity> */}

  </View>
</View>

      {/* Body */}
      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={fetchFees}
            />
          }
          data={feesData ? [feesData] : []}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderItem}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', marginTop: 40 }}>
              No Fees Data Available
            </Text>
          }
        />
      )}
    </View>
  );
};

export default UserFeesScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 50 : 35,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  welcome: {
    color: COLORS.lightGray,
    fontSize: 18,
  },

  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },

  logoutBtn: {
    backgroundColor: COLORS.overlay,
    padding: 8,
    borderRadius: 10,
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 25,
    elevation: 8,
    marginBottom: 20,
  },

  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },

  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 10,
    color: COLORS.primary,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  infoText: {
    fontSize: 16,
    marginLeft: 10,
    color: COLORS.text,
    flex: 1,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 15,
  },

  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  total: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },

  paid: {
    fontSize: 17,
    color: COLORS.success,
    marginLeft: 10,
    fontWeight: '600',
  },

  remaining: {
    fontSize: 17,
    color: COLORS.danger,
    marginLeft: 10,
    fontWeight: '600',
  },

  progressContainer: {
    height: 14,
    backgroundColor: COLORS.borderLight,
    borderRadius: 20,
    marginTop: 20,
    overflow: 'hidden',
  },

  progressBar: {
    height: 14,
    backgroundColor: COLORS.success,
  },

  percentText: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'right',
  },
  backBtn: {
  marginRight: 10,
},

headingTitle: {
  fontSize: 20,
  fontWeight: 'bold',
  color: COLORS.white,
},

headingSub: {
  fontSize: 13,
  color: COLORS.lightGray,
},
});