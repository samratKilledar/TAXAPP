import React, {useRef, useImperativeHandle, forwardRef} from 'react';
import {Animated, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import COLORS from '../config/colors';

const AppToast = forwardRef((props, ref) => {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const messageRef = useRef('');
  const typeRef = useRef('danger');

  useImperativeHandle(ref, () => ({
    show(msg, type = 'danger') {
      messageRef.current = msg;
      typeRef.current = type;

      Animated.spring(slideAnim, {
        toValue: 60,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }, 3000);
    },
  }));

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          transform: [{translateY: slideAnim}],
          backgroundColor:
            typeRef.current === 'success'
              ? COLORS.success
              : COLORS.danger,
        },
      ]}>
      <Icon
        name={
          typeRef.current === 'success'
            ? 'check-circle'
            : 'alert-circle'
        }
        size={20}
        color="#fff"
      />
      <Text style={styles.text}>{messageRef.current}</Text>
    </Animated.View>
  );
});

export default AppToast;

const styles = StyleSheet.create({
  toast: {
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
  text: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
