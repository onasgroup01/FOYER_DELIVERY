import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { User, Settings, LogOut, ChevronRight, Shield, Bell } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import AsyncStorage from '../../utils/safe-storage';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const router = useRouter();
  const [riderName, setRiderName] = React.useState('Alex (Rider)');

  React.useEffect(() => {
    AsyncStorage.getItem('deliveryRiderName').then(name => {
      if (name) setRiderName(name);
    });
  }, []);

  const handleLogout = async () => {
    await AsyncStorage.removeItem('deliveryToken');
    await AsyncStorage.removeItem('deliveryRiderName');
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatarBox}>
          <User size={40} color={Colors.primary.main} />
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{riderName}</Text>
          <Text style={styles.phone}>+91 99887 76655</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Top Rated</Text>
          </View>
        </View>
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.sectionTitle}>Account Settings</Text>
        
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuIconBox}>
            <Shield size={20} color={Colors.textToken.secondary} />
          </View>
          <Text style={styles.menuText}>Personal Information</Text>
          <ChevronRight size={20} color={Colors.neutral.gray[400]} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuIconBox}>
            <Bell size={20} color={Colors.textToken.secondary} />
          </View>
          <Text style={styles.menuText}>Notifications</Text>
          <ChevronRight size={20} color={Colors.neutral.gray[400]} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuIconBox}>
            <Settings size={20} color={Colors.textToken.secondary} />
          </View>
          <Text style={styles.menuText}>App Settings</Text>
          <ChevronRight size={20} color={Colors.neutral.gray[400]} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <LogOut size={20} color={Colors.accent.red} />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.secondary,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.gray[100],
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.textToken.primary,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    marginTop: 20,
    marginBottom: 24,
    marginHorizontal: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  avatarBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textToken.primary,
    marginBottom: 4,
  },
  phone: {
    fontSize: 15,
    color: Colors.textToken.secondary,
    marginBottom: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.secondary[50],
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: Colors.secondary.main,
    fontSize: 12,
    fontWeight: '700',
  },
  menuSection: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 8,
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textToken.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textToken.primary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    marginHorizontal: 20,
    borderRadius: 16,
  },
  logoutText: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '700',
    color: Colors.accent.red,
  }
});
