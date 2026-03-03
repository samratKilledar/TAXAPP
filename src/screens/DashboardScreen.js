import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Dimensions,
  StatusBar,
  Alert,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Animatable from 'react-native-animatable';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {CommonActions} from '@react-navigation/native';
import Carousel from 'react-native-reanimated-carousel';
import ImageView from 'react-native-image-viewing';
import {API_URL} from '../config/constants';
import COLORS from '../config/colors';

const {width, height} = Dimensions.get('window');
const BANNER_HEIGHT = width * 0.5;
const BANNERS = [
  {
    uri: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?q=80&w=2000',
  },
  {
    uri: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=2000',
  },
];

// const COLORS = {
//   primary: '#1a237e',
//   secondary: '#3949ab',
//   accent: '#f39c12',
//   white: '#ffffff',
//   background: '#f4f7f6',
//   text: '#2c3e50',
//   muted: '#95a5a6',
//   danger: '#e74c3c',
// };

const ADMIN_MENU = [
  {id: '1', title: 'Add Client', screen: 'AddEmployee', icon: 'account-plus'},
  {
    id: '2',
    title: 'Client Details',
    screen: 'ClientList',
    icon: 'account-group',
  },
  {
    id: '3',
    title: 'Add New Scheme',
    screen: 'AddSchemesScreen',
    icon: 'playlist-plus',
  },
  {
    id: '4',
    title: 'Total Schemes',
    screen: 'TotalSchemeScreen',
    icon: 'format-list-numbered',
  },
  {
    id: '5',
    title: 'Visit Places',
    screen: 'VisitPlaceScreen',
    icon: 'map-marker-radius',
  },
  {
    id: '6',
    title: 'Visit List',
    screen: 'VisitPlaceScreenList',
    icon: 'clipboard-text-clock',
  },
  {
    id: '7',
    title: 'Apply Scheme',
    screen: 'TotalSchemeScreen',
    icon: 'view-list',
  },
  {
    id: '9',
    title: 'Applied Scheme',
    screen: 'ApplicationsListScreen',
    icon: 'file-document-edit',
  },
  {
    id:'10',
    title:'Task Status',
    screen:'TaskScreen',
    icon: 'ticket-outline'
  },
  // {
  //   id:'11',
  //   title:'Task Report',
  //   screen:'ReportScreen',
  //   icon: 'file-documnet'
  // }
];

const USER_MENU = [
  {
    id: '1',
    title: 'New Scheme',
    screen: 'TotalSchemeScreen',
    icon: 'view-list',
  },
  {
    id: '2',
    title: 'Applied Scheme',
    screen: 'ApplicationsListScreen',
    icon: 'file-document-edit',
  },
  {
    id: '3',
    title: 'My Fees',
    screen: 'UserFeesScreen', // 🔥 new screen
    icon: 'cash-multiple',
  },
  // {
  //   id: '3',
  //   title: 'New Scheme Videos',
  //   screen: 'SchemeVideos',
  //   icon: 'video-outline',
  // },
  // {
  //   id: '4',
  //   title: 'EMI Calculator',
  //   screen: 'EmiCalculator',
  //   icon: 'calculator-variant',
  // },
  // {
  //   id: '5',
  //   title: 'Visit Places',
  //   screen: 'VisitPlaces',
  //   icon: 'map-marker-radius',
  // },
  // {
  //   id: '6',
  //   title: 'Visit List',
  //   screen: 'VisitPlaceScreenList',
  //   icon: 'clipboard-text-clock',
  // },
];

const DashboardScreen = ({navigation, refreshAuth}) => {
  const [adminName, setAdminName] = useState('');
  const [adminMobile, setAdminMobile] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [clientName, setClientName] = useState('');

  const [visible, setIsVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [visitBanners, setVisitBanners] = useState([]);
  const [bannerLoading, setBannerLoading] = useState(true);

  useEffect(() => {
    fetchVisitImages();
  }, []);

  const fetchVisitImages = async () => {
    try {
      setBannerLoading(true);

      const res = await fetch(`${API_URL}?type=visitLogs`);
      const json = await res.json();

      if (json.status === 'success') {
        const allImages = json.visits.flatMap(v =>
          (v.images || []).map(url => ({uri: url})),
        );

        setVisitBanners(allImages.length ? allImages : BANNERS);
      } else {
        setVisitBanners(BANNERS);
      }
    } catch (err) {
      console.log('Visit fetch error', err);
      setVisitBanners(BANNERS);
    } finally {
      setBannerLoading(false);
    }
  };

  useEffect(() => {
    const loadUserData = async () => {
      const name = await AsyncStorage.getItem('adminName');
      const mobile = await AsyncStorage.getItem('adminMobile');
      
      const token = await AsyncStorage.getItem('adminToken');
      if (token === 'admin_session') {
        setAdminName(name || 'Administrator');
        setAdminMobile(mobile || '');
        setIsAdmin(true);
      } else {
        setIsAdmin(false);
      }
    };
    loadUserData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      AsyncStorage.getItem('adminToken').then(token => {
        if (!token) {
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{name: 'LoginScreen'}],
            }),
          );
        }
      });
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadUser = async () => {
      const name = await AsyncStorage.getItem('clientName');
      //alert(name)
      if (name) setClientName(name);
    };
    loadUser();
  }, []);
  /* 🔥 PROPER LOGOUT */
  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.clear();
          refreshAuth(); // 🔥 navigator re-checks storage
        },
      },
    ]);
  };
  const renderItem = ({item, index}) => (
    <Animatable.View
      animation="fadeInUp"
      easing="ease-out"
      delay={index * 250}
      duration={800}
      useNativeDriver
      style={styles.cardWrapper}>
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.card}
        onPressIn={e => {
          e.currentTarget.setNativeProps({
            style: {transform: [{scale: 0.96}]},
          });
        }}
        onPressOut={e => {
          e.currentTarget.setNativeProps({
            style: {transform: [{scale: 1}]},
          });
        }}
        onPress={() => {
          if (item.title === 'Apply Scheme') {
            navigation.navigate(item.screen, {fromApply: true});
          } else {
            navigation.navigate(item.screen, {fromApply: false});
          }
        }}>
        {/* Floating Icon */}
        <Animatable.View
          animation="bounceIn"
          delay={300 + index * 100}
          duration={1200}
          iterationCount="infinite"
          direction="alternate"
          style={styles.iconBox}>
          <Icon name={item.icon} size={28} color={COLORS.primary} />
        </Animatable.View>

        <Text style={styles.cardText}>{item.title}</Text>

        <Icon
          name="chevron-right"
          size={15}
          color={COLORS.textMuted}
          style={styles.arrow}
        />
      </TouchableOpacity>
    </Animatable.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor={COLORS.primary} barStyle="light-content" />

      <Animatable.View
        animation="slideInDown"
        duration={800}
        style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTextGroup}>
            <Animatable.Text
              animation="fadeInLeft"
              delay={200}
              style={styles.welcome}>
              Hello, 
            </Animatable.Text>
            <Animatable.Text
              animation="fadeInLeft"
              delay={400}
              numberOfLines={1}
              style={styles.userName}>
              {isAdmin ? adminName : clientName}
            </Animatable.Text>
          </View>

          <View style={styles.rightHeaderGroup}>
            {isAdmin && adminMobile ? (
              <Animatable.View
                animation="fadeInRight"
                delay={500}
                style={styles.compactBadge}>
                <Icon name="check-circle" size={14} color={COLORS.success} />
                <Text style={styles.badgeText}>{adminMobile}</Text>
              </Animatable.View>
            ) : null}

            <TouchableOpacity onPress={handleLogout}>
              <Animatable.View
                animation="bounceIn"
                delay={600}
                style={styles.logoutBtn}>
                <Icon name="power" size={20} color={COLORS.white} />
              </Animatable.View>
            </TouchableOpacity>
          </View>
        </View>
      </Animatable.View>
      {/* 🔥 BANNER CAROUSEL */}
      <View style={{flex: 1, marginTop: 20}}>
        <Animatable.View animation="fadeInUp" delay={200}>
          {bannerLoading ? (
            <View style={styles.bannerLoader}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading banners...</Text>
            </View>
          ) : (
            <Carousel
              loop
              width={width}
              height={BANNER_HEIGHT}
              autoPlay
              autoPlayInterval={3000}
              scrollAnimationDuration={1000}
              data={visitBanners}
              renderItem={({item, index}) => (
                <View style={styles.bannerCard}>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      setCurrentIndex(index);
                      setIsVisible(true);
                    }}>
                    <Image
                      source={{uri: item.uri}}
                      style={styles.bannerImage}
                    />
                  </TouchableOpacity>
                </View>
              )}
            />
          )}

        </Animatable.View>

      </View>
      
      <View style={{flex: 2}}>
        <Animatable.View
          animation="fadeInUp"
          delay={300}
          style={styles.menuContainer}>
          <FlatList
            data={isAdmin ? ADMIN_MENU : USER_MENU}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            numColumns={3} // 🔥 was 2
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        </Animatable.View>
      </View>
      <ImageView
        images={visitBanners}
        imageIndex={currentIndex}
        visible={visible}
        onRequestClose={() => setIsVisible(false)}
      />
    </View>
  );
};

export default DashboardScreen;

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
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerTextGroup: {
    flex: 1,
    marginRight: 10,
  },

  welcome: {
    color: COLORS.lightGray,
    fontSize: 20,
    fontWeight: '600',
  },

  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.white,
  },

  rightHeaderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  compactBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginRight: 10,
  },

  badgeText: {
    color: COLORS.white,
    fontSize: 11,
    marginLeft: 5,
    fontWeight: '600',
  },

  logoutBtn: {
    backgroundColor: COLORS.overlay,
    padding: 8,
    borderRadius: 10,
  },

  menuContainer: {
    flex: 1,
    marginTop: 20,
    paddingHorizontal: 16,
  },

  list: {
    paddingTop: 10,
    paddingBottom: 30,
  },

  row: {
    justifyContent: 'space-between',
  },

  cardWrapper: {
    width: '31%', // 3 cards per row
    marginBottom: 18,
  },

  iconBox: {
    backgroundColor: COLORS.light,
    padding: 10,
    borderRadius: 14,
    marginBottom: 8,
  },

  cardText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },

  bannerCard: {
    width: width - 30, // full width with margin
    alignSelf: 'center',
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 4},
  },
  bannerLoader: {
    height: BANNER_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    marginHorizontal: 15,
    elevation: 4,
  },

  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: COLORS.textMuted,
  },

  bannerImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover', // 🔥 keeps image proportional
  },

  arrow: {
    position: 'absolute',
    top: 12,
    right: 12,
  },

  card: {
    backgroundColor: COLORS.white,
    height: 115,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',

    // 🔥 Floating card feel
    elevation: 6,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: {width: 0, height: 6},

    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },

  iconBox: {
    backgroundColor: COLORS.borderLight,
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,

    // glow effect
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
  },
});
