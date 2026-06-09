import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

class InMemoryStorage {
  private store: Record<string, string> = {};

  async getItem(key: string): Promise<string | null> {
    return this.store[key] || null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.store[key] = value;
  }

  async removeItem(key: string): Promise<void> {
    delete this.store[key];
  }
}

class SafeStorage {
  private memoryFallback = new InMemoryStorage();

  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      const val = await AsyncStorage.getItem(key);
      return val;
    } catch (error) {
      console.log(`[SafeStorage] Falling back to memory/local for key: ${key}`);
      return await this.memoryFallback.getItem(key);
    }
  }

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      await AsyncStorage.setItem(key, value);
    } catch (error) {
      console.log(`[SafeStorage] Failed to set, falling back to memory: ${key}`);
      await this.memoryFallback.setItem(key, value);
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.log(`[SafeStorage] Failed to remove, falling back to memory: ${key}`);
      await this.memoryFallback.removeItem(key);
    }
  }
}

const SafeAsyncStorage = new SafeStorage();
export default SafeAsyncStorage;
