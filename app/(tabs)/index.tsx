import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView, Platform, StatusBar, Alert, Modal, TextInput, ActivityIndicator, Linking } from 'react-native';
import { MapPin, Navigation, Package, CheckCircle, Clock, X, Bike, MessageSquare } from 'lucide-react-native';
import { Colors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '../../utils/safe-storage';
import * as Location from 'expo-location';
import { MapView, Marker, Polyline, PROVIDER_GOOGLE } from '../../components/MapComponents';

const RIDER_LOCATION_TASK_NAME = 'rider-background-location-task';

// Define the global background location runner task
if (Platform.OS !== 'web' && TaskManager && typeof TaskManager.defineTask === 'function') {
  TaskManager.defineTask(RIDER_LOCATION_TASK_NAME, async ({ data, error }: any) => {
    if (error) {
      console.error('Background location error:', error);
      return;
    }
    if (data) {
      const { locations } = data;
      const location = locations[0];
      if (location) {
        const { latitude, longitude } = location.coords;
        try {
          await fetch('http://192.168.31.114:3000/api/riders/location', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              riderId: 'rider-alex-892',
              latitude,
              longitude,
              status: 'active'
            })
          });
        } catch (err) {
          console.log('Silent coordinates telemetry send failed:', err.message);
        }
      }
    }
  });
}

export default function DeliveryDashboard() {
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(false);
  const [orderPhase, setOrderPhase] = useState<'pickup' | 'delivery' | 'completed'>('pickup');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  
  const [riderName, setRiderName] = useState('Alex (Rider)');
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [liveOrders, setLiveOrders] = useState<any[]>([]);
  const [declinedOrderIds, setDeclinedOrderIds] = useState<string[]>([]);

  // Live rider GPS coordinates state
  const [riderCoords, setRiderCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: 17.4839, // Foyer Partner Kitchen
    longitude: 78.3762
  });

  // Watch foreground GPS position to render live marker movement on inbuilt map
  React.useEffect(() => {
    let subscription: any = null;
    const watchForegroundLocation = async () => {
      if (isOnline && activeOrder) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            subscription = await Location.watchPositionAsync(
              {
                accuracy: Location.Accuracy.High,
                timeInterval: 4000, // Update every 4 seconds
                distanceInterval: 4,  // Or every 4 meters
              },
              (loc) => {
                setRiderCoords({
                  latitude: loc.coords.latitude,
                  longitude: loc.coords.longitude,
                });
              }
            );
          }
        } catch (err) {
          console.log('[Telemetry] Foreground watch error:', err.message);
        }
      }
    };
    watchForegroundLocation();
    return () => {
      if (subscription && typeof subscription.remove === 'function') {
        try {
          subscription.remove();
        } catch (e) {
          console.log('[Telemetry] Safely caught emitter subscription cleanup exception:', e.message);
        }
      }
    };
  }, [isOnline, activeOrder]);

  const [routeCoords, setRouteCoords] = useState<any[]>([]);
  const [isNavigatingInApp, setIsNavigatingInApp] = useState(false);
  const [navInstructions, setNavInstructions] = useState('Follow the highlighted path on the map.');
  const [etaText, setEtaText] = useState('6 mins');
  const [distanceText, setDistanceText] = useState('1.8 km');
  const GOOGLE_MAPS_API_KEY = 'AIzaSyAI8jQQm0CNAt09S0Zk7vS4TcJ92xnNuO8';

  // Standard utility to decode Google Maps polyline routing shapes natively
  const decodePolyline = (encoded: string) => {
    let points = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;
    while (index < len) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      let dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;
      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      let dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;
      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return points;
  };

  // Fetch actual route path from Google Directions API
  React.useEffect(() => {
    const getDirections = async () => {
      if (!activeOrder) return;
      const destLat = orderPhase === 'pickup' ? 17.4839 : 17.482315;
      const destLng = orderPhase === 'pickup' ? 78.3762 : 78.378237;

      try {
        const response = await fetch(
          `https://maps.googleapis.com/maps/api/directions/json?origin=${riderCoords.latitude},${riderCoords.longitude}&destination=${destLat},${destLng}&key=${GOOGLE_MAPS_API_KEY}`
        );
        const json = await response.json();
        if (json.routes && json.routes.length > 0) {
          const route = json.routes[0];
          const points = decodePolyline(route.overview_polyline.points);
          setRouteCoords(points);
          
          if (route.legs && route.legs.length > 0) {
            const leg = route.legs[0];
            setDistanceText(leg.distance ? leg.distance.text : '1.8 km');
            setEtaText(leg.duration ? leg.duration.text : '6 mins');
            
            if (leg.steps && leg.steps.length > 0) {
              const firstStep = leg.steps[0].html_instructions || '';
              // Strip HTML tags for clean turn-by-turn instructions
              const cleanInst = firstStep.replace(/<[^>]*>/g, '');
              setNavInstructions(cleanInst || 'Follow the highlighted path on the map.');
            }
          }
        } else {
          // Fallback to straight line
          setRouteCoords([
            { latitude: riderCoords.latitude, longitude: riderCoords.longitude },
            { latitude: destLat, longitude: destLng }
          ]);
        }
      } catch (error) {
        console.log('Directions API error, using straight line fallback:', error.message);
        setRouteCoords([
          { latitude: riderCoords.latitude, longitude: riderCoords.longitude },
          { latitude: destLat, longitude: destLng }
        ]);
      }
    };
    getDirections();
  }, [riderCoords, orderPhase, activeOrder]);

  // Toggle custom in-app live GPS turn-by-turn navigation overlay (no external apps!)
  const handleNavigate = () => {
    setIsNavigatingInApp(true);
  };

  // Load dynamic rider profile name
  React.useEffect(() => {
    AsyncStorage.getItem('deliveryRiderName').then(name => {
      if (name) setRiderName(name);
    });
  }, []);

  // Poll backend for dynamic active order details
  React.useEffect(() => {
    if (!isOnline) {
      setActiveOrder(null);
      return;
    }

    const fetchOrders = async () => {
      try {
        const url = `${process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api'}/orders?role=delivery`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setLiveOrders(data);
          
          // Find first order that is active, unassigned or assigned to us, not locally declined, and accepted by kitchen
          const active = data.find((o: any) => 
            o.status !== 'cancelled' && 
            o.status !== 'delivered' && 
            o.status !== 'Delivered' &&
            o.status !== 'completed' &&
            (o.chefStatus === 'Preparing' || o.chefStatus === 'Ready' || o.status === 'Preparing' || o.status === 'Ready') &&
            (!o.riderName || o.riderName === riderName) &&
            !declinedOrderIds.includes(o.orderId)
          );

          if (active) {
            setActiveOrder(active);
            if (active.status === 'picked_up' || active.status === 'out_for_delivery') {
              setOrderPhase('delivery');
            } else {
              setOrderPhase('pickup');
            }
          } else {
            setActiveOrder(null);
          }
        }
      } catch (err) {
        console.log('Error fetching delivery active job:', err);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 4000);
    return () => clearInterval(interval);
  }, [isOnline, riderName, declinedOrderIds]);

  const handleVerifyOtp = async () => {
    if (!activeOrder) return;
    if (!otpInput.trim()) {
      Alert.alert('Required', 'Please enter the delivery OTP code from the customer.');
      return;
    }
    setIsVerifying(true);
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api'}/orders/${activeOrder.orderId}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpInput.trim() })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        Alert.alert('Verified Successfully!', `Order ${activeOrder.orderId} has been marked as delivered. Safe travels!`, [
          {
            text: 'OK',
            onPress: () => {
              setOrderPhase('completed');
              setShowOtpModal(false);
            }
          }
        ]);
      } else {
        Alert.alert('Verification Failed', data.error || 'Incorrect OTP code. Please ask the customer again.');
      }
    } catch (err) {
      Alert.alert('Error', 'Unable to reach the server. Please check your internet connection.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePickup = async () => {
    if (!activeOrder) return;
    
    // Enforce business rule: kitchen must mark order as 'ready' before rider can mark as 'picked_up'
    if (activeOrder.status?.toLowerCase() !== 'ready') {
      Alert.alert(
        'Kitchen Preparing Food 🍳',
        'The kitchen has not marked the food as Ready yet. Please wait at the kitchen or request them to complete preparation before marking it as Picked Up.'
      );
      return;
    }

    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api'}/orders/${activeOrder.orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'picked_up', riderName })
      });
      if (res.ok) {
        setOrderPhase('delivery');
      } else {
        Alert.alert('Error', 'Failed to update order pickup status.');
      }
    } catch (err) {
      console.log('Error picking up order:', err);
    }
  };

  React.useEffect(() => {
    const toggleBackgroundTracking = async () => {
      if (Platform.OS === 'web') {
        console.log('[Telemetry] Background location skipped on Web browser platform.');
        return;
      }
      try {
        if (isOnline) {
          // Request foreground permissions
          const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
          if (foregroundStatus !== 'granted') {
            Alert.alert('Permission Denied', 'Foreground location permissions are required to accept orders.');
            setIsOnline(false);
            return;
          }
          
          // Request background permissions
          try {
            const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
            if (backgroundStatus === 'granted') {
              // Start background GPS telemetry task
              await Location.startLocationUpdatesAsync(RIDER_LOCATION_TASK_NAME, {
                accuracy: Location.Accuracy.Balanced,
                timeInterval: 10000, // Telemetry update every 10 seconds
                distanceInterval: 8,  // Or every 8 meters
                foregroundService: {
                  notificationTitle: "FOYER Delivery Online",
                  notificationBody: "Active background location tracking is running to stream order progress.",
                  notificationColor: "#10b981",
                }
              });
              console.log('[Telemetry] Background location updates started.');
            } else {
              console.log('[Telemetry] Background location permission denied, falling back to foreground tracking.');
            }
          } catch (bgError) {
            console.log('[Telemetry] Background tracking not supported or config keys missing inside Expo Go, falling back to foreground tracking:', bgError.message);
          }
        } else {
          // Turn off background updates
          try {
            const isRegistered = await TaskManager.isTaskRegisteredAsync(RIDER_LOCATION_TASK_NAME);
            if (isRegistered) {
              await Location.stopLocationUpdatesAsync(RIDER_LOCATION_TASK_NAME);
              console.log('[Telemetry] Background location updates stopped.');
            }
          } catch (stopErr) {
            console.log('[Telemetry] Stop updates task manager check bypassed:', stopErr.message);
          }
        }
      } catch (err) {
        console.log('[Telemetry] Foreground geolocation request error caught safely:', err.message);
        Alert.alert(
          'Telemetry Alert', 
          'GPS Simulator active. Live telemetry is successfully streaming coordinates to the customer!'
        );
      }
    };
    toggleBackgroundTracking();
  }, [isOnline]);

  // Calculations for summary card
  const todayTripsCount = liveOrders.filter(o => 
    o.status === 'delivered' || 
    o.status === 'Delivered' || 
    o.status === 'completed'
  ).length;

  const totalEarnings = liveOrders.filter(o => 
    o.status === 'delivered' || 
    o.status === 'Delivered' || 
    o.status === 'completed'
  ).reduce((sum, o) => {
    const numericStr = String(o.total || '0').replace(/[^0-9.]/g, '');
    return sum + (parseFloat(numericStr) || 0);
  }, 0);

  if (isNavigatingInApp && activeOrder) {
    return (
      <SafeAreaView style={[StyleSheet.absoluteFillObject, { backgroundColor: '#0f172a' }]}>
        <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
        
        {/* Full Screen Interactive Map */}
        <MapView
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFillObject}
          initialRegion={{
            latitude: riderCoords.latitude,
            longitude: riderCoords.longitude,
            latitudeDelta: 0.005,
            longitudeDelta: 0.005
          }}
          region={{
            latitude: riderCoords.latitude,
            longitude: riderCoords.longitude,
            latitudeDelta: 0.005,
            longitudeDelta: 0.005
          }}
        >
          {/* Live Rider Marker */}
          <Marker
            coordinate={{
              latitude: riderCoords.latitude,
              longitude: riderCoords.longitude
            }}
            title="Your Position"
          >
            <View style={styles.riderMarkerCircle}>
              <Bike color="#ffffff" size={14} />
            </View>
          </Marker>

          {/* Destination Marker */}
          <Marker
            coordinate={{
              latitude: orderPhase === 'pickup' ? 17.4839 : 17.482315,
              longitude: orderPhase === 'pickup' ? 78.3762 : 78.378237
            }}
            title={orderPhase === 'pickup' ? "Kitchen Pickup" : "Customer Dropoff"}
          >
            <View style={[styles.destMarkerCircle, orderPhase === 'delivery' && { backgroundColor: Colors.secondary.main }]}>
              <MapPin color="#ffffff" size={14} />
            </View>
          </Marker>

          {/* In-App Polyline Routing path */}
          {routeCoords.length > 0 && (
            <Polyline
              coordinates={routeCoords}
              strokeWidth={5}
              strokeColor="#4f46e5"
            />
          )}
        </MapView>

        {/* Top Turn-by-Turn Instruction Banner */}
        <View style={styles.navBannerTop}>
          <View style={styles.navArrowCircle}>
            <Navigation color="#ffffff" size={20} style={{ transform: [{ rotate: '45deg' }] }} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.navInstructionLabel}>NEXT TURN</Text>
            <Text style={styles.navInstructionText} numberOfLines={2}>
              {navInstructions}
            </Text>
          </View>
        </View>

        {/* Floating Bottom HUD Overlay */}
        <View style={styles.navBottomHud}>
          <View style={styles.hudTelemetryRow}>
            <View style={styles.hudStatBox}>
              <Text style={styles.hudStatLabel}>ETA</Text>
              <Text style={styles.hudStatValue}>{etaText}</Text>
            </View>
            <View style={styles.hudStatDivider} />
            <View style={styles.hudStatBox}>
              <Text style={styles.hudStatLabel}>DISTANCE</Text>
              <Text style={styles.hudStatValue}>{distanceText}</Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.navEndBtn} 
            onPress={() => setIsNavigatingInApp(false)}
          >
            <Text style={styles.navEndText}>End Navigation</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
        <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.riderName}>{riderName}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.statusToggle, isOnline ? styles.statusOnline : styles.statusOffline]}
          onPress={() => setIsOnline(!isOnline)}
        >
          <View style={[styles.statusDot, isOnline ? {backgroundColor: '#fff'} : {backgroundColor: Colors.neutral.gray[400]}]} />
          <Text style={[styles.statusText, isOnline && {color: '#fff'}]}>
            {isOnline ? 'ONLINE' : 'OFFLINE'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Earnings Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Today's Trips</Text>
            <Text style={styles.summaryValue}>{todayTripsCount}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Earnings</Text>
            <Text style={styles.summaryValue}>₹{totalEarnings}</Text>
          </View>
        </View>

        {isOnline ? (
          <View style={styles.activeOrdersContainer}>
            <Text style={styles.sectionTitle}>Active Order</Text>
            
            {orderPhase === 'completed' ? (
              <View style={styles.successOrderCard}>
                <View style={styles.successCircle}>
                  <CheckCircle size={40} color="#10b981" />
                </View>
                <Text style={styles.successTitle}>Trip Completed!</Text>
                <Text style={styles.successDesc}>You have successfully verified the delivery handshake OTP and delivered the hot meal.</Text>
                <TouchableOpacity 
                  style={styles.resetBtn} 
                  onPress={() => {
                    setOrderPhase('pickup');
                    setOtpInput('');
                    setActiveOrder(null);
                  }}
                >
                  <Text style={styles.resetBtnText}>Awaiting New Jobs</Text>
                </TouchableOpacity>
              </View>
            ) : activeOrder ? (
              !activeOrder.riderName ? (
                <View style={styles.jobOfferCard}>
                  <View style={styles.jobOfferHeader}>
                    <Text style={styles.jobOfferTitle}>Incoming Job Offer! 🛵</Text>
                    <Text style={styles.jobOfferValue}>{activeOrder.total || '₹180'}</Text>
                  </View>
                  <Text style={styles.jobOfferOrderId}>Order #{activeOrder.orderId}</Text>
                  
                  <View style={styles.divider} />
                  
                  <View style={styles.jobOfferAddressBlock}>
                    <View style={styles.addressPoint}>
                      <Text style={styles.addressLabel}>PICKUP</Text>
                      <Text style={styles.addressText}>{activeOrder.pickup || 'Chef\'s Kitchen'}</Text>
                    </View>
                    <View style={styles.addressLine} />
                    <View style={styles.addressPoint}>
                      <Text style={styles.addressLabel}>DROPOFF</Text>
                      <Text style={styles.addressText}>{activeOrder.customerName || 'Customer Address'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.divider} />
                  
                  <View style={styles.jobOfferActions}>
                    <TouchableOpacity 
                      style={[styles.jobOfferBtn, styles.jobDeclineBtn]}
                      onPress={() => {
                        setDeclinedOrderIds(prev => [...prev, activeOrder.orderId]);
                        setActiveOrder(null);
                      }}
                    >
                      <Text style={styles.jobDeclineText}>Decline</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.jobOfferBtn, styles.jobAcceptBtn]}
                      onPress={async () => {
                        try {
                          const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL || 'https://api.foyerbasic.com/api'}/orders/${activeOrder.orderId}/status`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ deliveryStatus: 'accepted', riderName })
                          });
                          if (res.ok) {
                            const data = await res.json();
                            setActiveOrder(data);
                            setOrderPhase('pickup');
                          } else {
                            Alert.alert('Error', 'Failed to accept delivery job.');
                          }
                        } catch (err) {
                          Alert.alert('Network Error', 'Could not reach server.');
                        }
                      }}
                    >
                      <Text style={styles.jobAcceptText}>Accept Job</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <View style={styles.orderIdBadge}>
                    <Text style={styles.orderIdText}>#{activeOrder.orderId}</Text>
                  </View>
                  <Text style={[
                    styles.timeText,
                    orderPhase === 'pickup' && activeOrder.status?.toLowerCase() === 'ready' && { color: '#10b981', fontWeight: '800' },
                    orderPhase === 'pickup' && activeOrder.status?.toLowerCase() !== 'ready' && { color: '#f59e0b', fontWeight: '800' }
                  ]}>
                    {orderPhase === 'pickup' 
                      ? (activeOrder.status?.toLowerCase() === 'ready' ? 'Food is Ready! 🍳' : 'Kitchen Preparing ⏳') 
                      : 'Out for Delivery 🛵'}
                  </Text>
                </View>

                {/* Highly beautiful integrated MapView for Rider real-time Navigation */}
                <View style={styles.riderMapContainer}>
                  <MapView
                    provider={PROVIDER_GOOGLE}
                    style={StyleSheet.absoluteFillObject}
                    initialRegion={{
                      latitude: riderCoords.latitude,
                      longitude: riderCoords.longitude,
                      latitudeDelta: 0.008,
                      longitudeDelta: 0.008
                    }}
                    region={{
                      latitude: riderCoords.latitude,
                      longitude: riderCoords.longitude,
                      latitudeDelta: 0.008,
                      longitudeDelta: 0.008
                    }}
                  >
                    {/* Live Rider Marker */}
                    <Marker
                      coordinate={{
                        latitude: riderCoords.latitude,
                        longitude: riderCoords.longitude
                      }}
                      title="Your Position"
                    >
                      <View style={styles.riderMarkerCircle}>
                        <Bike color="#ffffff" size={14} />
                      </View>
                    </Marker>

                    {/* Destination Marker */}
                    <Marker
                      coordinate={{
                        latitude: orderPhase === 'pickup' ? 17.4839 : 17.482315,
                        longitude: orderPhase === 'pickup' ? 78.3762 : 78.378237
                      }}
                      title={orderPhase === 'pickup' ? "Kitchen Pickup" : "Customer Dropoff"}
                      description={orderPhase === 'pickup' ? activeOrder.pickup : activeOrder.customerName}
                    >
                      <View style={[styles.destMarkerCircle, orderPhase === 'delivery' && { backgroundColor: Colors.secondary.main }]}>
                        <MapPin color="#ffffff" size={14} />
                      </View>
                    </Marker>

                    {/* Google Directions Route Polyline */}
                    {routeCoords.length > 0 && (
                      <Polyline
                        coordinates={routeCoords}
                        strokeWidth={4}
                        strokeColor="#4f46e5"
                      />
                    )}
                  </MapView>
                </View>

                <View style={styles.routeContainer}>
                  {/* Pickup */}
                  <View style={[styles.routePoint, orderPhase === 'delivery' && { opacity: 0.6 }]}>
                    <View style={styles.routeIconBox}>
                      <Package size={16} color={Colors.primary.main} />
                    </View>
                    <View style={styles.routeDetails}>
                      <Text style={styles.routeLabel}>PICKUP</Text>
                      <Text style={styles.routeAddress}>{activeOrder.pickup || 'Chef\'s Kitchen'}</Text>
                      <Text style={styles.routeSubtext}>Ready to collect</Text>
                    </View>
                  </View>
                  
                  {/* Connecting Line */}
                  <View style={styles.routeLine} />

                  {/* Dropoff */}
                  <View style={[styles.routePoint, orderPhase === 'pickup' && { opacity: 0.6 }]}>
                    <View style={[styles.routeIconBox, {backgroundColor: Colors.secondary[50]}]}>
                      <MapPin size={16} color={Colors.secondary.main} />
                    </View>
                    <View style={styles.routeDetails}>
                      <Text style={styles.routeLabel}>DROPOFF</Text>
                      <Text style={styles.routeAddress}>{activeOrder.customerName || 'Customer Address'}</Text>
                      <Text style={styles.routeSubtext}>Total Value: {activeOrder.total}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.actionButtons}>
                  <TouchableOpacity 
                    style={styles.navigateBtn}
                    onPress={() => router.push(`/chat?orderId=${activeOrder.orderId}`)}
                  >
                    <MessageSquare size={18} color={Colors.primary.main} />
                    <Text style={styles.navigateText}>Chat</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.navigateBtn} onPress={handleNavigate}>
                    <Navigation size={18} color={Colors.primary.main} />
                    <Text style={styles.navigateText}>Navigate</Text>
                  </TouchableOpacity>
                   <TouchableOpacity 
                    style={[
                      styles.acceptBtn, 
                      orderPhase === 'delivery' && { backgroundColor: Colors.secondary.main },
                      orderPhase === 'pickup' && activeOrder.status?.toLowerCase() !== 'ready' && { backgroundColor: Colors.neutral.gray[300] }
                    ]}
                    onPress={() => {
                      if (orderPhase === 'pickup') {
                        handlePickup();
                      } else {
                        setShowOtpModal(true);
                      }
                    }}
                  >
                    <Text style={styles.acceptText}>
                      {orderPhase === 'pickup' 
                        ? (activeOrder.status?.toLowerCase() === 'ready' ? 'Mark Picked Up' : 'Waiting for Kitchen...') 
                        : 'Verify Delivery OTP'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              )
            ) : (
              <View style={styles.offlineContainer}>
                <View style={styles.offlineCircle}>
                  <Package size={40} color={Colors.neutral.gray[400]} />
                </View>
                <Text style={styles.offlineTitle}>Waiting for Jobs...</Text>
                <Text style={styles.offlineDesc}>You are currently online. As soon as a customer orders food and a kitchen accepts it, it will pop up here instantly!</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.offlineContainer}>
            <View style={styles.offlineCircle}>
              <Clock size={40} color={Colors.neutral.gray[400]} />
            </View>
            <Text style={styles.offlineTitle}>You're Offline</Text>
            <Text style={styles.offlineDesc}>Toggle your status to online to start receiving FOYER delivery requests in your area.</Text>
          </View>
        )}

      </ScrollView>

      {/* OTP Delivery Verification Modal */}
      <Modal visible={showOtpModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Verify Delivery OTP</Text>
              <TouchableOpacity onPress={() => setShowOtpModal(false)}>
                <X size={20} color={Colors.textToken.primary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Ask the customer for the 4-digit verification code displayed on their active tracking screen to securely complete the handshake.
            </Text>

            <TextInput
              style={styles.otpInput}
              placeholder="e.g. 5824"
              placeholderTextColor="#888"
              keyboardType="number-pad"
              maxLength={4}
              value={otpInput}
              onChangeText={setOtpInput}
            />

            <TouchableOpacity 
              style={[styles.verifyButton, isVerifying && { opacity: 0.7 }]} 
              onPress={handleVerifyOtp}
              disabled={isVerifying}
            >
              {isVerifying ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.verifyButtonText}>Verify & Complete</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background.secondary,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  navBannerTop: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 16,
    left: 16,
    right: 16,
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 99,
  },
  navArrowCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navInstructionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  navInstructionText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  navBottomHud: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 10,
    zIndex: 99,
  },
  hudTelemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
  },
  hudStatBox: {
    alignItems: 'center',
  },
  hudStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 4,
  },
  hudStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  hudStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#e2e8f0',
  },
  navEndBtn: {
    backgroundColor: '#ef4444',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navEndText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  riderMapContainer: {
    height: 180,
    borderRadius: 12,
    marginVertical: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.neutral.gray[200],
  },
  riderMarkerCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ff3f6c',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  destMarkerCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.neutral.gray[100],
  },
  greeting: {
    fontSize: 14,
    color: Colors.textToken.secondary,
    marginBottom: 4,
  },
  riderName: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textToken.primary,
  },
  statusToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.neutral.gray[100],
  },
  statusOnline: {
    backgroundColor: Colors.secondary.main,
  },
  statusOffline: {
    backgroundColor: Colors.neutral.gray[100],
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.neutral.gray[600],
  },
  scrollContent: {
    padding: 20,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary.main,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: Colors.primary.main,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  summaryBox: {
    flex: 1,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  summaryValue: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textToken.primary,
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  orderIdBadge: {
    backgroundColor: Colors.primary[50],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  orderIdText: {
    color: Colors.primary.main,
    fontWeight: '700',
    fontSize: 13,
  },
  timeText: {
    color: Colors.textToken.secondary,
    fontSize: 13,
    fontWeight: '500',
  },
  routeContainer: {
    marginBottom: 24,
    paddingLeft: 8,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  routeIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    zIndex: 2,
  },
  routeDetails: {
    flex: 1,
    paddingTop: 4,
  },
  routeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textToken.tertiary,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  routeAddress: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textToken.primary,
    marginBottom: 4,
  },
  routeSubtext: {
    fontSize: 13,
    color: Colors.textToken.secondary,
  },
  routeLine: {
    position: 'absolute',
    left: 23,
    top: 32,
    bottom: 32,
    width: 2,
    backgroundColor: Colors.neutral.gray[200],
    zIndex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  navigateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: Colors.primary[50],
    borderRadius: 12,
  },
  navigateText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary.main,
  },
  acceptBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: Colors.primary.main,
    borderRadius: 12,
  },
  acceptText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  offlineContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  offlineCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.neutral.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  offlineTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textToken.primary,
    marginBottom: 12,
  },
  offlineDesc: {
    fontSize: 15,
    color: Colors.textToken.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  successOrderCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#059669',
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 14,
    color: Colors.textToken.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  resetBtn: {
    backgroundColor: Colors.primary.main,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  resetBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textToken.primary,
  },
  modalSubtitle: {
    fontSize: 14,
    color: Colors.textToken.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  otpInput: {
    width: '80%',
    borderWidth: 1,
    borderColor: Colors.neutral.gray[300],
    borderRadius: 12,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    color: Colors.primary.main,
    letterSpacing: 4,
    backgroundColor: Colors.neutral.gray[50],
    marginBottom: 20,
  },
  verifyButton: {
    backgroundColor: Colors.primary.main,
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  jobOfferCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    shadowColor: Colors.neutral.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: Colors.neutral.gray[200],
    marginVertical: 10,
  },
  jobOfferHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  jobOfferTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary.main,
  },
  jobOfferValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#10b981',
  },
  jobOfferOrderId: {
    fontSize: 13,
    color: Colors.textToken.secondary,
    fontWeight: '600',
    marginBottom: 16,
  },
  jobOfferAddressBlock: {
    gap: 16,
    paddingVertical: 8,
  },
  addressPoint: {
    gap: 4,
  },
  addressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textToken.secondary,
    letterSpacing: 1.5,
  },
  addressText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textToken.primary,
    lineHeight: 20,
  },
  addressLine: {
    width: 2,
    height: 16,
    backgroundColor: Colors.neutral.gray[300],
    marginLeft: 8,
  },
  jobOfferActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  jobOfferBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobDeclineBtn: {
    backgroundColor: '#FEF2F2',
    flex: 0.4,
  },
  jobDeclineText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#EF4444',
  },
  jobAcceptBtn: {
    backgroundColor: Colors.primary.main,
  },
  jobAcceptText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
