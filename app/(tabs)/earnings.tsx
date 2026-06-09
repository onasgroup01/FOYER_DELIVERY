import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, ScrollView, Platform, StatusBar } from 'react-native';
import { IndianRupee, TrendingUp, Calendar, ChevronRight } from 'lucide-react-native';
import { Colors } from '@/constants/theme';

export default function EarningsScreen() {
  const [liveOrders, setLiveOrders] = useState<any[]>([]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const url = `${process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api'}/orders?role=delivery`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setLiveOrders(data);
        }
      } catch (err) {
        console.log('Error fetching earnings orders:', err);
      }
    };
    fetchOrders();
  }, []);

  const deliveredOrders = liveOrders.filter(o => 
    o.status === 'delivered' || 
    o.status === 'Delivered' || 
    o.status === 'completed'
  );

  const totalEarnings = deliveredOrders.reduce((sum, o) => {
    const numericStr = String(o.total || '0').replace(/[^0-9.]/g, '');
    return sum + (parseFloat(numericStr) || 0);
  }, 0);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Earnings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Main Balance Card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>This Week's Earnings</Text>
          <View style={styles.amountRow}>
            <IndianRupee size={32} color="#fff" />
            <Text style={styles.balanceAmount}>{totalEarnings.toLocaleString('en-IN')}</Text>
          </View>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Trips</Text>
              <Text style={styles.statValue}>{deliveredOrders.length}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Online Time</Text>
              <Text style={styles.statValue}>18h</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Rating</Text>
              <Text style={styles.statValue}>4.9</Text>
            </View>
          </View>
        </View>

        {/* Weekly Chart Placeholder */}
        <View style={styles.chartSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Weekly Summary</Text>
            <Calendar size={20} color={Colors.primary.main} />
          </View>
          <View style={styles.chartPlaceholder}>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '40%'}]} />
              <Text style={styles.dayLabel}>Mon</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '60%'}]} />
              <Text style={styles.dayLabel}>Tue</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '100%', backgroundColor: Colors.primary.main}]} />
              <Text style={[styles.dayLabel, {fontWeight: '700', color: Colors.primary.main}]}>Wed</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '10%'}]} />
              <Text style={styles.dayLabel}>Thu</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '10%'}]} />
              <Text style={styles.dayLabel}>Fri</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '10%'}]} />
              <Text style={styles.dayLabel}>Sat</Text>
            </View>
            <View style={styles.barContainer}>
              <View style={[styles.bar, {height: '10%'}]} />
              <Text style={styles.dayLabel}>Sun</Text>
            </View>
          </View>
        </View>

        {/* Transactions List */}
        <View style={styles.transactionsSection}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          
          {deliveredOrders.length === 0 ? (
            <View style={{ padding: 24, alignItems: 'center', backgroundColor: '#fff', borderRadius: 16 }}>
              <IndianRupee size={32} color={Colors.neutral.gray[300]} />
              <Text style={{ marginTop: 8, color: Colors.textToken.secondary, fontSize: 14 }}>No delivered orders yet today.</Text>
            </View>
          ) : (
            deliveredOrders.map(tx => (
              <View key={tx.id || tx.orderId} style={styles.txCard}>
                <View style={styles.txIconBox}>
                  <IndianRupee size={20} color={Colors.primary.main} />
                </View>
                <View style={styles.txDetails}>
                  <Text style={styles.txDesc}>Order #{tx.orderId}</Text>
                  <Text style={styles.txDate}>
                    {new Date(tx.createdAt || Date.now()).toLocaleDateString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </Text>
                </View>
                <View style={styles.txAmountBox}>
                  <Text style={styles.txAmount}>
                    +{tx.total}
                  </Text>
                  <ChevronRight size={16} color={Colors.neutral.gray[300]} />
                </View>
              </View>
            ))
          )}
        </View>

      </ScrollView>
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
  scrollContent: {
    padding: 20,
  },
  balanceCard: {
    backgroundColor: Colors.primary.main,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: Colors.primary.main,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  balanceAmount: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '800',
    marginLeft: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  statValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  chartSection: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textToken.primary,
  },
  chartPlaceholder: {
    height: 120,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 20,
  },
  barContainer: {
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    flex: 1,
  },
  bar: {
    width: 24,
    backgroundColor: Colors.primary[100],
    borderRadius: 4,
    marginBottom: 8,
  },
  dayLabel: {
    fontSize: 12,
    color: Colors.textToken.secondary,
  },
  transactionsSection: {
    marginBottom: 24,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  txIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  txDetails: {
    flex: 1,
  },
  txDesc: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textToken.primary,
    marginBottom: 4,
  },
  txDate: {
    fontSize: 13,
    color: Colors.textToken.secondary,
  },
  txAmountBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  txAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textToken.primary,
    marginRight: 8,
  }
});
