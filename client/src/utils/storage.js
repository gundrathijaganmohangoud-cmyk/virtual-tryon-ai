// Safe storage utility that handles tracking prevention blocking

const memoryStorage = new Map();

const canUseStorage = (storage) => {
  try {
    const testKey = '__storage_test__';
    storage.setItem(testKey, '1');
    storage.removeItem(testKey);
    return true;
  } catch (error) {
    return false;
  }
};

const hasLocalStorage = typeof window !== 'undefined' && canUseStorage(window.localStorage);
const hasSessionStorage = typeof window !== 'undefined' && canUseStorage(window.sessionStorage);

const getStorageValue = (key) => {
  if (hasLocalStorage) {
    return window.localStorage.getItem(key);
  }

  if (hasSessionStorage) {
    return window.sessionStorage.getItem(key);
  }

  return memoryStorage.has(key) ? memoryStorage.get(key) : null;
};

const setStorageValue = (key, value) => {
  if (hasLocalStorage) {
    window.localStorage.setItem(key, value);
    return;
  }

  if (hasSessionStorage) {
    window.sessionStorage.setItem(key, value);
    return;
  }

  memoryStorage.set(key, value);
};

const removeStorageValue = (key) => {
  if (hasLocalStorage) {
    window.localStorage.removeItem(key);
  }

  if (hasSessionStorage) {
    window.sessionStorage.removeItem(key);
  }

  memoryStorage.delete(key);
};

export const SafeStorage = {
  getToken: () => getStorageValue('token'),

  setToken: (token) => setStorageValue('token', token),

  removeToken: () => removeStorageValue('token'),

  getItem: (key) => getStorageValue(key),

  setItem: (key, value) => setStorageValue(key, value),

  removeItem: (key) => removeStorageValue(key),
};
